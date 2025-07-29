<script>
  //@ts-nocheck
  import { UserCircle } from "@lucide/svelte";
  import { onMount } from "svelte";
  import HeaderLogo from "$lib/components/layout/HeaderLogo.svelte";
  import ThemeToggle from "$lib/components/layout/settings/ThemeToggle.svelte";
  import { goto } from "$app/navigation";
  import { LogoutUser } from "$lib/api/user";

  export let logoHref = "/editor";
  export let userEmail;
  export let userName;

  let showProfileMenu = false;
  $: userInitial = (userName || userEmail || "U").charAt(0).toUpperCase();

  // 로그아웃 처리: LogoutUser 함수 사용
  async function logout() {
    try {
      const response = await LogoutUser();

      if (response.success) {
        showProfileMenu = false;
        goto("/login", { invalidateAll: true });
      } else {
        alert("로그아웃 실패");
      }
    } catch (error) {
      console.error("로그아웃 실패:", error);
      alert("로그아웃 요청 실패: " + error.message);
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

<header class="top-header bg-[#3c5bb2] dark:bg-[#283761]">
  <div class="header-left text-white">
    <HeaderLogo href={logoHref} />
  </div>

  <div class="header-right">
    <ThemeToggle class="text-white" />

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
        <span class="user-email text-white">{userEmail}</span>
      </button>

      {#if showProfileMenu}
        <div class="profile-dropdown bg-muted border-border border-2">
          <div class="profile-info">
            <div class="profile-avatar">
              <span>{userInitial}</span>
            </div>
            <div class="profile-details">
              <div class="profile-name">{userName}</div>
              <div class="profile-email text-muted-foreground">{userEmail}</div>
            </div>
          </div>
          <div class="dropdown-divider"></div>
          <a class="dropdown-item" href="/projects">프로젝트 선택</a>
          <button class="dropdown-item" type="button" on:click={logout}>로그아웃</button>
        </div>
      {/if}
    {:else}
      <!-- 로그아웃 상태: 로그인 버튼 -->
      <a href="/login" class="login-btn">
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
  .header-right {
    margin-left: auto;
    display: flex;
    align-items: center;
    position: relative;
    overflow: visible;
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
    border-radius: 12px;
    box-shadow: 0 6px 32px 0 rgba(44, 62, 80, 0.18);
    padding: 18px 0 10px 0;
    z-index: 9999;
    animation: fadeIn 0.15s;
    margin: 0;
    transform: translateZ(0);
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
    opacity: 0.85;
  }
  .dropdown-divider {
    border-top: 1px solid #e0e0e0;
    margin: 7px 0 8px 0;
  }
  .dropdown-item {
    display: block;
    width: 100%;
    box-sizing: border-box;
    background: none;
    border: none;
    text-align: left;
    padding: 10px 22px;
    font-size: 1rem;
    cursor: pointer;
    transition: background 0.17s;
  }
  .dropdown-item:hover {
    color: var(--muted-foreground);
  }
</style>
