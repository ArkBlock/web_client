<script>
  // @ts-nocheck
  import { createEventDispatcher } from "svelte";
  import { Eye, EyeOff, Loader2 } from "@lucide/svelte";

  const dispatch = createEventDispatcher();

  // CORS 에러 방지를 위한 API URL 설정
  const API_BASE_URL = "https://api-dev.bit41.net";

  // 폼 상태 관리
  let mode = "login";
  let loading = false;
  let showPassword = false;
  let currentUser = null;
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
    const url = `${API_BASE_URL}${endpoint}`;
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

      const responseText = await response.text();
      console.log(`API Response for ${endpoint}: `, responseText);

      // JSON 파싱 시도
      // let data;
      // try {
      //   data = await response.json();
      // } catch (parseError) {
      //   throw new Error(`서버 응답을 읽을 수 없습니다.: ${parseError}`);
      // }

      // if (!response.ok) {
      //   throw new Error(data.message || `HTTP error! status: ${response.status}`);
      // }
      // return data;
    } catch (error) {
      console.error(`API call failed: ${endpoint}`, error);

      // CORS 에러 구체적으로 처리
      // if (error.message.includes("CORS") || error.message.includes("fetch")) {
      //   throw new Error("서버 연결에 실패했습니다. CORS 정책으로 인해 접근이 차단되었습니다.");
      // }

      // throw error;
    }
  }

  /**
   * 폼 검증
   */
  function validateForm() {
    errors = { email: "", username: "", password: "" };
    let isValid = true;

    // 이메일 검증
    if (!formData.email) {
      errors.email = "이메일을 입력해주세요";
      isValid = false;
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      errors.email = "올바른 이메일 주소를 입력해주세요";
      isValid = false;
    }

    // 사용자명 검증 (회원가입시만)
    if (mode === "register" && !formData.username) {
      errors.username = "사용자명을 입력해주세요";
      isValid = false;
    }

    // 비밀번호 검증
    if (!formData.password) {
      errors.password = "비밀번호를 입력해주세요";
      isValid = false;
    } else if (mode === "register" && formData.password.length < 4) {
      errors.password = "비밀번호는 최소 4자 이상이어야 합니다";
      isValid = false;
    }

    return isValid;
  }

  /**
   * 로그인 처리
   */
  async function handleLogin() {
    if (!validateForm()) return;
    if (loading) return;

    loading = true;
    message = "";

    try {
      // API 엔드포인트 수정
      await apiCall("/v1/sessions", {
        method: "POST",
        body: JSON.stringify({
          email: formData.email,
          password: formData.password
        })
      });

      // 로그인 후 사용자 정보 조회
      currentUser = await apiCall("/v1/users/me", { method: "GET" });

      dispatch("loginSuccess", { user: currentUser });
      message = "로그인 성공!";
    } catch (error) {
      message = error.message || "로그인 중 오류가 발생했습니다.";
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
      await apiCall("/v1/users", {
        method: "POST",
        body: JSON.stringify({
          email: formData.email,
          password: formData.password,
          username: formData.username
        })
      });

      message = "회원가입이 완료되었습니다! 로그인해주세요.";

      // 회원가입 성공 후 로그인 폼으로 전환
      setTimeout(() => {
        toggleMode();
        message = "";
      }, 2000);
    } catch (error) {
      message = error.message || "회원가입 중 오류가 발생했습니다.";
    } finally {
      loading = false;
    }
  }

  /**
   * 로그아웃 처리
   */
  async function handleLogout() {
    if (loading) return;
    loading = true;

    try {
      await apiCall("/v1/sessions/logout", { method: "POST" });
      currentUser = null;
      dispatch("logoutSuccess");
      message = "로그아웃되었습니다.";
    } catch (error) {
      message = error.message || "로그아웃 중 오류가 발생했습니다.";
    } finally {
      loading = false;
    }
  }

  /**
   * 로그인 없이 메인 페이지 이동
   */
  function handleGuestAccess() {
    dispatch("guestAccess");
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
  }

  /**
   * 현재 사용자 확인
   */
  // async function checkCurrentUser() {
  //   try {
  //     currentUser = await apiCall("/v1/users/me", { method: "GET" });
  //   } catch (error) {
  //     console.log("사용자 정보 확인 실패:", error.message);
  //     currentUser = null;
  //   }
  // }

  // //컴포넌트 마운트 시 사용자 확인 - CORS 에러 방지 위해 주석 처리
  // checkCurrentUser();
