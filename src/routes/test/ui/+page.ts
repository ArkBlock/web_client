import { getProject } from "$lib/api/project";
import type { PageLoad } from "./$types";

export const load: PageLoad = async ({ data, fetch, url }) => {
  const projectId = url.searchParams.get("project");
  const project = projectId ? await getProject(projectId, fetch) : undefined;

  return { ...data, project, projectId };
};
