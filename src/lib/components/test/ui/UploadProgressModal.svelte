<script lang="ts">
  import { createEventDispatcher } from "svelte";
  export let open = false;
  export let progress: { current: number; size: number } = { current: 0, size: 0 };
  export let error = "";
  const dispatch = createEventDispatcher();
  function close() {
    dispatch("close");
  }
</script>

{#if open}
  <div class="upmodal-backdrop" role="presentation">
    <div
      class="upmodal"
      role="dialog"
      aria-modal="true"
      tabindex="0"
      on:mousedown|stopPropagation
      on:touchstart|stopPropagation
    >
      <div class="upmodal-title">파일 업로드 중...</div>
      <div class="upmodal-bar-wrap">
        <div class="upmodal-bar-bg">
          <div
            class="upmodal-bar"
            style="width: {progress.size ? (progress.current / progress.size) * 100 : 0}%"
          ></div>
        </div>
        <div class="upmodal-bar-label">{progress.current} / {progress.size}</div>
      </div>
      {#if error}
        <div class="upmodal-error">{error}</div>
      {/if}
      <button class="upmodal-btn" type="button" on:click={close}>닫기</button>
    </div>
  </div>
{/if}

<style>
  .upmodal-backdrop {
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
  .upmodal {
    background: #fff;
    border-radius: 12px;
    box-shadow: 0 4px 24px rgba(0, 0, 0, 0.13);
    padding: 28px 24px 20px 24px;
    min-width: 320px;
    max-width: 90vw;
    display: flex;
    flex-direction: column;
    align-items: stretch;
  }
  .upmodal-title {
    font-size: 1.1rem;
    font-weight: 600;
    margin-bottom: 16px;
    color: #222;
  }
  .upmodal-bar-wrap {
    margin-bottom: 18px;
  }
  .upmodal-bar-bg {
    width: 100%;
    height: 16px;
    background: #f1f3f5;
    border-radius: 8px;
    overflow: hidden;
    margin-bottom: 6px;
  }
  .upmodal-bar {
    height: 100%;
    background: #3498db;
    transition: width 0.2s;
  }
  .upmodal-bar-label {
    font-size: 0.95rem;
    color: #555;
    text-align: right;
  }
  .upmodal-error {
    color: #e74c3c;
    background: #fff0f0;
    border: 1px solid #e57373;
    border-radius: 6px;
    padding: 8px 12px;
    margin-bottom: 12px;
    font-size: 0.98rem;
  }
  .upmodal-btn {
    padding: 7px 18px;
    border-radius: 6px;
    border: none;
    font-size: 1rem;
    cursor: pointer;
    font-weight: 500;
    background: #3498db;
    color: #fff;
    margin-top: 8px;
    align-self: flex-end;
    transition: background 0.15s;
  }
  .upmodal-btn:hover {
    background: #2980b9;
  }
</style>