</script>

<div class="auth-container">
  <div class="auth-content">
    {#if currentUser}
      <!-- 로그인된 사용자 프로필 -->
      <div class="profile-card">
        <div class="profile-header">
          <h2>사용자 프로필</h2>
          <p>로그인된 계정 정보</p>
        </div>
        <div class="profile-content">
          <div class="profile-info">
            <div class="profile-avatar">
              <div class="avatar-circle">
                {(currentUser.user_name || currentUser.username || "U").charAt(0).toUpperCase()}
              </div>
            </div>
            <div class="profile-details">
              <h3 class="profile-name">{currentUser.user_name || currentUser.username}</h3>
              <p class="profile-email">{currentUser.email}</p>
              <p class="profile-id">ID: {currentUser.id}</p>
              <p class="profile-date">
                가입일: {new Date(currentUser.created_at).toLocaleDateString("ko-KR")}
              </p>
            </div>
          </div>
          <button class="logout-button" on:click={handleLogout} disabled={loading}>
            {loading ? "로그아웃 중..." : "로그아웃"}
          </button>
        </div>
      </div>
    {:else}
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
                로그인 없이 체험하세요!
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
    {/if}
  </div>
</div>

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

  .auth-card,
  .profile-card {
    border: 1px solid #e5e7eb;
    border-radius: 8px;
    box-shadow: 0 1px 3px 0 rgba(0, 0, 0, 0.1);
    background: white;
  }

  .auth-header,
  .profile-header {
    text-align: center;
    padding: 1.5rem 1.5rem 1rem;
    border-bottom: 1px solid #e5e7eb;
  }

  .auth-header h2,
  .profile-header h2 {
    margin: 0 0 0.5rem;
    font-size: 1.5rem;
    font-weight: 600;
    color: #111827;
  }

  .auth-header p,
  .profile-header p {
    margin: 0;
    color: #6b7280;
    font-size: 0.875rem;
  }

  .auth-form-container,
  .profile-content {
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
    border: 1px solid #fecaca;
    background-color: #fef2f2;
    color: #dc2626;
  }

  .form-message.success {
    border-color: #bbf7d0;
    background-color: #f0fdf4;
    color: #16a34a;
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
    font-weight: bold;
  }

  .guest-button {
    background: none;
    border: 2px solid #d5d7db;
    color: #6b7280;
    cursor: pointer;
    font-size: 0.875rem;
    font-weight: 600;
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

  /* 프로필 관련 스타일 */
  .profile-info {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 1rem;
    text-align: center;
    margin-bottom: 1.5rem;
  }

  .profile-avatar {
    display: flex;
    justify-content: center;
  }

  .avatar-circle {
    width: 4rem;
    height: 4rem;
    border-radius: 50%;
    background-color: #e5e7eb;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 1.5rem;
    font-weight: 600;
    color: #6b7280;
  }

  .profile-details {
    display: flex;
    flex-direction: column;
    gap: 0.25rem;
  }

  .profile-name {
    font-size: 1.25rem;
    font-weight: 600;
    color: #111827;
    margin: 0;
  }

  .profile-email {
    font-size: 0.875rem;
    color: #2563eb;
    font-weight: 500;
    margin: 0;
  }

  .profile-id,
  .profile-date {
    font-size: 0.75rem;
    color: #6b7280;
    margin: 0;
  }

  .logout-button {
    width: 100%;
    padding: 0.75rem;
    background-color: #dc2626;
    color: white;
    border: none;
    border-radius: 0.375rem;
    font-weight: 500;
    cursor: pointer;
    transition: background-color 0.2s;
  }

  .logout-button:hover:not(:disabled) {
    background-color: #b91c1c;
  }

  .logout-button:disabled {
    background-color: #9ca3af;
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
