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
  export let projectName = null;
  export let projectId = null;
  export let userId = null;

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
      <Tabs.List class="ml-4 gap-2 bg-transparent">
        <Tabs.Trigger
          value="result"
          class="!text-foreground mb-[-2rem] !bg-[#eb7355] !px-4 !pb-2 text-xl data-[state=active]:scale-105"
        >
          결과
        </Tabs.Trigger>
        {#if userId}
          <Tabs.Trigger
            value="analysis"
            class="!text-foreground mb-[-2rem] !bg-[#f8b443] !px-4 !pb-2 text-xl data-[state=active]:scale-105"
            disabled={liveData.status !== "complete"}
          >
            분석
          </Tabs.Trigger>
        {/if}
        {#if !liveData?.isLog}
          <Tabs.Trigger
            value="test"
            class="!text-foreground mb-[-2rem] !bg-[#6bbd8a] !px-4 !pb-2 text-xl data-[state=active]:scale-105"
            disabled={liveData.status !== "complete"}
          >
            테스트
          </Tabs.Trigger>
        {/if}
      </Tabs.List>

      <Tabs.Content value="result">
        <ResultTab {liveData} {open} {projectName} {handleClose} />
      </Tabs.Content>
      {#if userId}
        <Tabs.Content value="analysis">
          <AnalyzeTab {liveData} {projectName} {projectId} {userId} {handleClose} />
        </Tabs.Content>
      {/if}
      {#if !liveData?.isLog}
        <Tabs.Content value="test">
          <TestTab {liveData} {projectName} {handleClose} />
        </Tabs.Content>
      {/if}
    </Tabs.Root>

    <ConfirmationModal
      open={showConfirm}
      title="정말로 닫겠습니까?"
      message="닫으려면 예를 눌러주세요."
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
</style>
