<script lang="ts">
  export let open = false;
</script>

{#if open}
  <div class="optmodal-backdrop" role="presentation">
    <div class="optmodal" role="dialog" aria-modal="true" tabindex="0">
      <div class="spinner"></div>
      <div class="optmodal-title">레이어 최적화 중입니다...</div>
    </div>
  </div>
{/if}

<style>
  .optmodal-backdrop {
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: rgba(0, 0, 0, 0.18);
    z-index: 9999;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .optmodal {
    border-radius: 12px;
    box-shadow: 0 4px 24px rgba(0, 0, 0, 0.13);
    padding: 40px 36px 32px 36px;
    min-width: 320px;
    max-width: 90vw;
    display: flex;
    flex-direction: column;
    align-items: center;
    background: var(--muted, #fff);
  }
  .optmodal-title {
    font-size: 1.15rem;
    font-weight: 600;
    margin-top: 28px;
    text-align: center;
  }
  .spinner {
    width: 64px;
    height: 64px;
    border: 8px solid #e3eefd;
    border-top: 8px solid #4ea8e1;
    border-radius: 50%;
    animation: spin 1s linear infinite;
    margin-bottom: 0;
  }
  @keyframes spin {
    0% {
      transform: rotate(0deg);
    }
    100% {
      transform: rotate(360deg);
    }
  }
</style>
