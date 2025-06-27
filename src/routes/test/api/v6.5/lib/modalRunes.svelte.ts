// src/lib/modalRune.ts - Svelte 5 runes를 사용한 모달 상태 관리

import type { ModalState } from "./types.svelte.js";

// Svelte 5 runes를 사용한 모달 상태 관리
class ModalRune {
  // 반응형 상태 정의
  state = $state<ModalState>({
    showModal: false,
    isTraining: false,
    runId: null,
    baseModalContent: "",
    currentEpochInfo: ""
  });

  // 파생된 상태 - 모달 내용 자동 업데이트
  content = $derived(() => {
    return this.state.baseModalContent + this.state.currentEpochInfo;
  });

  // 모달 열기
  openModal = () => {
    this.state.showModal = true;
    this.state.isTraining = true;
    this.state.baseModalContent = "🔄 웹소켓 연결 중...";
    this.state.currentEpochInfo = "";
    this.state.runId = null;
  };

  // 모달 닫기
  closeModal = () => {
    this.state.showModal = false;
    this.state.isTraining = false;
    this.state.baseModalContent = "";
    this.state.currentEpochInfo = "";
    this.state.runId = null;
  };

  // 기본 내용 설정
  setBaseContent = (content: string) => {
    this.state.baseModalContent = content;
    // $derived()가 자동으로 업데이트하므로 수동 업데이트 불필요
  };

  // 에포크 정보 설정
  setEpochInfo = (content: string) => {
    this.state.currentEpochInfo = content;
    // $derived()가 자동으로 업데이트하므로 수동 업데이트 불필요
  };

  // Run ID 설정
  setRunId = (id: string) => {
    this.state.runId = id;
  };

  // 학습 상태 설정
  setTrainingState = (training: boolean) => {
    this.state.isTraining = training;
  };
}

// 싱글톤 인스턴스 생성
export const modalRune = new ModalRune();
