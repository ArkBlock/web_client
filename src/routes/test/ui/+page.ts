import { getProject } from "$lib/api/project";
import { redirect } from "@sveltejs/kit";
import type { PageLoad } from "./$types";
import { getModels } from "$lib/api/model";

export const load: PageLoad = async ({ data, fetch, url }) => {
  const projectId = url.searchParams.get("project");
  const project = projectId ? await getProject(projectId, fetch) : undefined;

  if (projectId && !project) {
    redirect(307, "/test/ui/login");
  }

  const models = await getModels(fetch);

  return { ...data, models, project, projectId };
};
