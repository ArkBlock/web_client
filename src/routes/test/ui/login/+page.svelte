<script>
  // @ts-nocheck
  import { createEventDispatcher } from "svelte";
  import { Eye, EyeOff, Loader2 } from "@lucide/svelte";

  const dispatch = createEventDispatcher();

  // 폼 상태 관리
  let mode = "login";
  let loading = false;
  let showPassword = false;
  let message = "";

  // 폼 데이터
  let formData = {
    email: "",
    username: "",
    password: ""
  };

  // 에러 상태
  let errors = {
    email: "",
    username: "",
    password: ""
  };

  /**
   * API 호출 공통 함수
   */
  async function apiCall(endpoint, options = {}) {
    const url = `/api${endpoint}`;
    const defaultOptions = {
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...options.headers
      },
      ...options
    };

    try {
      const response = await fetch(url, defaultOptions);

      // 응답 상태 확인
      if (!response.ok) {
        let errorMessage = "서버 오류가 발생했습니다.";
        let errorType = null;
        let errorData = null;

        try {
          const errorResponse = await response.json();
          errorMessage = errorResponse.message || errorResponse.error || errorMessage;
          errorType = errorResponse.type;
          errorData = errorResponse.data;
        } catch (jsonError) {
          // JSON 파싱 실패 시 response.text()로 다시 시도
          try {
            const responseClone = response.clone();
            const textResponse = await responseClone.text();
            if (textResponse) {
              errorMessage = textResponse;
            }

            console.log("JSON 파싱 실패 시 response.text()로 다시 시도", jsonError);
          } catch (textError) {
            // 텍스트 파싱도 실패 시 상태 코드에 따른 기본 메시지
            switch (response.status) {
              case 400:
                errorMessage = "잘못된 요청입니다.";
                break;
              case 401:
                errorMessage = "이메일 또는 비밀번호가 올바르지 않습니다.";
                break;
              case 404:
                errorMessage = "존재하지 않는 사용자입니다.";
                break;
              case 409:
                errorMessage = "이미 존재하는 이메일입니다.";
                break;
              case 422:
                errorMessage = "입력 정보가 올바르지 않습니다.";
                break;
              case 500:
                errorMessage = "서버 내부 오류가 발생했습니다.";
                break;
              default:
                errorMessage = `오류가 발생했습니다. (상태 코드: ${response.status})`;
            }
            console.log(textError);
          }
        }

        // 서버 오류 정보를 포함한 에러 객체 생성
        const error = new Error(errorMessage);
        error.type = errorType;
        error.data = errorData;
        throw error;
      }

      // 성공 응답 처리
      const responseText = await response.text();
      console.log(`API Response for ${endpoint}: `, responseText);

      if (responseText) {
        try {
          return JSON.parse(responseText);
        } catch (parseError) {
          console.log(parseError);

          return responseText;
        }
      }

      return null;
    } catch (error) {
      console.error(`API call failed: ${endpoint}`, error);
      throw error;
    }
  }

  /* 폼 검증 개선 */
  function validateForm() {
    errors = { email: "", username: "", password: "" };
    let isValid = true;

    // 이메일 검증
    if (!formData.email.trim()) {
      errors.email = "이메일을 입력해주세요";
      isValid = false;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email.trim())) {
      errors.email = "올바른 이메일 주소를 입력해주세요";
      isValid = false;
    }

    // 사용자명 검증 (회원가입시만)
    if (mode === "register") {
      if (!formData.username.trim()) {
        errors.username = "사용자명을 입력해주세요";
        isValid = false;
      } else if (formData.username.trim().length < 2) {
        errors.username = "사용자명은 최소 2자 이상이어야 합니다";
        isValid = false;
      }
    }

    // 비밀번호 검증
    if (!formData.password) {
      errors.password = "비밀번호를 입력해주세요";
      isValid = false;
    } else if (mode === "register" && formData.password.length < 8) {
      errors.password = "비밀번호는 최소 8자 이상이어야 합니다";
      isValid = false;
    } else if (mode === "login" && formData.password.length < 4) {
      errors.password = "비밀번호가 너무 짧습니다";
      isValid = false;
    }

    return isValid;
  }

  /**
   * 필드 에러 클리어
   */
  function clearFieldError(field) {
    errors[field] = "";
  }

  /**
   * 로그인 처리 - 성공 시 메인 페이지로 이동
   */
  async function handleLogin() {
    if (!validateForm()) return;
    if (loading) return;

    loading = true;
    message = "";

    try {
      const response = await apiCall("/v1/sessions", {
        method: "POST",
        body: JSON.stringify({
          email: formData.email.trim(),
          password: formData.password
        })
      });

      // 로그인 성공 시 사용자 정보 설정
      let currentUser;
      if (response && response.user) {
        currentUser = response.user;
      } else {
        // 사용자 정보가 없는 경우 기본 정보 설정
        currentUser = {
          email: formData.email.trim(),
          username: formData.username || "사용자",
          id: "unknown"
        };
      }

      // 성공 메시지 표시
      message = "로그인 성공! 메인 페이지로 이동합니다.";

      // 로그인 성공 이벤트 발생 - 메인 페이지로 이동
      dispatch("loginSuccess", { user: currentUser });

      window.location.href = "/test/ui/choice";
    } catch (error) {
      console.error("로그인 오류:", error);
      message = error.message || "로그인 중 오류가 발생했습니다.";

      // 서버 오류 타입에 따른 처리
      if (error.type === "USER_EMAIL_NOT_FOUND") {
        errors.email = "등록되지 않은 이메일입니다.";
        message = "등록되지 않은 이메일입니다. 회원가입을 진행해주세요.";
      } else if (error.type === "USER_NOT_FOUND") {
        errors.email = "등록되지 않은 사용자입니다.";
        message = "등록되지 않은 사용자입니다. 회원가입을 진행해주세요.";
      } else if (error.type === "USER_PASSWORD_INCORRECT") {
        errors.password = "비밀번호가 올바르지 않습니다.";
        message = "비밀번호가 올바르지 않습니다. 다시 확인해주세요.";
      } else if (
        error.message.includes("401") || 
        error.message.includes("비밀번호") || 
        error.message.includes("올바르지 않습니다") ||
        error.message.includes("not found") ||
        error.message.includes("존재하지 않는")
      ) {
        // 기존 메시지 기반 처리 (서버에서 타입을 제공하지 않는 경우)
        if (error.message.includes("404") || error.message.includes("not found")) {
          errors.email = "등록되지 않은 이메일입니다.";
          message = "등록되지 않은 이메일입니다. 회원가입을 진행해주세요.";
        } else {
          errors.password = "비밀번호가 올바르지 않습니다.";
          message = "비밀번호가 올바르지 않습니다. 다시 확인해주세요.";
        }
      } else {
        // 기타 에러의 경우 일반적인 메시지
        message = "로그인에 실패했습니다. 이메일과 비밀번호를 확인해주세요.";
      }
    } finally {
      loading = false;
    }
  }

  /**
   * 회원가입 처리
   */
  async function handleRegister() {
    if (!validateForm()) return;
    if (loading) return;

    loading = true;
    message = "";

    try {
      const response = await apiCall("/v1/users", {
        method: "POST",
        body: JSON.stringify({
          email: formData.email.trim(),
          password: formData.password,
          username: formData.username.trim()
        })
      });

      console.log(`회원가입자 정보: ${response}`);

      message = "회원가입이 완료되었습니다! 로그인해주세요.";

      // 회원가입 성공 후 로그인 폼으로 전환
      setTimeout(() => {
        toggleMode();
        message = "";
        // 이메일은 유지, 나머지는 초기화
        formData = {
          email: formData.email,
          username: "",
          password: ""
        };
      }, 400);
    } catch (error) {
      console.error("회원가입 오류:", error);
      message = error.message || "회원가입 중 오류가 발생했습니다.";

      // 서버 오류 타입에 따른 처리
      if (error.type === "USER_EMAIL_USED") {
        errors.email = "이미 등록된 이메일입니다.";
        message = "이미 등록된 이메일입니다. 로그인을 시도해주세요.";
      } else if (error.type === "USER_USERNAME_USED") {
        errors.username = "이미 사용 중인 사용자명입니다.";
        message = "이미 사용 중인 사용자명입니다. 다른 사용자명을 선택해주세요.";
      } else if (
        error.message.includes("409") ||
        error.message.includes("존재하는") ||
        error.message.includes("already exists")
      ) {
        // 기존 메시지 기반 처리 (서버에서 타입을 제공하지 않는 경우)
        if (error.message.includes("email") || error.message.includes("이메일")) {
          errors.email = "이미 등록된 이메일입니다.";
          message = "이미 등록된 이메일입니다. 로그인을 시도해주세요.";
        } else {
          errors.username = "이미 사용 중인 사용자명입니다.";
          message = "이미 사용 중인 사용자명입니다. 다른 사용자명을 선택해주세요.";
        }
      } else if (error.message.includes("422") || error.message.includes("입력")) {
        // 입력 정보 검증 오류는 각 필드별로 처리할 수 있음
        message = "입력 정보를 확인해주세요.";
      } else {
        // 기타 에러의 경우 일반적인 메시지
        message = "회원가입에 실패했습니다. 입력 정보를 확인해주세요.";
      }
    } finally {
      loading = false;
    }
  }

  /**
   * 로그인 없이 메인 페이지 이동
   */
  function handleGuestAccess() {
    window.location.href = "/test/ui/choice";
  }

  /**
   * 폼 제출
   */
  function handleSubmit(e) {
    e.preventDefault();
    if (mode === "login") {
      handleLogin();
    } else {
      handleRegister();
    }
  }

  /**
   * 모드 전환
   */
  function toggleMode() {
    mode = mode === "login" ? "register" : "login";
    message = "";
    errors = { email: "", username: "", password: "" };
    // 이메일은 유지
    formData = {
      email: formData.email,
      username: "",
      password: ""
    };
  }
