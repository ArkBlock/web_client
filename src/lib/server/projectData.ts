/* eslint-disable @typescript-eslint/no-explicit-any */
// 프로젝트 데이터 저장소 (API 서버 간 공유)
const projects: Array<{
  id: string;
  name: string;
  description: string;
  data: {
    inputs: any[];
    layers: any[];
    metadata: {
      camera: {
        pos: [number, number];
        zoom: number;
      };
      block_pos: any[];
      optimized_blocks: number[];
    };
  };
}> = [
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
        block_pos: [],
        optimized_blocks: []
      }
    }
  }
];

interface ProjectData {
  name: string;
  description?: string;
  data?: {
    inputs: any[];
    layers: any[];
    metadata: {
      camera: {
        pos: [number, number];
        zoom: number;
      };
      block_pos: any[];
      optimized_blocks: number[];
    };
  };
}

interface UpdateData {
  name?: string;
  description?: string;
  data?: any;
}

export function getAllProjects() {
  return projects;
}

export function getProjectById(id: string) {
  return projects.find((p) => p.id === id);
}

export function createProject(projectData: ProjectData) {
  const newProject = {
    id: crypto.randomUUID(),
    name: projectData.name,
    description: projectData.description || "",
    data: projectData.data || {
      inputs: [],
      layers: [],
      metadata: {
        camera: {
          pos: [0, 0],
          zoom: 1
        },
        block_pos: [],
        optimized_blocks: []
      }
    }
  };
  projects.push(newProject);
  return newProject;
}

export function updateProject(id: string, updateData: UpdateData) {
  const projectIndex = projects.findIndex((p) => p.id === id);
  if (projectIndex === -1) return null;

  projects[projectIndex] = {
    ...projects[projectIndex],
    ...updateData
  };
  return projects[projectIndex];
}

export function deleteProject(id: string) {
  const projectIndex = projects.findIndex((p) => p.id === id);
  if (projectIndex === -1) return false;

  projects.splice(projectIndex, 1);
  return true;
}
