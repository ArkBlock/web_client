import { PUBLIC_APP_API_BASE } from "$env/static/public";

export interface AuthUser {
  id: string;
  email: string;
  username: string;
  created_at: string;
}

export const getUserMe = async (cookie: string): Promise<AuthUser | null | undefined> => {
  try {
    const res = await fetch(`${PUBLIC_APP_API_BASE}/v1/users/me`, {
      headers: {
        Cookie: cookie
      }
    });

    if (!res.ok) {
      if (res.status === 401) {
        return null;
      }

      return undefined;
    }

    const data: AuthUser = await res.json();

    return data;
  } catch (err) {
    console.error("Cannot get the current user.", err);
    return undefined;
  }
};
