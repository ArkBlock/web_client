import { json } from "@sveltejs/kit";
import type { RequestHandler } from "./$types";

// 임시 데이터 저장소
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

export const GET: RequestHandler = async () => {
  console.log("GET /api/v1/projects 호출됨");
  const projectList = projects.map((project) => ({
    id: project.id,
    name: project.name,
    description: project.description
  }));
  return json(projectList);
};

export const POST: RequestHandler = async ({ request }) => {
  console.log("POST /api/v1/projects 호출됨");
  try {
    const body = await request.json();
    console.log("받은 데이터:", body);

    const { name, description, data } = body;

    if (!name) {
      return json({ error: "프로젝트 이름은 필수입니다." }, { status: 400 });
    }

    const newProject = {
      id: crypto.randomUUID(),
      name,
      description: description || "",
      data: data || {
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
    };

    projects.push(newProject);
    console.log("생성된 프로젝트:", newProject);

    return json(newProject, { status: 201 });
  } catch (error) {
    console.error("프로젝트 생성 오류:", error);
    return json({ error: "프로젝트 생성 중 오류가 발생했습니다." }, { status: 500 });
  }
};
