<script>
  // @ts-nocheck
  import { createEventDispatcher } from "svelte";
  import { onMount } from "svelte";
  import { blocks } from "$lib/stores/test/ui/blocks.js";
  import { selectedBlocks } from "$lib/stores/test/ui/selectedBlocks.js";
  import { connections } from "$lib/stores/test/ui/connections.js";
  import DeleteButton from "./DeleteButton.svelte";
  import { Settings, FileUp, FileText } from "@lucide/svelte";
  import ConfirmationModal from "$lib/components/ConfirmationModal.svelte";

  export let block;
  export let selected = false;
  // 블록 오류 표시
  export let hasError = false;
  export let isLoggedIn = true;
  const dispatch = createEventDispatcher();
  let isSettingsOpen = false;
  let blockWrapperElement;
  let showCustomDeleteModal = false;

  $: uploadedFile = block.apiData.options.find((opt) => opt.key === "fileInfo")?.value;
  $: isSettingsDisabled =
    !block.apiData ||
    !block.apiData.options ||
    block.apiData.options.length === 0 ||
    (block.apiData.type === "custom_dataset" && block.title !== "Custom");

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
      e.target.closest(".settings-panel") ||
      e.target.closest(".custom-dataset-panel")
    ) {
      e.stopPropagation();
      return;
    }
    if (e.button === 2) {
      if (!selected) {
        selectedBlocks.set(new Set([Number(block.id)])); // enforce int
      }
      return;
    }
    if (e.button === 0) {
      if (e.shiftKey) {
        selectedBlocks.update((s) => {
          const newSet = new Set(Array.from(s).map(Number)); // enforce int
          if (newSet.has(Number(block.id))) {
            newSet.delete(Number(block.id));
          } else {
            newSet.add(Number(block.id));
          }
          return newSet;
        });
      } else {
        if (!$selectedBlocks.has(Number(block.id))) {
          selectedBlocks.set(new Set([Number(block.id)])); // enforce int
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
    if (block.apiData.type === "custom_dataset" && block.title === "Custom") {
      showCustomDeleteModal = true;
      return;
    }
    // Always use integer for block.id
    const blockId = Number(block.id);
    blocks.update((bs) => bs.filter((b) => b.id !== blockId));
    connections.update((conns) =>
      conns.filter((c) => Number(c.from) !== blockId && Number(c.to) !== blockId)
    );
    selectedBlocks.update((s) => {
      const newSet = new Set(Array.from(s).map(Number)); // enforce int
      newSet.delete(blockId);
      return newSet;
    });
  }

  async function confirmCustomDelete() {
    // 서버에 데이터셋 삭제 요청
    try {
      const datasetId = block.apiData.custom_id;
      if (datasetId) {
        const res = await fetch(`/api/v1/datasets/${datasetId}`, {
          method: "DELETE",
          credentials: "include"
        });
        if (!res.ok) {
          alert("서버에서 데이터셋 삭제에 실패했습니다.");
          showCustomDeleteModal = false;
          return;
        }
      }
    } catch {
      alert("서버에서 데이터셋 삭제에 실패했습니다.");
      showCustomDeleteModal = false;
      return;
    }
    // 성공 시 블록 삭제
    const blockId = Number(block.id);
    blocks.update((bs) => bs.filter((b) => b.id !== blockId));
    connections.update((conns) =>
      conns.filter((c) => Number(c.from) !== blockId && Number(c.to) !== blockId)
    );
    selectedBlocks.update((s) => {
      const newSet = new Set(Array.from(s).map(Number));
      newSet.delete(blockId);
      return newSet;
    });
    showCustomDeleteModal = false;
  }

  function cancelCustomDelete() {
    showCustomDeleteModal = false;
  }

  function handleOptionChange(option, event) {
    // 설정 변경 이벤트 발생
    dispatch("optionChange", { blockId: block.id, option: option.key });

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

  function handleCustomFileUpload(event) {
    if (!isLoggedIn) return; // 로그인 안했으면 업로드 동작 자체를 막음
    const file = event.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (e) => {
      const fileContent = e.target.result;
      const fileInfo = {
        name: file.name,
        size: file.size,
        content: fileContent
      };

      blocks.update((bs) =>
        bs.map((b) => {
          if (b.id === block.id) {
            const newOptions = b.apiData.options.map((opt) =>
              opt.key === "fileInfo" ? { ...opt, value: fileInfo } : opt
            );
            return { ...b, apiData: { ...b.apiData, options: newOptions } };
          }
          return b;
        })
      );
    };
    reader.readAsText(file);
  }

  function removeUploadedFile() {
    if (block.apiData.type === "custom_dataset" && block.title === "Custom") {
      showCustomDeleteModal = true;
      return;
    }
    blocks.update((bs) =>
      bs.map((b) => {
        if (b.id === block.id) {
          const newOptions = b.apiData.options.map((opt) =>
            opt.key === "fileInfo" ? { ...opt, value: null } : opt
          );
          return { ...b, apiData: { ...b.apiData, options: newOptions } };
        }
        return b;
      })
    );
  }
</script>

<div
  role="presentation"
  bind:this={blockWrapperElement}
  class="block-wrapper"
  class:selected
  class:hasError
  style="left: {block.x}px; top: {block.y}px; position: absolute; z-index: {selected ? 100 : 1};"
  on:mousedown={handleMouseDown}
  data-block-id={block.id}
  data-type={block.apiData.type}
>
  <div class="layer-block block" class:selected class:hasError style="background: {block.color};">
    <div class="block-header">
      <button
        class="settings-btn"
        on:click={() => (isSettingsOpen = !isSettingsOpen)}
        title="블록 설정"
        disabled={isSettingsDisabled}
        aria-disabled={isSettingsDisabled}
      >
        {#if block.apiData.type === "custom_dataset"}
          <Settings size={21} color="black" />
        {:else}
          <Settings size={18} />
        {/if}
      </button>
      <div class="block-title">{block.title.replace(/_/g, " ")}</div>
      <DeleteButton on:delete={deleteBlock} />
    </div>

    {#if isSettingsOpen}
      <!-- 오버레이: 설정창이 열릴 때만 블록 아래에 추가 -->
      <div class="settings-handle-overlay"></div>
    {/if}

    {#if isSettingsOpen}
      {#if block.apiData.type === "custom_dataset" && block.title === "Custom"}
        <div class="custom-dataset-panel">
          {#if uploadedFile}
            <div class="file-info-display">
              <FileText size={20} class="file-icon" />
              <span class="file-name" title={uploadedFile.name}>{uploadedFile.name}</span>
              <button class="remove-file-btn" on:click={removeUploadedFile} title="파일 제거"
                >×</button
              >
            </div>
          {:else if isLoggedIn}
            <label class="upload-label">
              <FileUp size={20} />
              <span>파일 업로드</span>
              <input type="file" accept=".csv,.json" on:change={handleCustomFileUpload} hidden />
            </label>
          {:else}
            <div class="upload-label upload-label-disabled">
              <FileUp size={20} />
              <span>파일 업로드</span>
            </div>
          {/if}
        </div>
      {:else if block.apiData && block.apiData.options.length > 0 && block.title !== "Custom"}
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
    {/if}

    {#if block.apiData && block.apiData.type !== "dataset" && block.apiData.type !== "custom_dataset"}
      <div class="handle input-handle" data-block-id={block.id}></div>
    {/if}

    <div
      role="presentation"
      class="handle output-handle"
      data-block-id={block.id}
      on:mousedown={startConnection}
    ></div>
  </div>
</div>

{#if showCustomDeleteModal}
  <ConfirmationModal
    title="모두 삭제하시겠습니까?"
    message="이 작업은 되돌릴 수 없습니다."
    on:confirm={confirmCustomDelete}
    on:cancel={cancelCustomDelete}
  />
{/if}

<style>
  .block-wrapper {
    min-width: 250px;
    border-radius: 8px;
    box-shadow: 0 2px 8px rgba(44, 62, 80, 0.15);
    transition: box-shadow 0.2s;
  }
  .block-wrapper.selected {
    outline: none;
  }

  /* 블록 오류 표시 관련 스타일 */
  .block-wrapper.hasError {
    animation: errorPulse 1.2s ease-in-out infinite;
  }
  @keyframes errorPulse {
    0%,
    100% {
      transform: scale(1);
      box-shadow: 0 2px 8px rgba(44, 62, 80, 0.15);
    }
    50% {
      transform: scale(1.03);
      box-shadow: 0 4px 16px rgba(231, 76, 60, 0.4);
    }
  }

  .layer-block {
    position: relative;
    user-select: none;
    border-radius: 5px;
    border: 2px solid var(--category-color, #bdc3c7);
    border-left-width: 9px;
    border-left-color: var(--category-color, #bdc3c7);
    cursor: grab;
    display: flex;
    flex-direction: column;
    transition: border-color 0.2s;
  }
  .layer-block.selected {
    filter: brightness(1.1) drop-shadow(0 0 0px var(--category-color, #fff))
      drop-shadow(0 0 6px var(--category-color, #fff))
      drop-shadow(0 0 10px rgba(255, 255, 255, 0.1));
    box-shadow:
      0 0 8px 0 var(--category-color, #fff),
      0 0 12px 4px rgba(255, 255, 255, 0.04);
    outline: 2px solid var(--category-color, #00f);
    outline-offset: 0px;
    z-index: 10;
    transition:
      filter 0.08s,
      outline 0.08s,
      box-shadow 0.08s;
  }

  /* 블록 오류 표시 관련 스타일 */
  .layer-block.hasError {
    border: 3px solid #e74c3c !important;
    border-left-width: 11px !important;
    border-color: #e74c3c !important;
    box-shadow:
      0 0 0 2px #e74c3c,
      0 0 30px rgba(231, 76, 60, 0.8),
      0 0 50px rgba(231, 76, 60, 0.4);
    animation: errorGlow 1.5s ease-in-out infinite;
  }

  @keyframes errorGlow {
    0%,
    100% {
      box-shadow:
        0 0 0 2px #e74c3c,
        0 0 30px rgba(231, 76, 60, 0.8),
        0 0 50px rgba(231, 76, 60, 0.4);
    }
    50% {
      box-shadow:
        0 0 0 3px #e74c3c,
        0 0 40px rgba(231, 76, 60, 1),
        0 0 60px rgba(231, 76, 60, 0.6);
    }
  }

  .layer-block.hasError .block-header {
    background-color: #ffe3e3;
    border-bottom-color: #e74c3c;
    animation: errorHeaderPulse 1.5s ease-in-out infinite;
  }

  @keyframes errorHeaderPulse {
    0%,
    100% {
      background-color: #ffe3e3;
    }
    50% {
      background-color: #ffcccc;
    }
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
    color: black;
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
    position: relative;
    z-index: 1;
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
    width: 120px;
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
    z-index: 2;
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

  /* Custom 블록 UI 스타일 */
  .custom-dataset-panel {
    padding: 15px;
    background-color: #ffffff;
    display: flex;
    justify-content: center;
    align-items: center;
    position: relative;
    z-index: 1;
  }
  .upload-label {
    display: flex;
    align-items: center;
    gap: 8px;
    padding: 8px 16px;
    border: 2px dashed #a9cce3;
    border-radius: 8px;
    cursor: pointer;
    color: #2980b9;
    transition: all 0.2s;
  }
  .upload-label:hover {
    background-color: #eaf5ff;
    border-color: #2980b9;
  }
  .upload-label-disabled {
    background-color: #f0f0f0 !important;
    border-color: #ccc !important;
    color: #aaa !important;
    cursor: not-allowed !important;
    pointer-events: none !important;
    opacity: 0.7;
  }
  .file-info-display {
    display: flex;
    align-items: center;
    gap: 8px;
    background-color: #e8f6f3;
    border: 1px solid #d0e9e1;
    border-radius: 8px;
    padding: 8px 12px;
    width: 100%;
  }
  .file-name {
    flex-grow: 1;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    font-size: 0.9em;
  }
  .remove-file-btn {
    background-color: #e74c3c;
    color: white;
    border: none;
    border-radius: 50%;
    width: 20px;
    height: 20px;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    font-weight: bold;
    flex-shrink: 0;
    transition: background-color 0.2s;
  }
  .remove-file-btn:hover {
    background-color: #c0392b;
  }

  /* 카테고리별 색상 지정 */
  :global([data-type="dataset"]),
  :global([data-type="custom_dataset"]) {
    --category-color: #2c3e50;
  }
  :global([data-type="dense"]),
  :global([data-type="einsum_dense"]),
  :global([data-type="activation"]),
  :global([data-type="embedding"]),
  :global([data-type="masking"]),
  :global([data-type="identity"]) {
    --category-color: #16a085;
  }
  :global([data-type="conv_1d"]),
  :global([data-type="conv_2d"]),
  :global([data-type="conv_3d"]),
  :global([data-type="separable_conv_1d"]),
  :global([data-type="separable_conv_2d"]),
  :global([data-type="depthwise_conv_1d"]),
  :global([data-type="depthwise_conv_2d"]),
  :global([data-type="conv_1d_transpose"]),
  :global([data-type="conv_2d_transpose"]),
  :global([data-type="conv_3d_transpose"]) {
    --category-color: #2980b9;
  }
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
  :global([data-type="dropout"]) {
    --category-color: #e74c3c;
  }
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

  /* 오버레이: 설정창이 펼쳐질 때만 블록 아래에 핸들 가림막 */
  .settings-handle-overlay {
    position: absolute;
    left: 0;
    right: 0;
    top: 100%;
    height: 120px; /* 설정창 높이와 맞춰서 조절 */
    z-index: 50; /* 핸들(z-index:10)보다 높게 */
    pointer-events: none;
    background: transparent;
  }
</style>
