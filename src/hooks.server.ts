import { getUserMe } from "$lib/scripts/test/ui/auth.svelte";
import type { Handle } from "@sveltejs/kit";

export const handle: Handle = async ({ event, resolve }) => {
  const cookie = event.request.headers.get("Cookie") ?? "";

  let authUser = await getUserMe(cookie);

  // TODO: 예외 처리
  if (authUser === undefined) {
    authUser = null;
  }

  event.locals.authUser = authUser;

  return await resolve(event);
};
