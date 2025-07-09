<script>
  import { UserCircle } from "@lucide/svelte";
  export let logoText = "ArkBlock";
  export let userEmail = "로그인한@사용자명.com"; // 필요시 prop으로 전달
</script>

<header class="top-header">
  <div class="header-left">
    <div class="logo">
      <a href="/test/ui">
        <img src="/blockLogo.png" alt="로고" />
      </a>
      <span>{logoText}</span>
    </div>
    <div class="user-info">
      <UserCircle size={20} color="white" />
      <span>{userEmail}</span>
    </div>
  </div>
</header>

<style>
  .top-header {
    display: flex;
    align-items: center;
    justify-content: flex-start;
    padding: 0 24px;
    padding-top: 4px;
    height: 60px;
    background-color: #2d3a5e;
    color: #fff;
    flex-shrink: 0;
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
    height: 50px;
    margin-right: 6px;
  }
  .user-info {
    display: flex;
    align-items: center;
    gap: 7px;
    font-size: 14px;
    color: white;
    opacity: 1;
  }
</style>
