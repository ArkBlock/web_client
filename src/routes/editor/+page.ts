import { getProject, getProjectInfo } from "$lib/api/project";
import { redirect } from "@sveltejs/kit";
import type { PageLoad } from "./$types";
import { getModels } from "$lib/api/model";

export const load: PageLoad = async ({ data, fetch, url, depends }) => {
  const projectId = url.searchParams.get("project");

  // 프로젝트 정보가 변경될 때를 위한 의존성 추가
  depends("app:projectList");

  // 특정 프로젝트 정보 변경 감지 (projectId가 있을 때만)
  if (projectId) {
    depends(`app:project:${projectId}`);
  }

  const project = projectId ? await getProject(projectId, fetch) : undefined;
  const projectInfo = projectId ? await getProjectInfo(projectId, fetch) : undefined;

  if (projectId && !project) {
    redirect(307, "/login");
  }

  let models = await getModels(fetch);

  // TODO: 예외 처리
  if (!models) {
    models = [];
  }

  return { ...data, models, project, projectInfo, projectId };
};
