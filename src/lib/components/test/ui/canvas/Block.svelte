<script>
  // @ts-nocheck

  import { blocks } from "$lib/stores/test/ui/blocks.js";
  import { createEventDispatcher } from "svelte";
  import { selectedBlocks } from "$lib/stores/test/ui/selectedBlocks.js";
  import {
    LAYER_BLOCK_CORE_WIDTH,
    TOTAL_LAYER_BLOCK_WIDTH,
    TOTAL_LAYER_BLOCK_HEIGHT,
    TOTAL_HANDLE_SIZE,
    HANDLE_OFFSET_FROM_EDGE
  } from "$lib/constants.js";
  import DeleteButton from "./DeleteButton.svelte";

  export let block;
  export let selected = false;

  const dispatch = createEventDispatcher();
  let isDragOver = false;

  function handleMouseDown(e) {
    if (
      e.target.classList.contains("handle") ||
      e.target.closest(".delete-btn") ||
      e.target.closest(".remove-param-btn") ||
      e.target.tagName === "INPUT"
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
    dispatch("startConnection", {
      fromBlockId: block.id,
      startPos: {
        x: block.x + TOTAL_LAYER_BLOCK_WIDTH / 2,
        y: block.y + TOTAL_LAYER_BLOCK_HEIGHT + HANDLE_OFFSET_FROM_EDGE + TOTAL_HANDLE_SIZE / 2
      }
    });
  }

  function deleteBlock() {
    blocks.update((bs) => bs.filter((b) => b.id !== block.id));
    selectedBlocks.update((s) => {
      const newSet = new Set(s);
      newSet.delete(block.id);
      return newSet;
    });
  }

  function handleParameterDrop(e) {
    e.preventDefault();
    e.stopPropagation();
    isDragOver = false;
    const blockInfoStr = e.dataTransfer.getData("application/json");
    if (!blockInfoStr) return;
    try {
      const blockInfo = JSON.parse(blockInfoStr);
      if (blockInfo.category === "parameter") {
        blocks.update((allBlocks) =>
          allBlocks.map((b) => (b.id === block.id ? { ...b, parameterChild: blockInfo } : b))
        );
      }
    } catch (err) {
      console.error("Failed to parse block info:", err);
    }
  }

  function handleDragOver(e) {
    e.preventDefault();
    e.stopPropagation();
    isDragOver = true;
  }

  function removeParameterChild(e) {
    e.stopPropagation();
    blocks.update((allBlocks) =>
      allBlocks.map((b) => (b.id === block.id ? { ...b, parameterChild: null } : b))
    );
  }
</script>

<!-- svelte-ignore a11y_no_static_element_interactions -->
<div
  class="block-wrapper"
  class:selected
  style="left: {block.x}px; top: {block.y}px; position: absolute;"
  on:mousedown={handleMouseDown}
  data-block-id={block.id}
>
  {#if block.category === "layer"}
    <div class="layer-block block" style="width: {LAYER_BLOCK_CORE_WIDTH}px;">
      <DeleteButton on:delete={deleteBlock} />
      <div class="block-title">{block.title}</div>
      <input type="text" placeholder="입력값" class="layer-input" on:mousedown|stopPropagation />

      <div
        class="parameter-slot"
        class:drag-over={isDragOver}
        on:drop={handleParameterDrop}
        on:dragover={handleDragOver}
        on:dragleave={() => (isDragOver = false)}
      >
        {#if block.parameterChild}
          <div class="parameter-block nested">
            {block.parameterChild.title}
            <button
              class="remove-param-btn"
              on:click={removeParameterChild}
              on:mousedown|stopPropagation>×</button
            >
          </div>
        {:else}
          <span class="slot-placeholder">Drop here</span>
        {/if}
      </div>

      <div class="handle input-handle" data-block-id={block.id}></div>
      <div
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
    min-height: 40px;
    background: #f9d71c;
    border: 2px solid #f1c40f;
    padding: 10px;
    display: flex;
    align-items: center;
    gap: 8px;
    cursor: grab;
  }
  .block-title {
    font-weight: bold;
    color: #333;
    white-space: nowrap;
  }
  .layer-input {
    width: 60px;
    padding: 4px;
    border: 1px solid #ccc;
    border-radius: 4px;
  }
  .parameter-slot {
    flex-grow: 1;
    height: 100%;
    min-height: 40px;
    border: 2px dashed #aaa;
    border-radius: 6px;
    display: flex;
    align-items: center;
    justify-content: center;
    transition: background-color 0.2s;
    position: relative;
  }
  .parameter-slot.drag-over {
    background-color: rgba(0, 0, 0, 0.1);
  }
  .slot-placeholder {
    color: #888;
    font-size: 0.8em;
  }
  .parameter-block.nested {
    position: relative;
    cursor: default;
    width: 100%;
    height: 100%;
    border-radius: 4px;
    padding: 0;
    border: none;
    box-shadow: none;
    background: #2ecc71;
    color: white;
    font-weight: bold;
    display: flex;
    align-items: center;
    justify-content: center;
  }
  .remove-param-btn {
    position: absolute;
    bottom: -5px;
    left: -5px;
    width: 16px;
    height: 16px;
    background-color: #e74c3c;
    color: white;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 11px;
    font-weight: bold;
    line-height: 1;
    cursor: pointer;
    border: 1px solid white;
    z-index: 10;
    box-shadow: 0 1px 3px rgba(0, 0, 0, 0.2);
    transition: transform 0.1s;
  }
  .remove-param-btn:hover {
    transform: scale(1.1);
    background-color: #c0392b;
  }
  .remove-param-btn:active {
    transform: scale(0.9);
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
