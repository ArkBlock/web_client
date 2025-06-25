// 웹소켓 통신 로직
import type { AppState, ProgressData, EndData } from "../types.js";

export class WebSocketService {
  private static WS_URL = "wss://api-dev.bit41.net/ws/train";

  static connect(state: AppState): void {
    if (state.socket && state.socket.readyState === WebSocket.OPEN) {
      state.apiResponse = "이미 웹소켓에 연결되어 있습니다";
      return;
    }

    try {
      state.apiResponse = "웹소켓 연결 중...";
      state.trainingStatus = "waiting";

      const newSocket = new WebSocket(this.WS_URL);

      const initTimer = setTimeout(() => {
        if (newSocket && newSocket.readyState !== WebSocket.CLOSED) {
          state.apiResponse = "15초 내에 연결이 완료되지 않아 종료합니다";
          newSocket.close();
        }
      }, 15000);

      newSocket.onopen = () => {
        clearTimeout(initTimer);
        state.isConnected = true;
        state.apiResponse = "웹소켓 연결 성공 - 블록 데이터를 전송할 수 있습니다";
        console.log("WebSocket 연결 성공");
      };

      newSocket.onmessage = (event) => {
        try {
          const data = JSON.parse(event.data);
          this.handleMessage(state, data);
        } catch (error) {
          state.apiResponse = `메시지 파싱 오류: ${error}`;
          console.error("Message parsing error:", error);
        }
      };

      newSocket.onclose = (event) => {
        clearTimeout(initTimer);
        state.isConnected = false;
        state.runId = null;
        state.trainingStatus = "waiting";

        const closeReason =
          event.code === 1000
            ? "정상 종료"
            : event.code === 1006
              ? "비정상 종료 (서버 연결 실패)"
              : `종료 코드: ${event.code}`;

        state.apiResponse = `웹소켓 연결 종료 - ${closeReason}`;
        console.log("WebSocket 연결 종료:", event);
      };

      newSocket.onerror = (error) => {
        state.isConnected = false;
        state.trainingStatus = "error";
        state.apiResponse = "웹소켓 연결 오류 - 서버 상태를 확인해주세요";
        console.error("WebSocket 오류:", error);
      };

      state.socket = newSocket;
    } catch (error) {
      state.trainingStatus = "error";
      state.apiResponse = `웹소켓 초기화 오류: ${error}`;
      console.error("WebSocket 초기화 오류:", error);
    }
  }

  static disconnect(state: AppState): void {
    if (state.socket) {
      state.socket.close();
      state.socket = null;
      state.isConnected = false;
      state.runId = null;
      state.trainingStatus = "waiting";
      state.currentProgress = null;
      state.finalResults = null;
      state.apiResponse = "웹소켓 연결 해제됨";
    }
  }

  // eslint-disable-next-line
  static sendBlocks(state: AppState, blockData: any): void {
    if (!state.socket || state.socket.readyState !== WebSocket.OPEN) {
      state.apiResponse = "먼저 웹소켓에 연결해주세요";
      return;
    }

    try {
      const initPacket = {
        id: "Init",
        code_lang: "keras",
        code: JSON.stringify(blockData)
      };

      state.socket.send(JSON.stringify(initPacket));
      state.trainingStatus = "initializing";
      state.currentProgress = null;
      state.finalResults = null;
      state.apiResponse = "블록 데이터 전송됨 - 학습 시작 요청 전송";
      console.log("전송된 블록 데이터:", blockData);
    } catch (error) {
      state.trainingStatus = "error";
      state.apiResponse = `블록 전송 오류: ${error}`;
    }
  }

  // eslint-disable-next-line
  private static handleMessage(state: AppState, data: any): void {
    console.log("WebSocket 메시지 수신:", data);

    switch (data.id) {
      case "InitAck":
        state.runId = data.run_id;
        state.trainingStatus = "initializing";
        state.apiResponse = `학습 초기화 완료 (Run ID: ${data.run_id})`;
        break;

      case "ProgressAck":
        state.trainingStatus = "training";
        state.currentProgress = data as ProgressData;
        state.apiResponse = `학습 진행 중... 에포크 ${data.epochs}/${data.total_epochs}`;
        break;

      case "EndAck":
        state.trainingStatus = "completed";
        state.finalResults = data as EndData;
        state.apiResponse = `학습 완료! 총 소요 시간: ${(data.duration / 1000).toFixed(2)}초`;
        break;

      default:
        state.apiResponse = `알 수 없는 메시지: ${data.id}`;
    }
  }
}
