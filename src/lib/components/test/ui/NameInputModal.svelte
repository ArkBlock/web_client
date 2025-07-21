<script lang="ts">
  import { createEventDispatcher, tick } from "svelte";

  export let open = false;
  export let defaultValue = "";

  const dispatch = createEventDispatcher();

  let name = defaultValue;
  let inputEl: HTMLInputElement | null = null;

  $: if (open) name = defaultValue;
  $: if (open) {
    tick().then(() => {
      if (inputEl) inputEl.focus();
    });
  }

  function confirm() {
    if (name.trim()) dispatch("confirm", { name: name.trim() });
  }

  function cancel() {
    dispatch("cancel");
  }

  function handleKeydown(e: KeyboardEvent) {
    if (e.key === "Enter") confirm();
    if (e.key === "Escape") cancel();
  }
</script>

{#if open}
  <div class="nimodal-backdrop">
    <div
      class="nimodal bg-muted"
      role="dialog"
      aria-modal="true"
      tabindex="0"
      on:keydown={handleKeydown}
      on:click|stopPropagation
    >
      <div class="nimodal-title">데이터셋 블록 이름 입력</div>
      <input
        class="nimodal-input"
        bind:this={inputEl}
        bind:value={name}
        on:keydown={handleKeydown}
      />
      <div class="nimodal-actions">
        <button class="nimodal-btn confirm" on:click={confirm} disabled={!name.trim()}>확인</button>
        <button class="nimodal-btn cancel" on:click={cancel}>취소</button>
      </div>
    </div>
  </div>
{/if}

<style>
  .nimodal-backdrop {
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
  .nimodal {
    border-radius: 12px;
    box-shadow: 0 4px 24px rgba(0, 0, 0, 0.13);
    padding: 28px 24px 20px 24px;
    min-width: 320px;
    max-width: 90vw;
    display: flex;
    flex-direction: column;
    align-items: stretch;
  }
  .nimodal-title {
    font-size: 1.1rem;
    font-weight: 600;
    margin-bottom: 16px;
  }
  .nimodal-input {
    padding: 10px 12px;
    border: 1px solid var(--border);
    border-radius: 7px;
    font-size: 1rem;
    margin-bottom: 18px;
    outline: none;
  }
  .nimodal-input:focus {
    border-color: var(--primary);
    box-shadow: 0 0 0 2px #3498db22;
  }
  .nimodal-actions {
    display: flex;
    gap: 10px;
    justify-content: flex-end;
  }
  .nimodal-btn {
    padding: 7px 18px;
    border-radius: 6px;
    border: none;
    font-size: 1rem;
    cursor: pointer;
    font-weight: 500;
    transition: background 0.15s;
  }
  .nimodal-btn.confirm {
    background: var(--primary);
    color: #fff;
  }
  .nimodal-btn.confirm:disabled {
    background: #b5c9db;
    color: #fff;
    cursor: not-allowed;
  }
  .nimodal-btn.cancel {
    background: var(--muted-foreground);
    color: #555;
  }
  .nimodal-btn.cancel:hover {
    background: #e9ecef;
  }
</style>
