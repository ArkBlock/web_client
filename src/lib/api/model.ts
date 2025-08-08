const API_BASE = "/api/v1/models";

export async function getModels(fetchFn: typeof fetch = fetch) {
  try {
    const res = await fetchFn(API_BASE);

    if (!res.ok) {
      return undefined;
    }

    const data = await res.json();

    return data;
  } catch (err) {
    console.error("Cannot get the current user.", err);
    return undefined;
  }
}

export async function getModelById(id: string) {
  const res = await fetch(`${API_BASE}/${id}`);

  if (!res.ok) throw new Error("모델 정보를 불러오지 못했습니다.");

  return await res.json();
}
