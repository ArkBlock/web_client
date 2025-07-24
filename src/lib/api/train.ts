// 학습 관련 API (최적화, 에러체크, 코드생성)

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
  const url = "/api/v1/train/optimize";
  const eventSource = new EventSourcePolyfill(url, {
    headers: { "Content-Type": "application/json" },
    payload: JSON.stringify({ ...projectData })
  });
  eventSource.onmessage = (event: MessageEvent) => {
    try {
      const data = JSON.parse(event.data) as Record<string, unknown>;
      if (data.id === "InitAck") {
        onInit();
      } else if (data.id === "EndAck" && data.project) {
        eventSource.close();
        onEnd(data.project as OptimizeProject);
      } else if (data.id === "RuntimeErrorAck") {
        eventSource.close();
        onError((data.message as string) || "최적화 중 서버 오류 발생");
      }
    } catch {
      eventSource.close();
      onError("최적화 패킷 파싱 실패");
    }
  };
  eventSource.onerror = () => {
    eventSource.close();
    onError("최적화에 실패했습니다.");
  };
  return eventSource;
}

// 프로젝트 에러 체크 (POST /v1/train/error)
export async function checkProjectErrorsAPI(projectData: OptimizeProject): Promise<unknown> {
  const response = await fetch("/api/v1/train/error", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(projectData)
  });
  if (!response.ok) throw new Error("프로젝트 에러 체크 실패");
  return await response.json();
}

// 파이썬 코드 생성 (POST /v1/train/code)
export async function generateTrainCodeAPI(projectData: OptimizeProject): Promise<unknown> {
  const response = await fetch("/api/v1/train/code", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(projectData)
  });
  if (!response.ok) throw new Error("코드 생성 실패");
  return await response.json();
}

// EventSourcePolyfill (POST 지원, 기존 코드 그대로 복사)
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
