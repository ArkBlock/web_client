<script>
  // @ts-nocheck
  import * as Carousel from "$lib/components/ui/carousel/index.js";
  import { X } from "@lucide/svelte";
  import Autoplay from "embla-carousel-autoplay";

  export let liveData = null;
  export let handleClose = null;
  export let projectName = "테스트";

  const plugin = Autoplay({ delay: 1_000, stopOnInteraction: true });
</script>

<div class="modal-content bg-muted" role="presentation" on:click|stopPropagation>
  <div class="modal-header">
    <h2>{projectName === "임시 저장" ? "테스트" : projectName}</h2>
    <button class="close-button" on:click={handleClose}><X /></button>
  </div>
  <div class="modal-body items-center justify-center">
    {#if liveData?.testStatus === "progress"}
      <p class="text-2xl">테스트 진행 중...</p>
    {:else if liveData?.testStatus !== "complete"}
      <p class="text-2xl">테스트 진행 중 오류가 발생했습니다.</p>
    {:else}
      <Carousel.Root
        class="w-4/5"
        opts={{
          align: "center",
          loop: true
        }}
        plugins={[plugin]}
      >
        <Carousel.Content>
          {#each liveData.testImages as image (image.slice(0, 500))}
            <Carousel.Item>
              <img
                class="border-border rounded-2xl border-4"
                src={`data:image/png;base64,${image}`}
                alt="테스트 결과 이미지"
              />
            </Carousel.Item>
          {/each}
        </Carousel.Content>
        <Carousel.Previous />
        <Carousel.Next />
      </Carousel.Root>
    {/if}
  </div>
</div>

<style>
  .modal-content {
    width: min(98vw, 1200px);
    max-width: 1200px;
    min-width: 320px;
    height: min(95vh, 1100px);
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
  .close-button {
    background: none;
    border: none;
    cursor: pointer;
    padding: 4px;
    line-height: 1;
  }
  .modal-body {
    flex-grow: 1;
    padding: 24px;
    overflow-y: auto;
    display: flex;
    flex-direction: column;
    gap: 20px;
    min-width: 0;
    min-height: 0;
  }
</style>
