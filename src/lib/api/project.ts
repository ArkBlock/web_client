export interface ProjectSimpleResponse {
  id: string;
  name: string;
  description: string;
}

export interface ProjectResponse {
  id: string;
  data: unknown;
  created_at: string;
  updated_at: string;
}

export const getProjects = async (
  fetchFn: typeof fetch = fetch
): Promise<ProjectSimpleResponse[] | undefined> => {
  try {
    const res = await fetchFn(`/api/v1/projects`, {
      credentials: "include",
      headers: { "Content-Type": "application/json" }
    });

    if (!res.ok) {
      console.error(`프로젝트 목록 조회 실패: ${res.status} ${res.statusText}`);
      if (res.status === 401) {
        console.error("인증이 필요합니다. 로그인 상태를 확인해주세요.");
      }
      return undefined;
    }

    const data: ProjectSimpleResponse[] = await res.json();

    return data;
  } catch (err: unknown) {
    console.error("Cannot get projects.", err);
    return undefined;
  }
};

export const getProject = async (
  id: string,
  fetchFn: typeof fetch = fetch
): Promise<ProjectResponse | undefined> => {
  try {
    const res = await fetchFn(`/api/v1/projects/${id}`, {
      credentials: "include",
      headers: { "Content-Type": "application/json" }
    });

    if (!res.ok) {
      return undefined;
    }

    const data: ProjectResponse = await res.json();

    return data;
  } catch (err) {
    console.error(`Cannot get project with the ID "${id}".`, err);
    return undefined;
  }
};

// 프로젝트 정보(이름, 설명 포함)를 가져오는 함수
export const getProjectInfo = async (
  id: string,
  fetchFn: typeof fetch = fetch
): Promise<ProjectSimpleResponse | undefined> => {
  try {
    const projects = await getProjects(fetchFn);
    if (!projects) {
      return undefined;
    }

    const project = projects.find((p) => p.id === id);
    return project;
  } catch (err) {
    console.error(`Cannot get project info with the ID "${id}".`, err);
    return undefined;
  }
};

export const createProject = async (
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  project: any
): Promise<string | undefined> => {
  try {
    const res = await fetch(`/api/v1/projects`, {
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      method: "POST",
      body: JSON.stringify(project)
    });

    if (res.status !== 201) {
      console.error(`프로젝트 생성 실패: ${res.status} ${res.statusText}`);
      if (res.status === 401) {
        console.error("인증이 필요합니다. 로그인 상태를 확인해주세요.");
      }
      return undefined;
    }

    const data = res.headers.get("Location")?.split("/").pop();

    return data;
  } catch (err: unknown) {
    console.error("Cannot create the project.", err);
    return undefined;
  }
};

// 프로젝트 수정
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const updateProject = async (id: string, projectData: any) => {
  try {
    // 서버가 기대하는 필드만 추출
    const patchPayload = {
      name: projectData.name,
      description: projectData.description,
      data: projectData.version
        ? {
            version: projectData.version,
            inputs: projectData.inputs,
            layers: projectData.layers,
            compile: projectData.compile,
            fit: projectData.fit,
            metadata: projectData.metadata
          }
        : projectData.data
    };

    const res = await fetch(`/api/v1/projects/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(patchPayload)
    });

    if (!res.ok) throw new Error("프로젝트 수정 실패");

    // 서버가 빈 응답(204 No Content 등)을 반환할 수 있으므로, 안전하게 처리
    let updated = null;
    const text = await res.text();
    if (text && text.trim().length > 0) {
      updated = JSON.parse(text);
    }

    // 프로젝트 이름, 설명 디버깅용
    //console.log("[DEBUG] Project updated successfully:", { id, name: projectData.name, description: projectData.description });

    return updated;
  } catch (err: unknown) {
    console.error("Cannot update the project.", err);
    return null;
  }
};

export const deleteProject = async (id: string): Promise<boolean> => {
  try {
    const res = await fetch(`/api/v1/projects/${id}`, {
      method: "DELETE",
      credentials: "include"
    });

    if (!res.ok) throw new Error("프로젝트 삭제 실패");

    return true;
  } catch (err: unknown) {
    console.error(`Cannot delete the project with the ID ${id}.`, err);
    return false;
  }
};

export const deleteAllProjects = async (): Promise<boolean> => {
  try {
    const res = await fetch(`/api/v1/projects`, {
      method: "DELETE",
      credentials: "include"
    });

    if (!res.ok) throw new Error("프로젝트 전체 삭제 실패");

    return true;
  } catch (err: unknown) {
    console.error("Cannot delete all projects.", err);
    return false;
  }
};
