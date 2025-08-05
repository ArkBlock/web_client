// 타입 정의 예시
export interface OptimizeProject {
  version: number;
  inputs: Record<string, unknown>[];
  layers: Record<string, unknown>[];
  compile: Record<string, unknown>;
  fit: Record<string, unknown>;
}

// 프로젝트 에러 체크 (POST /v1/train/error)
export async function checkProjectErrorsAPI(projectData: OptimizeProject): Promise<unknown> {
  const response = await fetch(`/api/v1/train/error`, {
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
  const response = await fetch(`/api/v1/train/code`, {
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
