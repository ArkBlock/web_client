const API_BASE = "/api/v1/models";

export async function getModels(fetchFn: typeof fetch = fetch) {
  const res = await fetchFn(API_BASE);

  if (!res.ok) throw new Error("모델 목록을 불러오지 못했습니다.");

  console.log("models:", res);

  return await res.json();
}

export async function getModelById(id: string) {
  const res = await fetch(`${API_BASE}/${id}`);

  if (!res.ok) throw new Error("모델 정보를 불러오지 못했습니다.");

  console.log("id:", res);

  return await res.json();
}
