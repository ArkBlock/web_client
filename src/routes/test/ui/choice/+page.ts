import { getProjects } from "$lib/api/project";
import { redirect } from "@sveltejs/kit";
import type { PageLoad } from "./$types";

export const load: PageLoad = async ({ fetch }) => {
  const projects = await getProjects(fetch);
  if (!projects) {
    redirect(307, "/test/ui/login");
  }

  return { projects };
};
