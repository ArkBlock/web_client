<script>
  // @ts-nocheck
  import { createEventDispatcher } from "svelte";
  import { onMount } from "svelte"; // [핵심] onMount를 사용하여 컴포넌트가 마운트된 후 ResizeObserver를 설정합니다.
  import { blocks } from "$lib/stores/test/ui/blocks.js";
  import { selectedBlocks } from "$lib/stores/test/ui/selectedBlocks.js";
  import { connections } from "$lib/stores/test/ui/connections.js";
  import DeleteButton from "./DeleteButton.svelte";
  import { Settings } from "@lucide/svelte";

  export let block;
  export let selected = false;
  const dispatch = createEventDispatcher();
  let isSettingsOpen = false;

  let blockWrapperElement;

  // [핵심] ResizeObserver를 사용하여 블록 크기 변화를 감지하고,
  // blocks store를 업데이트하여 연결선들이 다시 그려지도록 신호를 보냅니다.
  onMount(() => {
    const observer = new ResizeObserver(() => {
      // 블록의 크기가 변경될 때마다 blocks store를 업데이트하여
      // Svelte의 반응성을 트리거합니다. 이렇게 하면 ConnectionLine의
      // subscribe 콜백이 다시 실행됩니다.
      blocks.update((bs) => [...bs]);
    });

    if (blockWrapperElement) {
      observer.observe(blockWrapperElement);
    }

    // 컴포넌트가 파괴될 때 observer를 정리하여 메모리 누수를 방지합니다.
    return () => {
      if (blockWrapperElement) {
        observer.unobserve(blockWrapperElement);
      }
    };
  });

  function handleMouseDown(e) {
    if (
      e.target.classList.contains("handle") ||
      e.target.closest(".delete-btn") ||
      e.target.closest(".settings-btn") ||
      e.target.closest(".settings-panel")
    ) {
      e.stopPropagation();
      return;
    }
    if (e.button === 2) {
      if (!selected) {
        selectedBlocks.set(new Set([block.id]));
      }
      return;
    }
    if (e.button === 0) {
      if (e.shiftKey) {
        selectedBlocks.update((s) => {
          const newSet = new Set(s);
          if (newSet.has(block.id)) {
            newSet.delete(block.id);
          } else {
            newSet.add(block.id);
          }
          return newSet;
        });
      } else {
        if (!$selectedBlocks.has(block.id)) {
          selectedBlocks.set(new Set([block.id]));
        }
      }
    }
  }

  function startConnection(e) {
    e.stopPropagation();
    const currentBlockElement = blockWrapperElement.querySelector(".layer-block");
    if (!currentBlockElement) return;

    const currentHeight = currentBlockElement.offsetHeight;
    const currentWidth = currentBlockElement.offsetWidth;

    dispatch("startConnection", {
      fromBlockId: block.id,
      startPos: {
        x: block.x + currentWidth / 2,
        y: block.y + currentHeight
      }
    });
  }

  function deleteBlock() {
    blocks.update((bs) => bs.filter((b) => b.id !== block.id));
    connections.update((conns) => conns.filter((c) => c.from !== block.id && c.to !== block.id));
    selectedBlocks.update((s) => {
      const newSet = new Set(s);
      newSet.delete(block.id);
      return newSet;
    });
  }

  function handleOptionChange(key, value, type) {
    blocks.update((allBlocks) => {
      return allBlocks.map((b) => {
        if (b.id === block.id) {
          if (!b.apiData || !b.apiData.options) return b;
          const newOptions = b.apiData.options.map((opt) => {
            if (opt.key === key) {
              const finalValue = type === "number" ? Number(value) : value;
              return { ...opt, value: finalValue };
            }
            return opt;
          });
          return { ...b, apiData: { ...b.apiData, options: newOptions } };
        }
        return b;
      });
    });
  }
</script>

<div
  role="presentation"
  bind:this={blockWrapperElement}
  class="block-wrapper"
  class:selected
  style="left: {block.x}px; top: {block.y}px; position: absolute;"
  on:mousedown={handleMouseDown}
  data-block-id={block.id}
