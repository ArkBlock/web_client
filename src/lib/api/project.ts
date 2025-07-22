import { APP_API_BASE } from "$lib/constants";

export interface ProjectSimpleResponse {
  id: string;
  name: string;
  description: string;
}

export const getProjects = async (
  fetchFn: typeof fetch = fetch
): Promise<ProjectSimpleResponse[] | undefined> => {
  try {
    const res = await fetchFn(`${APP_API_BASE}/v1/projects`, { credentials: "include" });

    if (!res.ok) {
      return undefined;
    }

    const data: ProjectSimpleResponse[] = await res.json();

    return data;
  } catch (err) {
    console.error("Cannot get projects.", err);
    return undefined;
  }
};
