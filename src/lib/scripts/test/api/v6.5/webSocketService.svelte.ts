// src/lib/websocketService.ts - WebSocket 통신 서비스
import type { WebSocketMessage, ProgressData, ProjectJSON, EndAckData } from "./types.svelte.js";
import { modalRune } from "./modalRunes.svelte.js";

export class WebSocketService {
  private socket: WebSocket | null = null;
  private readonly WS_URL = "wss://api-dev.bit41.net/v1/ws/train";

  async startTraining(projectData: ProjectJSON): Promise<void> {
    try {
      // 웹소켓 연결
      this.socket = new WebSocket(this.WS_URL);

      this.socket.onopen = () => {
        modalRune.setBaseContent("✅ 웹소켓 연결 성공\n🚀 블록 데이터 전송 중...");

        // 자동으로 블록 데이터 전송
        try {
          const initPacket = {
            id: "Init",
            code_lang: "keras",
            project: projectData
          };

          this.socket!.send(JSON.stringify(initPacket));
          modalRune.setBaseContent("✅ 블록 데이터 전송 완료\n⏳ 학습 초기화 대기 중...");
          console.log("전송된 블록 데이터:", projectData);
        } catch (error) {
          modalRune.setBaseContent(`❌ 블록 전송 오류: ${(error as Error).message}`);
          modalRune.setTrainingState(false);
        }
      };

      this.socket.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          this.handleWebSocketMessage(data);
        } catch (error) {
          modalRune.setBaseContent(`❌ 메시지 파싱 오류: ${error}`);
          console.error("Message parsing error:", error);
        }
      };

      this.socket.onclose = (event) => {
        modalRune.setTrainingState(false);

        let closeReason = "";
        if (event.code === 1000) {
          closeReason = "정상 종료";
        } else if (event.code === 1006) {
          closeReason = "비정상 종료 (서버 연결 실패)";
        } else {
          closeReason = `종료 코드: ${event.code}`;
        }

        // 학습 완료가 아닌 경우에만 오류 메시지 표시
        if (!modalRune.state.baseModalContent.includes("🎉 학습 완료!")) {
          modalRune.setBaseContent(
            modalRune.state.baseModalContent + `\n\n🔌 웹소켓 연결 종료 - ${closeReason}`
          );
        }

        console.log("WebSocket 연결 종료:", event);
      };

      this.socket.onerror = (error) => {
        modalRune.setBaseContent("❌ 웹소켓 연결 오류 - 서버 상태를 확인해주세요");
        modalRune.setTrainingState(false);
        console.error("WebSocket 오류:", error);
      };
    } catch (error) {
      modalRune.setBaseContent(`❌ 웹소켓 초기화 오류: ${error}`);
      modalRune.setTrainingState(false);
      console.error("WebSocket 초기화 오류:", error);
    }
  }

  private handleWebSocketMessage(data: WebSocketMessage): void {
    console.log("WebSocket 메시지 수신:", data);

    switch (data.id) {
      case "InitAck":
        modalRune.setRunId(data.run_id as string);
        modalRune.setBaseContent(`✅ 학습 초기화 완료\n\n🆔 Run ID: ${data.run_id}\n\n`);
        modalRune.setEpochInfo("⏳ 학습 진행 중...\n");
        break;

      case "ProgressAck":
        this.handleProgressUpdate(data as unknown as ProgressData);
        break;

      case "RuntimeErrorAck":
        modalRune.setBaseContent(
          `🚫 학습 오류 발생\n\n🆔 Run ID: ${data.run_id}\n\n📜오류 메시지: ${data.message}`
        );
        modalRune.setEpochInfo("");
        modalRune.setTrainingState(false);
        break;

      case "BlockErrorAck":
        modalRune.setBaseContent(
          `❗블럭 오류 발생\n\n🆔 Run ID: ${data.run_id}\n\n📜오류 메시지: ${data.message}`
        );
        modalRune.setEpochInfo("");
        modalRune.setTrainingState(false);
        break;

      case "EndAck":
        this.handleTrainingComplete(data as unknown as EndAckData);
        break;

      default:
        modalRune.setBaseContent(
          modalRune.state.baseModalContent + `\n\n❓ 알 수 없는 메시지: ${data.id}`
        );
    }
  }

  private handleProgressUpdate(data: ProgressData): void {
    const { epoch, total_epochs, batches, total_batches, loss, acc, val_loss, val_acc } = data;
    const currentEpoch = epoch;
    const currentBatch = batches?.[currentEpoch - 1] ?? "N/A";

    // 현재 에포크의 훈련 결과
    const currentLoss = loss?.[currentEpoch - 1]?.toFixed(4) ?? "N/A";
    const currentAcc = acc?.[currentEpoch - 1]?.toFixed(4) ?? "N/A";

    // 검증 결과는 완료된 에포크에서 가져오기
    let validationEpoch = currentEpoch - 1;
    let validationLoss = "N/A";
    let validationAcc = "N/A";

    // 완료된 에포크 중에서 검증 값이 있는 마지막 에포크를 찾기
    for (let i = currentEpoch - 1; i >= 0; i--) {
      if (val_loss?.[i] !== null && val_loss?.[i] !== undefined) {
        validationLoss = val_loss[i].toFixed(4);
        validationAcc = val_acc?.[i]?.toFixed(4) ?? "N/A";
        validationEpoch = i + 1;
        break;
      }
    }

    // 현재 에포크 정보 업데이트
    const epochInfo =
      `📊 학습 진행 상황:\n` +
      `에포크: ${currentEpoch}/${total_epochs}\n` +
      `배치: ${currentBatch}/${total_batches}\n\n` +
      `📈 현재 에포크 결과:\n` +
      `  손실: ${currentLoss}\n` +
      `  정확도: ${currentAcc}\n\n` +
      `📊 검증 결과 (에포크 ${validationEpoch}):\n` +
      `  검증 손실: ${validationLoss}\n` +
      `  검증 정확도: ${validationAcc}`;

    modalRune.setEpochInfo(epochInfo);
  }

  private handleTrainingComplete(data: EndAckData): void {
    const finalLoss = data.loss[data.loss.length - 1];
    const finalAcc = data.acc[data.acc.length - 1];
    const finalValLoss = data.val_loss[data.val_loss.length - 1];
    const finalValAcc = data.val_acc[data.val_acc.length - 1];

    modalRune.setBaseContent(
      `🎉 학습 완료!\n\n` +
        `🆔 Run ID: ${data.run_id}\n\n` +
        `⏱️ 총 소요 시간: ${data.duration}ms\n\n`
    );

    modalRune.setEpochInfo(
      `🏆 최종 결과:\n` +
        `  최종 손실: ${finalLoss?.toFixed(4) || "N/A"}\n` +
        `  최종 정확도: ${finalAcc?.toFixed(4) || "N/A"}\n` +
        `  최종 검증 손실: ${finalValLoss?.toFixed(4) || "N/A"}\n` +
        `  최종 검증 정확도: ${finalValAcc?.toFixed(4) || "N/A"}`
    );

    modalRune.setTrainingState(false);
  }

  disconnect(): void {
    if (this.socket) {
      this.socket.close();
      this.socket = null;
    }
  }
}
