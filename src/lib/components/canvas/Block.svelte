<script>
  // @ts-nocheck
  import { createEventDispatcher } from "svelte";
  import { onMount } from "svelte";
  import DeleteButton from "./DeleteButton.svelte";
  import { Settings } from "@lucide/svelte";

  export let blocks;
  export let connections;
  export let selectedBlocks;

  export let block;
  export let selected = false;
  // 블록 오류 표시
  export let hasError = false;
  // 최적화된 블록 표시
  export let isOptimized = false;

  const dispatch = createEventDispatcher();

  let isSettingsOpen = false;
  let blockWrapperElement;
  let isDraggingConnection = false;
  let dragStartPos = null;
  let isDraggingInputConnection = false;
  let dragInputStartPos = null;
  let focusedInputId = null; // 현재 포커스된 입력 필드 ID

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
          const blockId = Number(block.id);
          const newSet = new Set(s);
          if (newSet.has(blockId)) {
            newSet.delete(blockId);
          } else {
            newSet.add(blockId);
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

  function handleOutputHandleMouseDown(e) {
    e.stopPropagation();
    dragStartPos = { x: e.clientX, y: e.clientY };
    isDraggingConnection = false;
    window.addEventListener("mousemove", handleOutputHandleMouseMove);
    window.addEventListener("mouseup", handleOutputHandleMouseUp);
  }

  function handleOutputHandleMouseMove(e) {
    if (!dragStartPos) return;
    const dx = e.clientX - dragStartPos.x;
    const dy = e.clientY - dragStartPos.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    if (!isDraggingConnection && distance > 5) {
      // 실제 드래그 시작 시에만 startConnection dispatch
      isDraggingConnection = true;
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
  }

  function handleOutputHandleMouseUp() {
    window.removeEventListener("mousemove", handleOutputHandleMouseMove);
    window.removeEventListener("mouseup", handleOutputHandleMouseUp);
    dragStartPos = null;
    isDraggingConnection = false;
  }

  function handleInputHandleMouseDown(e) {
    e.stopPropagation();
    dragInputStartPos = { x: e.clientX, y: e.clientY };
    isDraggingInputConnection = false;
    window.addEventListener("mousemove", handleInputHandleMouseMove);
    window.addEventListener("mouseup", handleInputHandleMouseUp);
  }

  function handleInputHandleMouseMove(e) {
    if (!dragInputStartPos) return;
    const dx = e.clientX - dragInputStartPos.x;
    const dy = e.clientY - dragInputStartPos.y;
    const distance = Math.sqrt(dx * dx + dy * dy);
    if (!isDraggingInputConnection && distance > 5) {
      isDraggingInputConnection = true;
      const currentBlockElement = blockWrapperElement.querySelector(".layer-block");
      if (!currentBlockElement) return;
      //const currentHeight = currentBlockElement.offsetHeight;
      const currentWidth = currentBlockElement.offsetWidth;
      dispatch("startConnection", {
        toBlockId: block.id,
        startPos: {
          x: block.x + currentWidth / 2,
          y: block.y
        },
        direction: "input"
      });
    }
  }

  function handleInputHandleMouseUp() {
    window.removeEventListener("mousemove", handleInputHandleMouseMove);
    window.removeEventListener("mouseup", handleInputHandleMouseUp);
    dragInputStartPos = null;
    isDraggingInputConnection = false;
  }

  function deleteBlock() {
    // Always use integer for block.id
    const blockId = Number(block.id);
    blocks.update((bs) => bs.filter((b) => b.id !== blockId));
    connections.update((conns) =>
      conns.filter((c) => Number(c.from) !== blockId && Number(c.to) !== blockId)
    );
    selectedBlocks.update((s) => {
      const newSet = new Set(s);
      newSet.delete(blockId);
      return newSet;
    });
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
              if (
                option.type === "number" ||
                (option.type === "text" &&
                  (option.filter === "numbers" ||
                    option.filter === "onlyNumbers" ||
                    option.filter === "numbersAndDot"))
              ) {
                // 빈 문자열일 때는 빈 문자열로 유지 (null로 변환하지 않음)
                finalValue = value === "" ? "" : Number(value);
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

  // 숫자만 입력 가능하도록 필터링
  function filterNumbersOnly(value, min, max, isFocused = false) {
    // null이나 undefined 값 처리
    if (value === null || value === undefined) {
      return "";
    }

    // 문자열로 변환
    const stringValue = String(value);

    // 포커스가 있을 때는 최소값 제한을 적용하지 않음
    if (isFocused && stringValue === "") {
      return "";
    }

    let num = parseInt(stringValue.replace(/[^0-9]/g, ""), 10);
    if (Number.isNaN(num)) {
      num = min ?? 1;
    }

    // 포커스가 없을 때만 최소값 제한 적용
    if (!isFocused) {
      num = Math.min(max ?? num, Math.max(min ?? num, num));
    }

    return num;
  }

  // 영문자만 입력 가능하도록 필터링
  function filterEnglishOnly(value) {
    return value.replace(/[^a-zA-Z]/g, "");
  }

  // 숫자, 소수점
  function filterNumbersAndDot(value, min, max, isFocused = false) {
    // 숫자와 점만 허용, 다른 문자는 모두 제거
    let filteredValue = value.replace(/[^0-9.]/g, "");

    // 점이 여러 개 있는 경우 첫 번째 점만 유지
    const dotIndex = filteredValue.indexOf(".");
    if (dotIndex !== -1) {
      const beforeDot = filteredValue.substring(0, dotIndex);
      const afterDot = filteredValue.substring(dotIndex + 1).replace(/\./g, "");
      filteredValue = beforeDot + "." + afterDot;
    }

    // 빈 문자열이거나 점만 있는 경우 처리
    if (filteredValue === "" || filteredValue === ".") {
      return filteredValue;
    }

    // 점으로 끝나는 경우 (사용자가 입력 중인 상태)
    if (filteredValue.endsWith(".")) {
      return filteredValue;
    }

    let num = parseFloat(filteredValue);
    if (isNaN(num)) {
      return "";
    }

    // 포커스가 없을 때만 최소값, 최대값 제한 적용
    if (!isFocused) {
      num = Math.min(max ?? num, Math.max(min ?? num, num));
    }

    // 정수인 경우 소수점 표시하지 않음 (사용자가 편집하기 쉽게)
    if (Math.floor(num) === num) {
      return String(num);
    }

    return String(num);
  }

  // 숫자, 콤마
  function filterNumbersAndComma(value) {
    return value.replace(/[^0-9,]/g, "");
  }

  // "none" 또는 숫자만 입력 가능하도록 필터링
  function filterNoneNumbersComma(value) {
    const lowerValue = value.toLowerCase();
    // "none" 입력 완성
    if (lowerValue.startsWith("n")) {
      if (lowerValue.startsWith("no")) {
        if (lowerValue.startsWith("non")) {
          if (lowerValue.startsWith("none")) {
            return "none";
          } else {
            return "non";
          }
        } else {
          return "no";
        }
      } else {
        return "n";
      }
    }
    // 사용자가 콤마를 누르면 ,입력 가능
    if (value.includes(",")) {
      return value.replace(/[^0-9,]/g, "");
    } else {
      return value.replace(/[^0-9]/g, "");
    }
  }

  // 영문자와 기호만 입력 가능하도록 필터링
  function filterEnglishAndSymbols(value) {
    return value.replace(/[^a-zA-Z0-9,\-<>]/g, "");
  }

  // 실시간 입력 필터링 처리
  function handleInputFilter(option, event) {
    let value = event.target.value;
    const isFocused = focusedInputId === option.key;

    // 필터 적용
    if (option.filter === "onlyNumbers") {
      value = filterNumbersOnly(value, option.min, option.max, isFocused);
    } else if (option.filter === "onlyEnglish") {
      value = filterEnglishOnly(value);
    } else if (option.filter === "numbersAndDot") {
      value = filterNumbersAndDot(value, option.min, option.max, isFocused);
    } else if (option.filter === "numbersAndComma") {
      value = filterNumbersAndComma(value);
    } else if (option.filter === "noneNumbersComma") {
      value = filterNoneNumbersComma(value);
      // MaxPooling1D에서만 strides 옵션에서 콤마 제거
      if (block.apiData.type === "max_pooling_1d" && option.key === "strides") {
        value = value.replace(/,/g, "");
      }
    } else if (option.filter === "englishAndSymbols") {
      value = filterEnglishAndSymbols(value);
    }

    // 필터링된 값으로 input 업데이트
    event.target.value = value;

    // 옵션 변경 처리
    handleOptionChange(option, event);
  }

  // 포커스 이벤트 처리
  function handleFocus(option) {
    focusedInputId = option.key;
    // 포커스 시작 시 Canvas에 알림
    dispatch("inputFocus", { blockId: block.id, option: option.key });
  }

  // 블러 이벤트 처리 (포커스 해제)
  function handleBlur(option, event) {
    focusedInputId = null;
    // 포커스 종료 시 Canvas에 알림
    dispatch("inputBlur", { blockId: block.id, option: option.key });
    let value = event.target.value;

    // 빈 값이면 최소값으로 설정
    if (value === "" || value === null) {
      if (option.min !== undefined) {
        value = option.min;
        event.target.value = value;
        // 옵션 변경 처리
        handleOptionChange(option, event);
      }
    }

    // 숫자 필터가 있는 경우 최소값/최대값 제한 적용
    if (option.filter === "onlyNumbers") {
      value = filterNumbersOnly(value, option.min, option.max, false);
      event.target.value = value;
      handleOptionChange(option, event);
    } else if (option.filter === "numbersAndDot") {
      value = filterNumbersAndDot(value, option.min, option.max, false);
      event.target.value = value;
      handleOptionChange(option, event);
    } else if (option.type === "number") {
      // 숫자 타입 입력 필드에 대해서도 최소값/최대값 제한 적용
      let num = parseFloat(value);
      if (!isNaN(num)) {
        if (option.min !== undefined) {
          num = Math.max(option.min, num);
        }
        if (option.max !== undefined) {
          num = Math.min(option.max, num);
        }
        event.target.value = num;
        handleOptionChange(option, event);
      }
    }
  }
</script>

<div
  role="presentation"
  bind:this={blockWrapperElement}
  class="block-wrapper"
  class:selected
  class:hasError
  class:isOptimized
  style="left: {block.x}px; top: {block.y}px; position: absolute; z-index: {selected ? 100 : 1};"
  on:mousedown={handleMouseDown}
  data-block-id={block.id}
  data-type={block.apiData.type}
>
  <div
    class="layer-block block"
    class:selected
    class:hasError
    class:isOptimized
    style="background: {block.color};"
  >
    <div class="block-header bg-accent dark:bg-[#343434]">
      {#if block.apiData.type !== "dataset" && block.apiData.type !== "custom_dataset"}
        <button
          class="settings-btn"
          on:click={() => {
            // 설정 버튼 클릭 시 블록을 선택하고 앞으로 나오게 함
            if (!$selectedBlocks.has(Number(block.id))) {
              selectedBlocks.set(new Set([Number(block.id)]));
            }
            isSettingsOpen = !isSettingsOpen;
          }}
          title="블록 설정"
          disabled={block.apiData.type === "flatten"}
        >
          <Settings size={18} />
        </button>
      {/if}
      <div class="block-title">{block.title.replace(/_/g, " ")}</div>
      <DeleteButton on:delete={deleteBlock} />
    </div>
    {#if isSettingsOpen}
      <!-- 오버레이: 설정창이 열릴 때만 블록 아래에 추가 -->
      <div class="settings-handle-overlay"></div>
    {/if}
    {#if isSettingsOpen}
      {#if block.apiData && block.apiData.options.length > 0 && block.title !== "Custom" && block.apiData.type !== "dataset" && block.apiData.type !== "custom_dataset"}
        <div class="settings-panel bg-accent dark:bg-[#343434]">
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
                  min={option.min}
                  max={option.max}
                  on:input={(e) => handleOptionChange(option, e)}
                  on:focus={() => handleFocus(option)}
                  on:blur={(e) => handleBlur(option, e)}
                  step="any"
                />
              {:else}
                <input
                  type="text"
                  id={option.key}
                  value={option.value}
                  min={option.min}
                  on:input={(e) => handleInputFilter(option, e)}
                  on:focus={() => handleFocus(option)}
                  on:blur={(e) => handleBlur(option, e)}
                />
              {/if}
            </div>
          {/each}
        </div>
      {/if}
    {/if}

    {#if block.apiData && block.apiData.type !== "dataset" && block.apiData.type !== "custom_dataset"}
      <div
        role="presentation"
        class="handle input-handle"
        data-block-id={block.id}
        on:mousedown={handleInputHandleMouseDown}
      ></div>
    {/if}

    <div
      role="presentation"
      class="handle output-handle"
      data-block-id={block.id}
      on:mousedown={handleOutputHandleMouseDown}
    ></div>
  </div>
</div>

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
      0 0 100px rgba(231, 76, 60, 0.8),
      0 0 170px rgba(231, 76, 60, 0.4);
    animation: errorGlow 0.5s ease-in-out infinite;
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
    background-color: #ffd1d1;
    border-bottom-color: #e74c3c;
    animation: errorHeaderPulse 1.5s ease-in-out infinite;
  }

  @keyframes errorHeaderPulse {
    0%,
    100% {
      background-color: #ffc7c7;
    }
    50% {
      background-color: #ff9595;
    }
  }

  /* 최적화된 블록 강조 표시 - 뿌옇게 퍼지는 초록색 그림자만 */
  .block-wrapper.isOptimized {
    box-shadow: 0 0 35px rgba(46, 204, 113, 0.99);
    animation: optimizePulse 3s ease-in-out infinite;
  }

  @keyframes optimizePulse {
    0%,
    100% {
      box-shadow: 0 0 25px #6bbd8a;
    }
    50% {
      box-shadow: 0 0 35px #6bbd8a;
    }
  }

  .block-header {
    display: flex;
    align-items: center;
    padding: 10px;
    gap: 8px;
  }
  .settings-btn {
    background: transparent;
    border: none;
    padding: 4px;
    cursor: pointer;
    display: flex;
    align-items: center;
    justify-content: center;
    border-radius: 4px;
    transition:
      background-color 0.2s,
      color 0.2s;
  }
  .settings-btn:disabled {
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
    white-space: nowrap;
    text-align: center;
  }
  .settings-panel {
    padding: 12px 10px;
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
    white-space: nowrap;
  }
  .option-row input,
  .option-row select {
    width: 120px;
    padding: 4px 6px;
    border: 1px solid #ccc;
    border-radius: 4px;
    background: var(--input);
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
    cursor: crosshair;
  }
  .input-handle:hover {
    box-shadow: 0 0 0 3px #2980b933;
    background: #eaf6fb;
  }
  .output-handle {
    bottom: -9px;
    left: 49%;
    transform: translateX(-50%);
    cursor: crosshair;
  }

  /* 카테고리별 색상 지정 */
  :global([data-type="dataset"]),
  :global([data-type="custom_dataset"]) {
    --category-color: #2c3e50;
  }
  :global([data-type="dense"]),
  :global([data-type="activation"]),
  :global([data-type="einsum_dense"]),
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
  :global([data-type="dropout"]),
  :global([data-type="batch_normalization"]) {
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
  :global([data-type="lstm"]),
  :global([data-type="simple_rnn"]) {
    --category-color: #e67e22;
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

  :global(.dark) .option-row input,
  :global(.dark) .option-row select {
    background: #333;
  }
</style>
