import { getProjects } from "$lib/api/project";
import { redirect } from "@sveltejs/kit";
import type { PageLoad } from "./$types";

export const load: PageLoad = async ({ depends, fetch, parent }) => {
  const { authUser } = await parent();
  if (!authUser) {
    redirect(307, "/test/ui/login");
  }

  const projects = (await getProjects(fetch)) ?? [];

  depends("app:projectList");

  return { projects };
};
