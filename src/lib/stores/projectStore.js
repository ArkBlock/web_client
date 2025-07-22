// src/lib/stores/projectStore.js
/* eslint-disable */
//@ts-nocheck

import { writable } from "svelte/store";
import { goto } from "$app/navigation";

// 프로젝트 목록과 현재 프로젝트 상태
export const projectList = writable([]);
export const currentProject = writable(null);
export const projectLoading = writable(false);
export const projectError = writable(null);

// 프로젝트 목록 불러오기
export async function fetchProjectList() {
  projectLoading.set(true);
  projectError.set(null);
  try {
    const res = await fetch("/api/v1/projects", {
      credentials: "include"
    });
    if (res.status === 401) {
      goto("/test/ui/login");
      return;
    }
    if (!res.ok) throw new Error("프로젝트 목록 불러오기 실패");
    const list = await res.json();
    projectList.set(list);
  } catch (e) {
    projectError.set(e.message);
  } finally {
    projectLoading.set(false);
  }
}

// 프로젝트 상세 불러오기
export async function fetchProjectDetail(id) {
  projectLoading.set(true);
  projectError.set(null);
  try {
    const res = await fetch(`/api/v1/projects/${id}`, {
      credentials: "include"
    });
    if (res.status === 401) {
      goto("/test/ui/login");
      return null;
    }
    if (!res.ok) throw new Error("프로젝트 불러오기 실패");
    const data = await res.json();
    currentProject.set(data);
    return data;
  } catch (e) {
    projectError.set(e.message);
    return null;
  } finally {
    projectLoading.set(false);
  }
}

// 프로젝트 생성
export async function createProject(projectData) {
  projectLoading.set(true);
  projectError.set(null);
  try {
    const res = await fetch("/api/v1/projects", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(projectData)
    });
    if (res.status === 401) {
      goto("/test/ui/login");
      return null;
    }
    if (!res.ok) {
      const errorData = await res.text();
      console.error("프로젝트 생성 실패:", res.status, errorData);
      throw new Error(`프로젝트 생성 실패 (${res.status}): ${errorData}`);
    }

    // 201 응답에서 Location 헤더를 통해 생성된 프로젝트 ID 확인
    const location = res.headers.get("Location");
    let created = null;

    // 응답 본문이 있는 경우에만 JSON 파싱 시도
    const responseText = await res.text();
    if (responseText.trim()) {
      try {
        created = JSON.parse(responseText);
      } catch (e) {
        console.warn("응답 본문 파싱 실패:", e);
      }
    }

    // Location 헤더에서 프로젝트 ID 추출
    if (location && !created) {
      const projectId = location.split("/").pop();
      created = { id: projectId };
    }

    console.log("프로젝트 생성 성공:", created);
    await fetchProjectList();
    return created;
  } catch (e) {
    console.error("프로젝트 생성 오류:", e);
    projectError.set(e.message);
    return null;
  } finally {
    projectLoading.set(false);
  }
}

// 프로젝트 수정
export async function updateProject(id, projectData) {
  projectLoading.set(true);
  projectError.set(null);
  try {
    // 서버가 기대하는 필드만 추출
    const patchPayload = {
      name: projectData.name ?? projectData.metadata?.name,
      description: projectData.description ?? projectData.metadata?.description,
      data: projectData.version
        ? {
            version: projectData.version,
            inputs: projectData.inputs,
            layers: projectData.layers,
            compile: projectData.compile,
            fit: projectData.fit,
            metadata: projectData.metadata
          }
        : undefined
    };
    const res = await fetch(`/api/v1/projects/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      credentials: "include",
      body: JSON.stringify(patchPayload)
    });
    if (res.status === 401) {
      goto("/test/ui/login");
      return null;
    }
    if (!res.ok) throw new Error("프로젝트 수정 실패");

    // 서버가 빈 응답(204 No Content 등)을 반환할 수 있으므로, 안전하게 처리
    let updated = null;
    const text = await res.text();
    if (text && text.trim().length > 0) {
      updated = JSON.parse(text);
    }

    // 프로젝트 목록에서 해당 프로젝트를 실시간으로 업데이트
    projectList.update((list) =>
      list.map((project) =>
        project.id === id
          ? {
              ...project,
              data: {
                ...project.data,
                metadata: {
                  ...project.data?.metadata,
                  name: patchPayload.name,
                  description: patchPayload.description
                }
              }
            }
          : project
      )
    );

    return updated;
  } catch (e) {
    projectError.set(e.message);
    return null;
  } finally {
    projectLoading.set(false);
  }
}

// 프로젝트 삭제
export async function deleteProject(id, skipRefresh = false) {
  projectLoading.set(true);
  projectError.set(null);
  try {
    const res = await fetch(`/api/v1/projects/${id}`, {
      method: "DELETE",
      credentials: "include"
    });
    if (res.status === 401) {
      goto("/test/ui/login");
      return false;
    }
    if (!res.ok) throw new Error("프로젝트 삭제 실패");
    if (!skipRefresh) await fetchProjectList();
    return true;
  } catch (e) {
    projectError.set(e.message);
    return false;
  } finally {
    projectLoading.set(false);
  }
}

// 프로젝트 전체 삭제
export async function deleteAllProjects() {
  let list;
  projectList.subscribe((v) => (list = v))();
  if (!list || list.length === 0) return;
  await Promise.all(list.map((project) => deleteProject(project.id, true)));
  await fetchProjectList();
}
