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

export interface LoginUserRequest {
  email: string;
  password: string;
}

export interface LoginUserResponse {
  success: boolean;
  message: string;
}
// 로그인 에러
export interface LoginErrorResponse {
  type: string;
  message: string;
}
// 회원가입 에러
export interface SignupErrorResponse {
  type: string;
  message: string;
}

export interface LogoutUserResponse {
  success: boolean;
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

export const createUser = async (
  req: CreateUserRequest
): Promise<UserResponse | SignupErrorResponse> => {
  try {
    const res = await fetch(`${PUBLIC_APP_API_BASE}/v1/users`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(req)
    });

    if (!res.ok) {
      let errorData;
      try {
        errorData = await res.json();
      } catch {
        errorData = {};
      }
      return {
        type: errorData.type,
        message: errorData.message || `회원가입 실패: ${res.status}`
      };
    }

    // 성공적인 응답 처리 - JSON 파싱 오류 방지
    let data: UserResponse;
    try {
      const responseText = await res.text();
      if (!responseText.trim()) {
        // 빈 응답인 경우 기본 사용자 정보 반환
        return {
          id: "temp-id",
          email: req.email,
          username: req.username,
          created_at: new Date().toISOString()
        };
      }
      data = JSON.parse(responseText);
    } catch (parseError) {
      console.error("JSON 파싱 오류:", parseError);
      // 파싱 실패시 기본 사용자 정보 반환
      return {
        id: "temp-id",
        email: req.email,
        username: req.username,
        created_at: new Date().toISOString()
      };
    }

    return data;
  } catch (fetchError) {
    console.error("회원가입 요청 실패:", fetchError);
    return {
      type: "NETWORK_ERROR",
      message: "네트워크 오류가 발생했습니다. 다시 시도해주세요."
    };
  }
};

export const getUserById = async (id: string): Promise<PublicUserResponse | null> => {
  try {
    const res = await fetch(`/api/v1/users/${id}`);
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

/**
 * 로그인 처리 함수
 */
export const LoginUser = async (
  req: LoginUserRequest
): Promise<LoginUserResponse | LoginErrorResponse | null> => {
  const res = await fetch("api/v1/sessions", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    credentials: "include",
    body: JSON.stringify({
      email: req.email.trim(),
      password: req.password
    })
  });

  if (!res.ok) {
    let errorData;
    try {
      errorData = await res.json();
    } catch {
      errorData = {};
    }
    return {
      type: errorData.type,
      message: errorData.message || `로그인 실패: ${res.status}`
    };
  }

  // 세션이 성공적으로 생성됨
  return {
    success: true,
    message: "로그인 성공! 메인 페이지로 이동합니다."
  };
};

/**
 * 로그아웃 처리 함수
 */
export const LogoutUser = async (): Promise<LogoutUserResponse> => {
  try {
    const res = await fetch("api/v1/sessions/logout", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "include"
    });

    if (!res.ok) {
      throw new Error(`로그아웃 실패: ${res.status}`);
    }

    // 세션 삭제 성공
    return {
      success: true
    };
  } catch (err) {
    console.error("로그아웃 실패: ", err);
    throw err;
  }
};
