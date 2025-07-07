<script>
  // @ts-nocheck
  import { createEventDispatcher, onMount } from "svelte";
  import { User, Mail, Lock, Eye, EyeOff, Brain, Cpu } from "lucide-svelte";

  const dispatch = createEventDispatcher();
  const API_BASE_URL = "https://api-dev.bit41.net";

  // 폼 상태 관리
  let isLogin = true; // true: 로그인, false: 회원가입
  let loading = false;
  let errorMessage = "";
  let successMessage = "";
  let showPassword = false;

  // 폼 데이터
  let formData = {
    email: "",
    password: "",
    username: ""
  };

  /**
   * API 호출 공통 함수
   */
  async function apiCall(endpoint, options = {}) {
    const url = `${API_BASE_URL}${endpoint}`;
    const defaultOptions = {
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...options.headers
      },
      ...options
    };

    try {
      const response = await fetch(url, defaultOptions);
      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || `HTTP error! status: ${response.status}`);
      }

      return data;
    } catch (error) {
      console.error(`API call failed: ${endpoint}`, error);
      throw error;
    }
  }

  /**
   * 회원가입 API 호출
   */
  async function registerUser(userData) {
    return await apiCall('/v1/users', {
      method: 'POST',
      body: JSON.stringify({
        email: userData.email,
        password: userData.password,
        username: userData.username
      })
    });
  }

  /**
   * 로그인 API 호출
   */
  async function loginUser(credentials) {
    return await apiCall('/v1/sessions/login', {
      method: 'POST',
      body: JSON.stringify({
        email: credentials.email,
        password: credentials.password
      })
    });
  }

  /**
   * 현재 사용자 정보 조회
   */
  async function getCurrentUser() {
    return await apiCall('/v1/users/me', {
      method: 'GET'
    });
  }

  /**
   * 폼 제출 처리
   */
  async function handleSubmit() {
    if (loading) return;

    // 유효성 검사
    if (!formData.email || !formData.password) {
      errorMessage = "이메일과 비밀번호를 입력해주세요.";
      return;
    }

    if (!isLogin && !formData.username) {
      errorMessage = "사용자명을 입력해주세요.";
      return;
    }

    // 이메일 형식 검사
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(formData.email)) {
      errorMessage = "올바른 이메일 형식을 입력해주세요.";
      return;
    }

    loading = true;
    errorMessage = "";
    successMessage = "";

    try {
      if (isLogin) {
        // 로그인
        const response = await loginUser({
          email: formData.email,
          password: formData.password
        });
        
        successMessage = "로그인 성공!";
        
        // 로그인 후 사용자 정보 조회
        setTimeout(async () => {
          try {
            const currentUser = await getCurrentUser();
            dispatch("loginSuccess", { user: currentUser });
          } catch (error) {
            console.error("사용자 정보 조회 실패:", error);
            dispatch("loginSuccess", { user: { email: formData.email } });
          }
        }, 1000);

      } else {
        // 회원가입
        const response = await registerUser({
          email: formData.email,
          password: formData.password,
          username: formData.username
        });
        
        successMessage = "회원가입이 완료되었습니다! 로그인해주세요.";
        
        // 회원가입 성공 후 로그인 폼으로 전환
        setTimeout(() => {
          isLogin = true;
          formData.password = "";
          successMessage = "";
        }, 2000);
      }
    } catch (error) {
      errorMessage = error.message || "요청 처리 중 오류가 발생했습니다.";
    } finally {
      loading = false;
    }
  }

  /**
   * 로그인/회원가입 모드 전환
   */
  function toggleMode() {
    isLogin = !isLogin;
    errorMessage = "";
    successMessage = "";
    formData = { email: "", password: "", username: "" };
  }

  /**
   * Enter 키 처리
   */
  function handleKeydown(event) {
    if (event.key === "Enter") {
      handleSubmit();
    }
  }

  // 데모 계정 로그인 (개발용)
  function loginDemo() {
    formData.email = "demo@example.com";
    formData.password = "demo123";
    handleSubmit();
  }

  // 키보드 이벤트 리스너 등록
  onMount(() => {
    window.addEventListener("keydown", handleKeydown);
    return () => {
      window.removeEventListener("keydown", handleKeydown);
    };
  });
</script>

