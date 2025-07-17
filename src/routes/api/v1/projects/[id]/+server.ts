import { json } from "@sveltejs/kit";
import type { RequestHandler } from "./$types";

// 임시 데이터 저장소 (실제로는 공유되어야 함)
const projects = [
  {
    id: "3fa85f64-5717-4562-b3fc-2c963f66afa6",
    name: "샘플 프로젝트",
    description: "샘플 프로젝트입니다.",
    data: {
      inputs: [],
      layers: [],
      metadata: {
        camera: {
          pos: [0, 0],
          zoom: 1
        },
        block_pos: []
      }
    }
  }
];

export const GET: RequestHandler = async ({ params }) => {
  const { id } = params;
  console.log("GET /api/v1/projects/[id] 호출됨, id:", id);

  const project = projects.find((p) => p.id === id);

  if (!project) {
    return json({ error: "프로젝트를 찾을 수 없습니다." }, { status: 404 });
  }

  return json(project);
};

export const PATCH: RequestHandler = async ({ params, request }) => {
  const { id } = params;
  console.log("PATCH /api/v1/projects/[id] 호출됨, id:", id);
  try {
    const body = await request.json();
    const { name, description, data } = body;

    const projectIndex = projects.findIndex((p) => p.id === id);

    if (projectIndex === -1) {
      return json({ error: "프로젝트를 찾을 수 없습니다." }, { status: 404 });
    }

    projects[projectIndex] = {
      ...projects[projectIndex],
      ...(name && { name }),
      ...(description !== undefined && { description }),
      ...(data && { data })
    };

    return json(projects[projectIndex]);
  } catch (error) {
    console.error("프로젝트 수정 오류:", error);
    return json({ error: "프로젝트 수정 중 오류가 발생했습니다." }, { status: 500 });
  }
};

export const DELETE: RequestHandler = async ({ params }) => {
  const { id } = params;
  console.log("DELETE /api/v1/projects/[id] 호출됨, id:", id);

  const projectIndex = projects.findIndex((p) => p.id === id);

  if (projectIndex === -1) {
    return json({ error: "프로젝트를 찾을 수 없습니다." }, { status: 404 });
  }

  projects.splice(projectIndex, 1);

  return json({ message: "프로젝트가 삭제되었습니다." });
};
