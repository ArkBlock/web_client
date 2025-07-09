<script>
  //@ts-nocheck
  import { UserCircle } from "@lucide/svelte";
  import { onMount } from "svelte";
  export let logoText = "Ark-Block";
  export let userEmail;
  export let userName;

  let showProfileMenu = false;
  $: userInitial = (userName || userEmail || "U").charAt(0).toUpperCase();

  function goToProject() {
    window.location.href = "/test/ui/choice";
    showProfileMenu = false;
  }

  // 로그아웃 처리: 서버에 POST 요청 후 성공시에만 이동
  async function logout() {
    try {
      const res = await fetch("/api/v1/sessions/logout", {
        method: "POST",
        credentials: "include"
      });
      if (!res.ok) {
        alert("로그아웃 실패: " + res.status);
        return;
      }
      // 필요하다면 클라이언트 상태도 여기서 null 처리
      showProfileMenu = false;
      window.location.href = "/test/ui/login";
    } catch (e) {
      alert("로그아웃 요청 실패: " + e.message);
    }
  }

  // 바깥 클릭 시 메뉴 닫기 (SSR-safe)
  function handleClickOutside(event) {
    if (!event.target.closest(".user-profile") && !event.target.closest(".profile-dropdown")) {
      showProfileMenu = false;
    }
  }

  onMount(() => {
    window.addEventListener("mousedown", handleClickOutside);
    return () => {
      window.removeEventListener("mousedown", handleClickOutside);
    };
  });

  // 키보드 접근성: Enter/Space로 메뉴 토글
  function handleProfileKeydown(event) {
    if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      showProfileMenu = !showProfileMenu;
    }
  }
</script>

<header class="top-header">
  <div class="header-left">
    <div class="logo">
      <a href="/test/ui">
        <img src="/blockLogo.png" alt="로고" />
      </a>
      <span>{logoText}</span>
    </div>
  </div>
  <div class="header-right">
    {#if userEmail}
      <!-- 로그인 상태: 프로필 드롭다운 -->
      <button
        type="button"
        class="user-profile"
        aria-haspopup="true"
        aria-expanded={showProfileMenu}
        on:click={() => (showProfileMenu = !showProfileMenu)}
        on:keydown={handleProfileKeydown}
      >
        <UserCircle size={28} color="white" />
        <span class="user-email">{userEmail}</span>
      </button>
      {#if showProfileMenu}
        <div class="profile-dropdown">
          <div class="profile-info">
            <div class="profile-avatar">
              <span>{userInitial}</span>
            </div>
            <div class="profile-details">
              <div class="profile-name">{userName}</div>
              <div class="profile-email">{userEmail}</div>
            </div>
          </div>
          <div class="dropdown-divider"></div>
          <button class="dropdown-item" type="button" on:click={goToProject}>프로젝트 선택</button>
          <button class="dropdown-item" type="button" on:click={logout}>로그아웃</button>
        </div>
      {/if}
    {:else}
      <!-- 로그아웃 상태: 로그인 버튼 -->
      <a href="/test/ui/login" class="login-btn">
        <UserCircle size={28} color="white" />
        <span>로그인</span>
      </a>
    {/if}
  </div>
</header>

<style>
  .top-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 0 24px;
    height: 60px;
    background-color: #2d3a5e;
    color: #fff;
    width: 100vw;
    box-sizing: border-box;
    position: fixed;
    top: 0;
    left: 0;
    z-index: 2000;
    box-shadow: 0 1px 6px rgba(0, 0, 0, 0.08);
  }
  .header-left {
    display: flex;
    align-items: center;
    gap: 20px;
  }
  .logo {
    display: flex;
    align-items: center;
    font-weight: 700;
    font-size: 25px;
    color: white;
    gap: 10px;
  }
  .logo img {
    height: 48px;
    margin-right: 6px;
  }
  .header-right {
    margin-left: auto;
    display: flex;
    align-items: center;
    position: relative;
  }
  .user-profile {
    display: flex;
    align-items: center;
    gap: 8px;
    cursor: pointer;
    padding: 4px 12px;
    border-radius: 20px;
    transition: background 0.2s;
    background: rgba(255, 255, 255, 0.06);
    border: none;
    color: inherit;
    font: inherit;
  }
  .user-profile:focus {
    outline: 2px solid #fff;
    outline-offset: 2px;
  }
  .user-profile:hover {
    background: rgba(255, 255, 255, 0.12);
  }
  .user-email {
    font-size: 15px;
    opacity: 0.92;
  }
  .login-btn {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 4px 14px;
    border-radius: 20px;
    background: rgba(255, 255, 255, 0.09);
    color: #fff;
    font-size: 15px;
    text-decoration: none;
    font-weight: 500;
    transition: background 0.2s;
    border: none;
    cursor: pointer;
  }
  .login-btn:hover {
    background: rgba(255, 255, 255, 0.18);
    color: #fff;
    text-decoration: underline;
  }
  .profile-dropdown {
    position: absolute;
    right: 0;
    top: 54px;
    min-width: 270px;
    background: #fff;
    color: #222;
    border-radius: 12px;
    box-shadow: 0 6px 32px 0 rgba(44, 62, 80, 0.18);
    padding: 18px 0 10px 0;
    z-index: 3000;
    animation: fadeIn 0.15s;
  }
  @keyframes fadeIn {
    from {
      opacity: 0;
      transform: translateY(-10px);
    }
    to {
      opacity: 1;
      transform: translateY(0);
    }
  }
  .profile-info {
    display: flex;
    align-items: center;
    gap: 14px;
    padding: 0 22px 10px 22px;
  }
  .profile-avatar {
    width: 46px;
    height: 46px;
    border-radius: 50%;
    background: #27395a;
    color: #fff;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 1.7rem;
    font-weight: 700;
  }
  .profile-details {
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .profile-name {
    font-weight: 600;
    font-size: 1.08rem;
  }
  .profile-email {
    font-size: 0.95rem;
    color: #3d4a6a;
    opacity: 0.85;
  }
  .dropdown-divider {
    border-top: 1px solid #e0e0e0;
    margin: 7px 0 8px 0;
  }
  .dropdown-item {
    width: 100%;
    background: none;
    border: none;
    text-align: left;
    padding: 10px 22px;
    font-size: 1rem;
    color: #2d3a5e;
    cursor: pointer;
    transition: background 0.17s;
  }
  .dropdown-item:hover {
    background: #f3f6fb;
  }
</style>