</script>

<!-- ///////////////////////////////////////////////////////////////////////////////////////////// -->

<div class="auth-container">
  <div class="auth-content">
    <!-- 로그인/회원가입 폼 -->
    <div class="auth-card">
      <div class="auth-header">
        <h2>{mode === "login" ? "로그인" : "회원가입"}</h2>
        <p>
          {mode === "login"
            ? "계정에 로그인하여 더 많은 서비스를 이용하세요"
            : "새 계정을 만들어 서비스를 시작하세요"}
        </p>
      </div>
      <div class="auth-form-container">
        <form on:submit={handleSubmit} class="auth-form">
          <!-- 이메일 필드 -->
          <div class="form-field">
            <label for="email">이메일</label>
            <input
              id="email"
              type="email"
              placeholder="이메일을 입력하세요"
              bind:value={formData.email}
              on:input={() => clearFieldError("email")}
              disabled={loading}
              class:error={errors.email}
            />
            {#if errors.email}
              <span class="error-message">{errors.email}</span>
            {/if}
          </div>

          <!-- 회원가입시 사용자명 필드 -->
          {#if mode === "register"}
            <div class="form-field">
              <label for="username">사용자명</label>
              <input
                id="username"
                type="text"
                placeholder="사용자명을 입력하세요"
                bind:value={formData.username}
                on:input={() => clearFieldError("username")}
                disabled={loading}
                class:error={errors.username}
              />
              {#if errors.username}
                <span class="error-message">{errors.username}</span>
              {/if}
            </div>
          {/if}

          <!-- 비밀번호 필드 -->
          <div class="form-field">
            <label for="password">비밀번호</label>
            <div class="password-input-wrapper">
              <input
                id="password"
                type={showPassword ? "text" : "password"}
                placeholder="비밀번호를 입력하세요"
                bind:value={formData.password}
                on:input={() => clearFieldError("password")}
                disabled={loading}
                class:error={errors.password}
              />
              <button
                type="button"
                class="password-toggle"
                on:click={() => (showPassword = !showPassword)}
                disabled={loading}
              >
                {#if showPassword}
                  <EyeOff size={16} />
                {:else}
                  <Eye size={16} />
                {/if}
              </button>
            </div>
            {#if errors.password}
              <span class="error-message">{errors.password}</span>
            {/if}
          </div>

          <!-- 메시지 표시 -->
          {#if message}
            <div
              class="form-message"
              class:success={message.includes("성공") || message.includes("완료")}
              class:error={message.includes("오류") ||
                message.includes("실패") ||
                message.includes("올바르지 않습니다") ||
                message.includes("등록되지 않은") ||
                message.includes("이미 등록된") ||
                message.includes("이미 사용 중인")}
            >
              {message}
            </div>
          {/if}

          <!-- 제출 버튼 -->
          <button type="submit" class="submit-button" disabled={loading}>
            {#if loading}
              <Loader2 class="animate-spin" size={16} />
              처리 중...
            {:else}
              {mode === "login" ? "로그인" : "회원가입"}
            {/if}
          </button>

          <!-- 로그인 없이 접속 -->
          <div class="guest-access">
            <button
              type="button"
              class="guest-button"
              on:click={handleGuestAccess}
              disabled={loading}
            >
              로그인 없이 체험하기
            </button>
          </div>

          <!-- 모드 전환 -->
          <div class="mode-toggle">
            <span class="toggle-text">
              {mode === "login" ? "계정이 없으신가요?" : "이미 계정이 있으신가요?"}
            </span>
            <button type="button" class="toggle-button" on:click={toggleMode} disabled={loading}>
              {mode === "login" ? "회원가입" : "로그인"}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</div>

<!-- ///////////////////////////////////////////////////////////////////////////////////////////// -->

<style>
  .auth-container {
    min-height: 100vh;
    width: 100%;
    background-color: #ffffff;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 1rem;
  }

  /*
  * 로그인 페이지에 나오는 좌측 사이드 바 제거
  */
  .auth-container {
    position: fixed !important;
    top: 0 !important;
    left: 0 !important;
    right: 0 !important;
    bottom: 0 !important;
    z-index: 99999 !important;
    background-color: #ffffff;
  }

  .auth-content {
    width: 100%;
    max-width: 400px;
  }

  .auth-card {
    border: 1px solid #e5e7eb;
    border-radius: 8px;
    box-shadow: 0 1px 3px 0 rgba(0, 0, 0, 0.1);
    background: white;
  }

  .auth-header {
    text-align: center;
    padding: 1.5rem 1.5rem 1rem;
    border-bottom: 1px solid #e5e7eb;
  }

  .auth-header h2 {
    margin: 0 0 0.5rem;
    font-size: 1.5rem;
    font-weight: 600;
    color: #111827;
  }

  .auth-header p {
    margin: 0;
    color: #6b7280;
    font-size: 0.875rem;
  }

  .auth-form-container {
    padding: 1.5rem;
  }

  .auth-form {
    display: flex;
    flex-direction: column;
    gap: 1rem;
  }

  .form-field {
    display: flex;
    flex-direction: column;
    gap: 0.5rem;
  }

  .form-field label {
    font-size: 0.875rem;
    font-weight: 500;
    color: #374151;
  }

  .form-field input {
    width: 100%;
    padding: 0.75rem;
    border: 1px solid #d1d5db;
    border-radius: 0.375rem;
    box-sizing: border-box;
    font-size: 0.875rem;
    transition: border-color 0.2s;
  }

  .form-field input:focus {
    outline: none;
    border-color: #2563eb;
    box-shadow: 0 0 0 3px rgba(37, 99, 235, 0.1);
  }

  .form-field input.error {
    border-color: #dc2626;
  }

  .form-field input:disabled {
    background-color: #f9fafb;
    color: #6b7280;
    cursor: not-allowed;
  }

  .password-input-wrapper {
    position: relative;
    display: flex;
    align-items: center;
  }

  .password-toggle {
    position: absolute;
    right: 0.75rem;
    background: none;
    border: none;
    cursor: pointer;
    color: #6b7280;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0.25rem;
    border-radius: 0.25rem;
    transition: color 0.2s;
  }

  .password-toggle:hover:not(:disabled) {
    color: #374151;
  }

  .password-toggle:disabled {
    cursor: not-allowed;
    opacity: 0.5;
  }

  .error-message {
    color: #dc2626;
    font-size: 0.75rem;
    margin-top: 0.25rem;
  }

  .form-message {
    padding: 0.75rem 1rem;
    border-radius: 0.375rem;
    font-size: 0.875rem;
    border: 1px solid #d1d5db;
    background-color: #f9fafb;
    color: #374151;
  }

  .form-message.success {
    border-color: #bbf7d0;
    background-color: #f0fdf4;
    color: #16a34a;
  }

  .form-message.error {
    border-color: #fecaca;
    background-color: #fef2f2;
    color: #dc2626;
  }

  .submit-button {
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    padding: 0.75rem;
    background-color: #2563eb;
    color: white;
    border: none;
    border-radius: 0.375rem;
    font-weight: 500;
    cursor: pointer;
    transition: background-color 0.2s;
  }

  .submit-button:hover:not(:disabled) {
    background-color: #1d4ed8;
  }

  .submit-button:disabled {
    background-color: #9ca3af;
    cursor: not-allowed;
  }

  /* 로그인 없이 접속 스타일 */
  .guest-access {
    display: flex;
    justify-content: center;
    margin: 0.5rem 0;
  }

  .guest-button {
    background: none;
    border: 2px solid #d1d5db;
    color: #6b7280;
    cursor: pointer;
    font-size: 0.875rem;
    font-weight: 500;
    padding: 0.5rem 1rem;
    border-radius: 0.375rem;
    transition: all 0.2s;
    text-decoration: none;
  }

  .guest-button:hover:not(:disabled) {
    color: #2563eb;
    border-color: #2563eb;
    background-color: #f8fafc;
  }

  .guest-button:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  .mode-toggle {
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 0.5rem;
    margin-top: 1rem;
  }

  .toggle-text {
    font-size: 0.875rem;
    color: #6b7280;
  }

  .toggle-button {
    background: none;
    border: none;
    color: #2563eb;
    cursor: pointer;
    font-size: 0.875rem;
    font-weight: 600;
    text-decoration: underline;
    padding: 0;
    transition: color 0.2s;
  }

  .toggle-button:hover:not(:disabled) {
    color: #1d4ed8;
  }

  .toggle-button:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  :global(.animate-spin) {
    animation: spin 1s linear infinite;
  }

  @keyframes spin {
    from {
      transform: rotate(0deg);
    }
    to {
      transform: rotate(360deg);
    }
  }
</style>
