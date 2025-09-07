import { PUBLIC_APP_API_BASE } from "$env/static/public";
import { getUserMe } from "$lib/api/user.js";
import type { Handle, HandleFetch } from "@sveltejs/kit";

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

export const handleFetch: HandleFetch = async ({ event, request, fetch }) => {
  request.headers.set("cookie", event.request.headers.get("cookie") ?? "");

  const url = new URL(request.url);
  if (url.pathname.startsWith("/api/")) {
    return fetch(`${PUBLIC_APP_API_BASE}${url.pathname.substring(4)}${url.search}`, request);
  }

  return fetch(request);
};