>
  {#if block.category === "layer"}
    <div class="layer-block block">
      <div class="block-header">
        <button
          class="settings-btn"
          on:click={() => (isSettingsOpen = !isSettingsOpen)}
          title="블록 설정"
        >
          <Settings size={14} />
        </button>
        <div class="block-title">{block.title}</div>
        <DeleteButton on:delete={deleteBlock} />
      </div>

      {#if isSettingsOpen && block.apiData && block.apiData.options.length > 0}
        <div class="settings-panel">
          {#each block.apiData.options as option (option.key)}
            <div class="option-row">
              <label for={option.key}>{option.label}</label>
              {#if option.type === "select"}
                <select
                  id={option.key}
                  value={option.value}
                  on:change={(e) =>
                    handleOptionChange(option.key, e.currentTarget.value, option.type)}
                >
                  {#each option.choices as choice (choice)}
                    <option value={choice}>{choice}</option>
                  {/each}
                </select>
              {:else if option.type === "number"}
                <input
                  type="number"
                  id={option.key}
                  value={option.value}
                  on:input={(e) =>
                    handleOptionChange(option.key, e.currentTarget.value, option.type)}
                />
              {:else}
                <input
                  type="text"
                  id={option.key}
                  value={option.value}
                  on:input={(e) =>
                    handleOptionChange(option.key, e.currentTarget.value, option.type)}
                />
              {/if}
            </div>
          {/each}
        </div>
      {/if}
      <div class="handle input-handle" data-block-id={block.id}></div>
      <div
        role="presentation"
        class="handle output-handle"
        data-block-id={block.id}
        on:mousedown={startConnection}
      ></div>
    </div>
  {/if}
</div>

<style>
  /* 스타일은 변경되지 않았습니다. */
  .block-wrapper {
    border-radius: 8px;
    min-width: 200px;
  }
  .block-wrapper.selected .layer-block {
    border-color: #f39c12;
    box-shadow: 0 0 15px rgba(243, 156, 18, 0.5);
  }
  .layer-block {
    position: relative;
    user-select: none;
    box-shadow: 0 2px 8px rgba(44, 62, 80, 0.15);
    border-radius: 8px;
    background: #f9d71c;
    border: 2px solid #f1c40f;
    cursor: grab;
    display: flex;
    flex-direction: column;
  }
  .block-header {
    display: flex;
    align-items: center;
    padding: 10px;
    gap: 8px;
  }
  .settings-btn {
    background: rgba(0, 0, 0, 0.05);
    border: none;
    padding: 4px;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    color: #34495e;
    border-radius: 4px;
    transition: background-color 0.2s;
  }
  .settings-btn:hover {
    background-color: rgba(0, 0, 0, 0.1);
  }
  .block-title {
    flex-grow: 1;
    font-weight: bold;
    color: #333;
    white-space: nowrap;
    text-align: center;
  }
  .settings-panel {
    padding: 10px;
    background-color: rgba(255, 255, 255, 0.7);
    border-top: 1px solid #f1c40f;
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .option-row {
    display: flex;
    justify-content: space-between;
    align-items: center;
    gap: 10px;
    font-size: 14px;
  }
  .option-row label {
    font-weight: 500;
    color: #555;
    white-space: nowrap;
  }
  .option-row input,
  .option-row select {
    width: 80px;
    padding: 4px 6px;
    border: 1px solid #ccc;
    border-radius: 4px;
    background: white;
  }
  .handle {
    position: absolute;
    width: 14px;
    height: 14px;
    background: white;
    border: 2px solid #2980b9;
    border-radius: 50%;
    z-index: 10;
  }
  .input-handle {
    top: -9px;
    left: 50%;
    transform: translateX(-50%);
  }
  .output-handle {
    bottom: -9px;
    left: 50%;
    transform: translateX(-50%);
    cursor: crosshair;
  }
</style>
