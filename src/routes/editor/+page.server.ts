import type { PageServerLoad } from "./$types";

export const load: PageServerLoad = async ({ cookies }) => {
  const editorSidebarOpen = cookies.get("editor.sidebar_open");

  return { editorSidebarOpen };
};
