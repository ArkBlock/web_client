<script lang="ts">
  import { goto } from "$app/navigation";
  import SEO from "$lib/components/layout/SEO.svelte";
  import { createEventDispatcher } from "svelte";
  import { Eye, EyeOff, Loader2 } from "@lucide/svelte";
  import {
    LoginUser,
    createUser,
    type LoginUserRequest,
    type CreateUserRequest
  } from "$lib/api/user";

  const dispatch = createEventDispatcher();

  // 상태 관리 (Svelte 5 runes)
  let mode = $state<"login" | "register">("login");
  let loading = $state(false);
  let showPassword = $state(false);
  let message = $state("");

  // 폼 데이터
  let formData = $state({
    email: "",
    username: "",
    password: ""
  });

  // 에러 상태
  let errors = $state({
    email: "",
    username: "",
    password: ""
  });

  // 파생 상태 (Svelte 5 runes)
  let isLoginMode = $derived(mode === "login");
  let isRegisterMode = $derived(mode === "register");
  let isSuccessMessage = $derived(message.includes("성공") || message.includes("완료"));
  let isErrorMessage = $derived(
    message.includes("오류") ||
      message.includes("실패") ||
      message.includes("올바르지 않습니다") ||
      message.includes("등록되지 않은") ||
      message.includes("이미 등록된") ||
      message.includes("이미 사용 중인")
  );

  // 폼 검증
  function validateForm(): boolean {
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
    if (isRegisterMode) {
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
    } else if (isRegisterMode && formData.password.length < 8) {
      errors.password = "비밀번호는 최소 8자 이상이어야 합니다";
      isValid = false;
    } else if (isLoginMode && formData.password.length < 4) {
      errors.password = "비밀번호가 너무 짧습니다";
      isValid = false;
    }

    return isValid;
  }

  // 필드 에러 클리어
  function clearFieldError(field: keyof typeof errors) {
    errors[field] = "";
  }

  // 로그인 처리
  async function handleLogin() {
    if (!validateForm() || loading) return;

    loading = true;
    message = "";

    const response = await LoginUser({
      email: formData.email.trim(),
      password: formData.password
    } as LoginUserRequest);

    if (response && "success" in response && response.success) {
      message = response.message;
      dispatch("loginSuccess", { success: true });
      goto("/editor", { invalidateAll: true });
    } else if (response && "type" in response) {
      // 서버 오류 타입에 따른 처리
      if (response.type === "USER_EMAIL_NOT_FOUND") {
        errors.email = "등록되지 않은 이메일입니다.";
        message = "등록되지 않은 이메일입니다. 회원가입을 진행해주세요.";
      } else if (response.type === "USER_NOT_FOUND") {
        errors.email = "등록되지 않은 사용자입니다.";
        message = "등록되지 않은 사용자입니다. 회원가입을 진행해주세요.";
      } else if (response.type === "USER_PASSWORD_INCORRECT") {
        errors.password = "비밀번호가 올바르지 않습니다.";
        message = "비밀번호가 올바르지 않습니다. 다시 확인해주세요.";
      } else {
        message = response.message || "로그인에 실패했습니다. 이메일과 비밀번호를 확인해주세요.";
      }
    } else {
      message = "로그인에 실패했습니다. 이메일과 비밀번호를 확인해주세요.";
    }
    loading = false;
  }

  // 회원가입 처리
  async function handleRegister() {
    if (!validateForm() || loading) return;

    loading = true;
    message = "";

    const response = await createUser({
      email: formData.email.trim(),
      password: formData.password,
      username: formData.username.trim()
    } as CreateUserRequest);

    if ("email" in response && "username" in response && "created_at" in response) {
      message = "회원가입이 완료되었습니다! 로그인해주세요.";
      setTimeout(() => {
        toggleMode();
        message = "";
        formData = {
          email: formData.email,
          username: "",
          password: ""
        };
      }, 400);
    } else if ("type" in response) {
      if (response.type === "USER_EMAIL_USED") {
        errors.email = "이미 등록된 이메일입니다.";
        message = "다른 이메일로 변경하시거나 로그인을 시도해주세요.";
      } else if (response.type === "USER_USERNAME_USED") {
        errors.username = "이미 사용 중인 사용자명입니다.";
        message = "이미 사용 중인 사용자명입니다. 다른 사용자명을 선택해주세요.";
      } else {
        message = response.message || "회원가입에 실패했습니다. 입력 정보를 확인해주세요.";
      }
    } else {
      message = "회원가입에 실패했습니다. 입력 정보를 확인해주세요.";
    }
    loading = false;
  }

  // 폼 제출
  function handleSubmit(e: SubmitEvent) {
    e.preventDefault();
    if (isLoginMode) {
      handleLogin();
    } else {
      handleRegister();
    }
  }

  // 모드 전환
  function toggleMode() {
    mode = isLoginMode ? "register" : "login";
    message = "";
    errors = { email: "", username: "", password: "" };
    formData = {
      email: formData.email,
      username: "",
      password: ""
    };
  }
