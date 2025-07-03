<script>
  // @ts-nocheck
  import { createEventDispatcher } from "svelte";
  import { onMount } from "svelte";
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

  // 설정 패널이 없는 블록(설정값이 없거나, 옵션 배열이 비어있는 경우) 비활성화
  $: isSettingsDisabled =
    !block.apiData || !block.apiData.options || block.apiData.options.length === 0;

  onMount(() => {
    if (!blockWrapperElement) return;
    const observer = new ResizeObserver(() => {
      blocks.update((bs) => [...bs]);
    });
    observer.observe(blockWrapperElement);
    return () => {
      observer.disconnect();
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

  function handleOptionChange(option, event) {
    blocks.update((allBlocks) => {
      return allBlocks.map((b) => {
        if (b.id === block.id) {
          if (!b.apiData || !b.apiData.options) {
            return b;
          }
          const newOptions = b.apiData.options.map((opt) => {
            if (opt.key === option.key) {
              const value = event.target.value;
              let finalValue = value;
              if (option.type === "number") {
                finalValue = value === "" ? null : Number(value);
              } else if (
                option.type === "select" &&
                (option.choices.includes(true) || option.choices.includes(false))
              ) {
                finalValue = value === "true";
              }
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
  data-type={block.apiData.type}
>
  {#if block.category === "layer"}
    <div class="layer-block block">
      <div class="block-header">
        <button
          class="settings-btn"
          on:click={() => (isSettingsOpen = !isSettingsOpen)}
          title="블록 설정"
          disabled={isSettingsDisabled}
          aria-disabled={isSettingsDisabled}
        >
          <Settings size={18} />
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
                  on:change={(e) => handleOptionChange(option, e)}
                >
                  {#each option.choices as choice (choice)}
                    <option value={choice}>{String(choice)}</option>
                  {/each}
                </select>
              {:else if option.type === "number"}
                <input
                  type="number"
                  id={option.key}
                  value={option.value}
                  on:input={(e) => handleOptionChange(option, e)}
                  step="any"
                />
              {:else}
                <input
                  type="text"
                  id={option.key}
                  value={option.value}
                  on:input={(e) => handleOptionChange(option, e)}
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
  .block-wrapper {
    border-radius: 8px;
    min-width: 200px;
    box-shadow: 0 2px 8px rgba(44, 62, 80, 0.15);
    transition: box-shadow 0.2s;
  }
  .block-wrapper.selected {
    box-shadow: 0 0 15px rgba(243, 156, 18, 0.6);
  }
  .block-wrapper.selected .layer-block {
    border-color: #f39c12;
  }

  .layer-block {
    position: relative;
    user-select: none;
    border-radius: 5px;
    background: #ffffff;
    /* [핵심] 기본 테두리를 얇게 설정하고, 왼쪽 테두리만 두껍게 만듭니다. */
    /* border: 2px solid #e0e6ed; */
    border: 2px solid var(--category-color, #bdc3c7);
    border-left-width: 9px;
    border-left-color: var(--category-color, #bdc3c7); /* 기본값은 회색 */
    cursor: grab;
    display: flex;
    flex-direction: column;
    transition: border-color 0.2s;
  }

  .block-header {
    display: flex;
    align-items: center;
    padding: 10px;
    gap: 8px;
    background-color: #f8f9fa;
    border-bottom: 1px solid #e9ecef;
  }
  .settings-btn {
    background: transparent;
    border: none;
    padding: 4px;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    color: #868e96;
    border-radius: 4px;
    transition:
      background-color 0.2s,
      color 0.2s;
  }
  .settings-btn:disabled,
  .settings-btn[aria-disabled="true"] {
    opacity: 0.4;
    cursor: not-allowed;
  }
  .settings-btn:hover:enabled {
    background-color: #e9ecef;
    color: #495057;
  }
  .block-title {
    flex-grow: 1;
    font-weight: bold;
    color: #2c3e50;
    white-space: nowrap;
    text-align: center;
  }
  .settings-panel {
    padding: 12px 10px;
    background-color: #ffffff;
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
    width: 90px;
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
    left: 49%;
    transform: translateX(-50%);
  }
  .output-handle {
    bottom: -9px;
    left: 49%;
    transform: translateX(-50%);
    cursor: crosshair;
  }

  /* [핵심] 여기서 카테고리별 색상을 지정합니다. */

  /* [입력] 카테고리 색상 (보라색 계열) */
  :global([data-type="input_layer"]),
  :global([data-type="embedding"]),
  :global([data-type="masking"]),
  :global([data-type="identity"]) {
    --category-color: #2c3e50;
  }

  /* [연산] 카테고리 색상 (짙은 남색 계열) */
  :global([data-type="dense"]),
  :global([data-type="einsum_dense"]) {
    --category-color: #16a085;
  }

  /* [합성곱] 카테고리 색상 (파란색 계열) */
  :global([data-type="conv_1d"]),
  :global([data-type="conv_2d"]),
  :global([data-type="conv_3d"]),
  :global([data-type="separable_conv_1d"]),
  :global([data-type="separable_conv_2d"]),
  :global([data-type="depthwise_conv_1d"]),
  :global([data-type="depthwise_conv_2d"]),
  :global([data-type="conv_1d_transpose"]),
  :global([data-type="conv_2d_transpose"]),
  :global([data-yype="conv_3d_transpose"]) {
    --category-color: #2980b9;
  }

  /* [풀링] 카테고리 색상 (초록색 계열) */
  :global([data-type="max_pooling_1d"]),
  :global([data-type="max_pooling_2d"]),
  :global([data-type="max_pooling_3d"]),
  :global([data-type="average_pooling_1d"]),
  :global([data-type="average_pooling_2d"]),
  :global([data-type="average_pooling_3d"]),
  :global([data-type="global_max_pooling_1d"]),
  :global([data-type="global_max_pooling_2d"]),
  :global([data-type="global_max_pooling_3d"]),
  :global([data-type="global_average_pooling_1d"]),
  :global([data-type="global_average_pooling_2d"]),
  :global([data-type="global_average_pooling_3d"]) {
    --category-color: #8e44ad;
  }
  /* [정규화] 카테고리 색상 (빨간색 계열) */
  :global([data-type="dropout"]) {
    --category-color: #e74c3c;
  }
  /* [변환]  색상 (주황색 계열) */
  :global([data-type="reshape"]),
  :global([data-type="flatten"]),
  :global([data-type="permute"]),
  :global([data-type="repeat_vector"]),
  :global([data-type="cropping_1d"]),
  :global([data-type="cropping_2d"]),
  :global([data-type="cropping_3d"]),
  :global([data-type="up_sampling_1d"]),
  :global([data-type="up_sampling_2d"]),
  :global([data-type="up_sampling_3d"]),
  :global([data-type="zero_padding_1d"]),
  :global([data-type="zero_padding_2d"]),
  :global([data-type="zero_padding_3d"]) {
    --category-color: #f39c12;
  }
</style>
