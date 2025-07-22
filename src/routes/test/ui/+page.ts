import { getProject } from "$lib/api/project";
import { redirect } from "@sveltejs/kit";
import type { PageLoad } from "./$types";

export const load: PageLoad = async ({ data, fetch, url }) => {
  const projectId = url.searchParams.get("project");
  const project = projectId ? await getProject(projectId, fetch) : undefined;

  if (projectId && !project) {
    redirect(307, "/test/ui/login");
  }

  return { ...data, project, projectId };
};