</script>

<SEO
  title={isLoginMode ? "로그인" : "회원가입"}
  description="로그인하여 더 많은 기능을 이용해 보세요."
/>

<div class="auth-container">
  <div class="auth-content">
    <div class="auth-card">
      <div class="auth-header">
        <h2>{isLoginMode ? "로그인" : "회원가입"}</h2>
        <p>
          {isLoginMode
            ? "계정에 로그인하여 더 많은 서비스를 이용하세요"
            : "새 계정을 만들어 서비스를 시작하세요"}
        </p>
      </div>

      <div class="auth-form-container">
        <form onsubmit={handleSubmit} class="auth-form">
          <!-- 이메일 필드 -->
          <div class="form-field">
            <label for="email">이메일</label>
            <input
              id="email"
              type="email"
              placeholder="이메일을 입력하세요"
              bind:value={formData.email}
              oninput={() => clearFieldError("email")}
              disabled={loading}
              class:error={errors.email}
            />
            {#if errors.email}
              <span class="error-message">{errors.email}</span>
            {/if}
          </div>

          <!-- 회원가입시 사용자명 필드 -->
          {#if isRegisterMode}
            <div class="form-field">
              <label for="username">사용자명</label>
              <input
                id="username"
                type="text"
                placeholder="사용자명을 입력하세요"
                bind:value={formData.username}
                oninput={() => clearFieldError("username")}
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
                oninput={() => clearFieldError("password")}
                disabled={loading}
                class:error={errors.password}
              />
              <button
                type="button"
                class="password-toggle"
                onclick={() => (showPassword = !showPassword)}
                disabled={loading}
              >
                {#if showPassword}
                  <Eye size={16} />
                {:else}
                  <EyeOff size={16} />
                {/if}
              </button>
            </div>
            {#if errors.password}
              <span class="error-message">{errors.password}</span>
            {/if}
          </div>

          <!-- 메시지 표시 -->
          {#if message}
            <div class="form-message" class:success={isSuccessMessage} class:error={isErrorMessage}>
              {message}
            </div>
          {/if}

          <!-- 제출 버튼 -->
          <button type="submit" class="submit-button" disabled={loading}>
            {#if loading}
              <Loader2 class="animate-spin" size={16} />
              처리 중...
            {:else}
              {isLoginMode ? "로그인" : "회원가입"}
            {/if}
          </button>

          <!-- 로그인 없이 접속 -->
          <div class="guest-access">
            <a
              href="/editor"
              class="guest-button"
              aria-disabled={loading}
              tabindex={loading ? -1 : 0}
              style={loading ? "pointer-events: none; opacity: 0.5;" : ""}
            >
              로그인 없이 체험하기
            </a>
          </div>

          <!-- 모드 전환 -->
          <div class="mode-toggle">
            <span class="toggle-text">
              {isLoginMode ? "계정이 없으신가요?" : "이미 계정이 있으신가요?"}
            </span>
            <button type="button" class="toggle-button" onclick={toggleMode} disabled={loading}>
              {isLoginMode ? "회원가입" : "로그인"}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</div>

<style>
  .auth-container {
    position: fixed !important;
    top: 0 !important;
    left: 0 !important;
    right: 0 !important;
    bottom: 0 !important;
    z-index: 99999 !important;
    min-height: 100vh;
    width: 100%;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 1rem;
  }

  .auth-content {
    width: 100%;
    max-width: 400px;
  }

  .auth-card {
    border-radius: 8px;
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
  }

  .auth-header p {
    margin: 0;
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

  .guest-access {
    display: flex;
    justify-content: center;
    margin: 0.5rem 0;
  }

  .guest-button {
    background: none;
    border: 2px solid #d1d5db;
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