<div class="member-page">
  <!-- 배경 애니메이션 -->
  <div class="background-animation">
    <div class="floating-shape shape-1"></div>
    <div class="floating-shape shape-2"></div>
    <div class="floating-shape shape-3"></div>
    <div class="floating-shape shape-4"></div>
  </div>

  <!-- 메인 컨테이너 -->
  <div class="member-container">
    <!-- 왼쪽 브랜딩 섹션 -->
    <div class="branding-section">
      <div class="logo-container">
        <div class="logo-icon">
          <Brain size={48} />
          <Cpu size={32} class="cpu-icon" />
        </div>
        <h1>AI Model Builder</h1>
        <p class="tagline">시각적으로 AI 모델을 구성하고 학습하세요</p>
      </div>
      
      <div class="features-list">
        <div class="feature-item">
          <div class="feature-icon">🎯</div>
          <div class="feature-text">
            <h3>드래그 앤 드롭</h3>
            <p>코딩 없이 블록으로 모델 구성</p>
          </div>
        </div>
        <div class="feature-item">
          <div class="feature-icon">📊</div>
          <div class="feature-text">
            <h3>실시간 학습</h3>
            <p>학습 과정을 실시간으로 모니터링</p>
          </div>
        </div>
        <div class="feature-item">
          <div class="feature-icon">🚀</div>
          <div class="feature-text">
            <h3>코드 생성</h3>
            <p>완성된 모델을 Python 코드로 변환</p>
          </div>
        </div>
      </div>
    </div>

    <!-- 오른쪽 폼 섹션 -->
    <div class="form-section">
      <div class="form-container">
        <div class="form-header">
          <h2>{isLogin ? "로그인" : "회원가입"}</h2>
          <p>{isLogin ? "계정에 로그인하여 AI 모델 빌더를 시작하세요" : "새 계정을 만들어 AI 모델 빌더를 시작하세요"}</p>
        </div>

        <form class="sessions-form" on:submit|preventDefault={handleSubmit}>
          <!-- 이메일 입력 -->
          <div class="form-group">
            <label for="email">
              <Mail size={20} />
              이메일
            </label>
            <input
              type="email"
              id="email"
              bind:value={formData.email}
              placeholder="example@email.com"
              disabled={loading}
              required
            />
          </div>

          <!-- 회원가입 시 사용자명 입력 -->
          {#if !isLogin}
            <div class="form-group">
              <label for="username">
                <User size={20} />
                사용자명
              </label>
              <input
                type="text"
                id="username"
                bind:value={formData.username}
                placeholder="사용자명을 입력하세요"
                disabled={loading}
                required
              />
            </div>
          {/if}

          <!-- 비밀번호 입력 -->
          <div class="form-group">
            <label for="password">
              <Lock size={20} />
              비밀번호
            </label>
            <div class="password-input">
              <input
                type={showPassword ? "text" : "password"}
                id="password"
                bind:value={formData.password}
                placeholder="비밀번호를 입력하세요"
                disabled={loading}
                required
              />
              <button
                type="button"
                class="password-toggle"
                on:click={() => showPassword = !showPassword}
                disabled={loading}
              >
                {#if showPassword}
                  <EyeOff size={20} />
                {:else}
                  <Eye size={20} />
                {/if}
              </button>
            </div>
          </div>

          <!-- 에러 메시지 -->
          {#if errorMessage}
            <div class="error-message">
              {errorMessage}
            </div>
          {/if}

          <!-- 성공 메시지 -->
          {#if successMessage}
            <div class="success-message">
              {successMessage}
            </div>
          {/if}

          <!-- 제출 버튼 -->
          <button
            type="submit"
            class="submit-button"
            disabled={loading}
          >
            {#if loading}
              <div class="loading-spinner"></div>
              처리 중...
            {:else}
              {isLogin ? "로그인" : "회원가입"}
            {/if}
          </button>

          <!-- 데모 계정 버튼 (로그인 모드에서만) -->
          {#if isLogin}
            <button
              type="button"
              class="demo-button"
              on:click={loginDemo}
              disabled={loading}
            >
              🎯 데모 계정으로 체험하기
            </button>
          {/if}

          <!-- 모드 전환 -->
          <div class="mode-toggle">
            <span>
              {isLogin ? "계정이 없으신가요?" : "이미 계정이 있으신가요?"}
            </span>
            <button
              type="button"
              class="toggle-button"
              on:click={toggleMode}
              disabled={loading}
            >
              {isLogin ? "회원가입" : "로그인"}
            </button>
          </div>
        </form>
      </div>
    </div>
  </div>
</div>

<style>
  .member-page {
    position: fixed;
    top: 0;
    left: 0;
    width: 100vw;
    height: 100vh;
    display: flex;
    align-items: center;
    justify-content: center;
    background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
    overflow: hidden;
    z-index: 9999;
  }

  /* 배경 애니메이션 */
  .background-animation {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    overflow: hidden;
    z-index: 1;
  }

  .floating-shape {
    position: absolute;
    background: rgba(255, 255, 255, 0.1);
    border-radius: 50%;
    animation: float 20s infinite linear;
  }

  .shape-1 {
    width: 80px;
    height: 80px;
    top: 20%;
    left: 10%;
    animation-delay: 0s;
  }

  .shape-2 {
    width: 120px;
    height: 120px;
    top: 60%;
    left: 80%;
    animation-delay: 5s;
  }

  .shape-3 {
    width: 60px;
    height: 60px;
    top: 80%;
    left: 20%;
    animation-delay: 10s;
  }

  .shape-4 {
    width: 100px;
    height: 100px;
    top: 10%;
    left: 70%;
    animation-delay: 15s;
  }

  @keyframes float {
    0% {
      transform: translateY(0px) rotate(0deg);
      opacity: 0.7;
    }
    50% {
      transform: translateY(-20px) rotate(180deg);
      opacity: 0.3;
    }
    100% {
      transform: translateY(0px) rotate(360deg);
      opacity: 0.7;
    }
  }

  /* 메인 컨테이너 */
  .member-container {
    width: 90%;
    max-width: 1200px;
    background: rgba(255, 255, 255, 0.95);
    backdrop-filter: blur(10px);
    border-radius: 20px;
    box-shadow: 0 20px 60px rgba(0, 0, 0, 0.2);
    display: grid;
    grid-template-columns: 1fr 1fr;
    min-height: 600px;
    position: relative;
    z-index: 2;
    overflow: hidden;
  }

  /* 왼쪽 브랜딩 섹션 */
  .branding-section {
    background: linear-gradient(135deg, #3498db, #2c3e50);
    color: white;
    padding: 60px 40px;
    display: flex;
    flex-direction: column;
    justify-content: center;
    position: relative;
  }

  .logo-container {
    text-align: center;
    margin-bottom: 60px;
  }

  .logo-icon {
    position: relative;
    display: inline-block;
    margin-bottom: 20px;
  }

  :global(.cpu-icon) {
    position: absolute;
    top: -8px;
    right: -8px;
    background: #e74c3c;
    border-radius: 50%;
    padding: 4px;
  }

  .branding-section h1 {
    font-size: 2.5rem;
    font-weight: 700;
    margin: 0 0 10px 0;
    background: linear-gradient(45deg, #fff, #ecf0f1);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
  }

  .tagline {
    font-size: 1.1rem;
    opacity: 0.9;
    margin: 0;
  }

  .features-list {
    display: flex;
    flex-direction: column;
    gap: 30px;
  }

  .feature-item {
    display: flex;
    align-items: center;
    gap: 20px;
  }

  .feature-icon {
    width: 50px;
    height: 50px;
    background: rgba(255, 255, 255, 0.2);
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 1.5rem;
    flex-shrink: 0;
  }

  .feature-text h3 {
    margin: 0 0 5px 0;
    font-size: 1.2rem;
    font-weight: 600;
  }

  .feature-text p {
    margin: 0;
    opacity: 0.8;
    font-size: 0.95rem;
  }

  /* 오른쪽 폼 섹션 */
  .form-section {
    padding: 60px 40px;
    display: flex;
    align-items: center;
    justify-content: center;
  }

  .form-container {
    width: 100%;
    max-width: 400px;
  }

  .form-header {
    text-align: center;
    margin-bottom: 40px;
  }

  .form-header h2 {
    font-size: 2rem;
    font-weight: 700;
    color: #2c3e50;
    margin: 0 0 10px 0;
  }

  .form-header p {
    color: #7f8c8d;
    margin: 0;
    line-height: 1.5;
  }

  /* 폼 스타일 */
  .sessions-form {
    display: flex;
    flex-direction: column;
    gap: 24px;
  }

  .form-group {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  .form-group label {
    display: flex;
    align-items: center;
    gap: 8px;
    font-weight: 600;
    color: #2c3e50;
    font-size: 0.95rem;
  }

  .form-group input {
    padding: 14px 16px;
    border: 2px solid #e2e8f0;
    border-radius: 10px;
    font-size: 1rem;
    transition: all 0.3s ease;
    background: #f8f9fa;
  }

  .form-group input:focus {
    outline: none;
    border-color: #3498db;
    background: white;
    box-shadow: 0 0 0 3px rgba(52, 152, 219, 0.1);
  }

  .form-group input:disabled {
    background-color: #e9ecef;
    cursor: not-allowed;
  }

  .password-input {
    position: relative;
    display: flex;
    align-items: center;
  }

  .password-input input {
    flex: 1;
    padding-right: 50px;
  }

  .password-toggle {
    position: absolute;
    right: 14px;
    background: none;
    border: none;
    cursor: pointer;
    color: #7f8c8d;
    padding: 4px;
    border-radius: 4px;
    transition: color 0.2s;
  }

  .password-toggle:hover:not(:disabled) {
    color: #2c3e50;
  }

  .error-message {
    padding: 12px 16px;
    background-color: #fee;
    color: #c53030;
    border-radius: 8px;
    font-size: 0.9rem;
    border: 1px solid #feb2b2;
  }

  .success-message {
    padding: 12px 16px;
    background-color: #f0fff4;
    color: #2f855a;
    border-radius: 8px;
    font-size: 0.9rem;
    border: 1px solid #9ae6b4;
  }

  .submit-button {
    width: 100%;
    padding: 16px;
    background: linear-gradient(135deg, #3498db, #2980b9);
    color: white;
    border: none;
    border-radius: 10px;
    font-size: 1.1rem;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.3s ease;
    display: flex;
    align-items: center;
    justify-content: center;
    gap: 8px;
  }

  .submit-button:hover:not(:disabled) {
    transform: translateY(-2px);
    box-shadow: 0 8px 25px rgba(52, 152, 219, 0.3);
  }

  .submit-button:disabled {
    opacity: 0.7;
    cursor: not-allowed;
    transform: none;
  }

  .loading-spinner {
    width: 20px;
    height: 20px;
    border: 2px solid rgba(255, 255, 255, 0.3);
    border-radius: 50%;
    border-top-color: white;
    animation: spin 1s ease-in-out infinite;
  }

  @keyframes spin {
    to {
      transform: rotate(360deg);
    }
  }

  .demo-button {
    width: 100%;
    padding: 12px;
    background: linear-gradient(135deg, #f39c12, #e67e22);
    color: white;
    border: none;
    border-radius: 8px;
    font-size: 0.95rem;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.3s ease;
  }

  .demo-button:hover:not(:disabled) {
    transform: translateY(-1px);
    box-shadow: 0 6px 20px rgba(243, 156, 18, 0.3);
  }

  .demo-button:disabled {
    opacity: 0.7;
    cursor: not-allowed;
  }

  .mode-toggle {
    display: flex;
    justify-content: center;
    align-items: center;
    gap: 8px;
    font-size: 0.9rem;
    color: #7f8c8d;
    margin-top: 10px;
  }

  .toggle-button {
    background: none;
    border: none;
    color: #3498db;
    cursor: pointer;
    font-weight: 600;
    text-decoration: underline;
    font-size: 0.9rem;
    padding: 0;
    transition: color 0.2s;
  }

  .toggle-button:hover:not(:disabled) {
    color: #2980b9;
  }

  .toggle-button:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }

  /* 반응형 디자인 */
  @media (max-width: 768px) {
    .member-container {
      grid-template-columns: 1fr;
      margin: 20px;
      max-height: 90vh;
      overflow-y: auto;
    }

    .branding-section {
      padding: 40px 20px;
      text-align: center;
    }

    .branding-section h1 {
      font-size: 2rem;
    }

    .features-list {
      gap: 20px;
    }

    .feature-item {
      flex-direction: column;
      text-align: center;
    }

    .form-section {
      padding: 40px 20px;
    }
  }
</style>
