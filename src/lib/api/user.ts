import { PUBLIC_APP_API_BASE } from "$env/static/public";

export interface AuthUser {
  id: string;
  email: string;
  username: string;
  created_at: string;
}

export interface CreateUserRequest {
  email: string;
  password: string;
  username: string;
}

export interface PublicUserResponse {
  id: string;
  username: string;
  created_at: string;
}

export interface UserResponse extends PublicUserResponse {
  email: string;
}

// export interface LoginUserRequest {
//   email: string;
//   password: string;
// }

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

export const createUser = async (req: CreateUserRequest): Promise<UserResponse | null> => {
  try {
    const res = await fetch(`${PUBLIC_APP_API_BASE}/v1/users`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(req)
    });
    if (res.status === 400) {
      // 이미 사용된 이메일/사용자명
      return null;
    }
    if (!res.ok) {
      throw new Error(`회원가입 실패: ${res.status}`);
    }
    const data: UserResponse = await res.json();
    return data;
  } catch (err) {
    console.error("Cannot create user.", err);
    return null;
  }
};

export const getUserById = async (id: string): Promise<PublicUserResponse | null> => {
  try {
    const res = await fetch(`${PUBLIC_APP_API_BASE}/v1/users/${id}`);
    if (res.status === 404) {
      return null;
    }
    if (!res.ok) {
      throw new Error(`사용자 조회 실패: ${res.status}`);
    }
    const data: PublicUserResponse = await res.json();
    return data;
  } catch (err) {
    console.error("Cannot get user by id.", err);
    return null;
  }
};
