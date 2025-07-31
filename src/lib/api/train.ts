// 학습 관련 API (최적화, 에러체크, 코드생성)
import { PUBLIC_APP_API_BASE } from "$env/static/public";

// 타입 정의 예시
export interface OptimizeProject {
  version: number;
  inputs: Record<string, unknown>[];
  layers: Record<string, unknown>[];
  compile: Record<string, unknown>;
  fit: Record<string, unknown>;
}

// SSE 최적화 (POST /v1/train/optimize)
export function optimizeProjectSSE(
  projectData: OptimizeProject,
  onInit: () => void,
  onEnd: (project: OptimizeProject) => void,
  onError: (message: string) => void
): EventSourcePolyfill {
  const url = `${PUBLIC_APP_API_BASE}/v1/train/optimize`;
  const requestData = {
    code_lang: "keras",
    project: projectData
  };

  console.log("최적화 요청 URL:", url);
  console.log("최적화 요청 데이터:", requestData);

  const eventSource = new EventSourcePolyfill(url, {
    headers: { "Content-Type": "application/json" },
    payload: JSON.stringify(requestData)
  });
  eventSource.onmessage = (event: MessageEvent) => {
    try {
      console.log("최적화 SSE 응답:", event.data);
      const data = JSON.parse(event.data) as Record<string, unknown>;
      console.log("파싱된 데이터:", data);

      if (data.id === "InitAck") {
        console.log("최적화 초기화 완료");
        onInit();
      } else if (data.id === "End" && data.project) {
        console.log("최적화 완료, 프로젝트:", data.project);
        eventSource.close();
        onEnd(data.project as OptimizeProject);
      } else if (data.id === "RuntimeErrorAck") {
        console.log("최적화 런타임 오류:", data.message);
        eventSource.close();
        onError((data.message as string) || "최적화 중 서버 오류 발생");
      } else {
        console.log("알 수 없는 패킷:", data);
      }
    } catch (error) {
      console.error("최적화 패킷 파싱 실패:", error);
      eventSource.close();
      onError("최적화 패킷 파싱 실패");
    }
  };
  eventSource.onerror = (error) => {
    console.error("최적화 SSE 오류:", error);
    eventSource.close();
    const errorMessage = error instanceof Error ? error.message : "최적화에 실패했습니다.";
    onError(errorMessage);
  };
  return eventSource;
}

// 프로젝트 에러 체크 (POST /v1/train/error)
export async function checkProjectErrorsAPI(projectData: OptimizeProject): Promise<unknown> {
  const response = await fetch(`${PUBLIC_APP_API_BASE}/v1/train/error`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      code_lang: "keras",
      project: projectData
    })
  });
  if (!response.ok) throw new Error("프로젝트 에러 체크 실패");
  return await response.json();
}

// 파이썬 코드 생성 (POST /v1/train/code)
export async function generateTrainCodeAPI(projectData: OptimizeProject): Promise<unknown> {
  const response = await fetch(`${PUBLIC_APP_API_BASE}/v1/train/code`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      code_lang: "keras",
      project: projectData
    })
  });
  if (!response.ok) throw new Error("코드 생성 실패");
  return await response.json();
}

// EventSourcePolyfill (POST 지원, 타임아웃 설정 추가)
class EventSourcePolyfill {
  xhr: XMLHttpRequest;
  listeners: Record<string, unknown>;
  onmessage: ((event: MessageEvent) => void) | null = null;
  onerror: ((err?: unknown) => void) | null = null;
  _aborted = false;
  constructor(
    url: string,
    { headers, payload }: { headers?: Record<string, string>; payload?: string }
  ) {
    this.xhr = new XMLHttpRequest();
    this.xhr.open("POST", url);

    // 타임아웃 설정 (30분 = 1800000ms)
    this.xhr.timeout = 1800000;

    if (headers) {
      Object.entries(headers).forEach(([k, v]) => this.xhr.setRequestHeader(k, v as string));
    }
    this.listeners = {};
    this.xhr.onreadystatechange = () => {
      if (this._aborted) return;
      if (this.xhr.readyState === 3 || this.xhr.readyState === 4) {
        const lines = this.xhr.responseText.split(/\r?\n/);
        for (const line of lines) {
          if (line.startsWith("data:")) {
            const data = line.slice(5).trim();
            if (this.onmessage && !this._aborted) this.onmessage({ data } as MessageEvent);
          }
        }
        if (this.xhr.readyState === 4) {
          if (this.onerror && !this._aborted) this.onerror();
        }
      }
    };

    // 타임아웃 이벤트 핸들러 추가
    this.xhr.ontimeout = () => {
      console.error("SSE 연결 타임아웃 (30분 초과)");
      if (this.onerror && !this._aborted) {
        this.onerror(new Error("SSE 연결 타임아웃 (30분 초과)"));
      }
    };

    this.xhr.send(payload);
  }
  close() {
    this._aborted = true;
    this.xhr.abort();
  }
  cancel() {
    this._aborted = true;
    this.xhr.abort();
  }
}
