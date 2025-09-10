<script>
  // @ts-nocheck
  import { createEventDispatcher } from "svelte";
  import ConfirmationModal from "$lib/components/modals/ConfirmationModal.svelte";
  import * as Tabs from "$lib/components/ui/tabs/index.js";
  import ResultTab from "./ResultTab.svelte";
  import AnalyzeTab from "./AnalyzeTab.svelte";
  import TestTab from "./TestTab.svelte";

  export let open = false;
  export let liveData = null;

  const dispatch = createEventDispatcher();

  let showConfirm = false;

  function handleConfirmClose() {
    showConfirm = false;
    dispatch("close");
  }

  function handleCancelClose() {
    showConfirm = false;
  }

  function handleClose() {
    showConfirm = true;
  }
</script>

{#if open}
  <div class="modal-backdrop">
    <Tabs.Root value="result">
      <Tabs.List>
        <Tabs.Trigger value="result" class="!bg-[#eb7355]">결과</Tabs.Trigger>
        <Tabs.Trigger value="analysis" class="!bg-[#f8b443]">분석</Tabs.Trigger>
        <Tabs.Trigger value="test" class="!bg-[#6bbd8a]">테스트</Tabs.Trigger>
      </Tabs.List>
      <Tabs.Content value="result">
        <ResultTab {liveData} {open} {handleClose} />
      </Tabs.Content>
      <Tabs.Content value="analysis">
        <AnalyzeTab {handleClose} />
      </Tabs.Content>
      <Tabs.Content value="test">
        <TestTab {handleClose} />
      </Tabs.Content>
    </Tabs.Root>

    <ConfirmationModal
      open={showConfirm}
      title="정말 학습하기를 종료하시겠습니까?"
      message="정보는 저장되지 않습니다."
      on:confirm={handleConfirmClose}
      on:cancel={handleCancelClose}
    />
  </div>
{/if}

<style>
  .modal-backdrop {
    position: fixed;
    top: 0;
    left: 0;
    width: 100vw;
    height: 100vh;
    background-color: rgba(0, 0, 0, 0.6);
    display: flex;
    justify-content: center;
    align-items: center;
    z-index: 2000;
  }
  .modal-content {
    width: min(98vw, 1200px);
    max-width: 1200px;
    min-width: 320px;
    height: min(95vh, 900px);
    min-height: 320px;
    border-radius: 12px;
    box-shadow: 0 5px 20px rgba(0, 0, 0, 0.3);
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }
  .modal-header {
    padding: 16px 24px;
    border-bottom: 1px solid var(--border);
    display: flex;
    justify-content: space-between;
    align-items: center;
    flex-shrink: 0;
  }
  .modal-header h2 {
    margin: 0;
    font-size: 1.5rem;
  }
</style>
