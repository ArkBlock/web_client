<script>
  // @ts-nocheck
  import { Button } from "$lib/components/ui/button/index.js";
  import { onMount } from "svelte";
  import BlockDetailModal from "$lib/components/modals/BlockDetailModal.svelte";
  import {
    Database,
    ChartSpline,
    Cpu,
    Layers,
    Network,
    Shuffle,
    Upload,
    X,
    Blocks,
    Repeat
  } from "@lucide/svelte";
  import NameInputModal from "$lib/components/modals/NameInputModal.svelte";
  import UploadProgressModal from "../modals/UploadProgressModal.svelte";
  import ConfirmationModal from "$lib/components/modals/ConfirmationModal.svelte";
  import { uploadCustomDataset, deleteCustomDataset, getCustomDatasets } from "$lib/api/dataset";
  import { browser } from "$app/environment";
  import Cookies from "js-cookie";
  import { getModelById } from "$lib/api/model";
  import { availableBlocks } from "$lib/constants/blocks.js";

  // 카테고리 목록 정의
  const mainCategories = [
    { name: "데이터셋", icon: Database, color: "#2c3e50" },
    { name: "회귀", icon: ChartSpline, color: "#16a085" },
    { name: "합성곱", icon: Cpu, color: "#2980b9" },
    { name: "풀링", icon: Layers, color: "#8e44ad" },
    { name: "정규화", icon: Network, color: "#e74c3c" },
    { name: "변환", icon: Shuffle, color: "#f39c12" },
    { name: "순환", icon: Repeat, color: "#e67e22" },
    { name: "모델", icon: Blocks, color: "#2ecc71" }
  ];

  // 모달 상태를 관리하는 객체
  let detailModalState = {
    show: false,
    blockInfo: null,
    x: 0,
    y: 0
  };

  let searchTerm = "";

  export let sidebarOpen;

  export let isPanelOpen = !!sidebarOpen;
  export let selectedMainCategory = sidebarOpen ?? null;

  export let models = [];

  // 파일 업로드 관련 변수
  let uploadedFiles = [];
  let fileInput;
  let nameInputModalOpen = false;
  let nameInputDefault = "";
  let pendingUploadFile = null;
  let uploadModalOpen = false;
  let uploadProgress = { current: 0, size: 0 };
  let uploadError = "";
  let uploadAbortController = null;

  // 삭제 확인 모달 상태
  let deleteModalOpen = false;
  let pendingDeleteBlock = null;

  export let isLoggedIn = false;

  let modelBlocks = [];
  let modelDataMap = {};

  // 빈 검색창 목록 되돌아가기 관련 변수
  let lastSelectedCategory = selectedMainCategory;

  // 언더바를 띄어쓰기로 변환하는 함수
  function formatBlockTitle(title) {
    return title.replace(/_/g, " ");
  }

  try {
    modelBlocks = models.map((model) => ({
      id: model.id,
      title: model.name ?? "이름 없는 모델",
      description: model.description ?? "",
      type: "model",
      modelId: model.id
    }));
  } catch (err) {
    console.error("모델 목록 불러오기 실패:", err);
  }

  // 페이지 로드 시 사용자의 업로드된 데이터셋들을 불러오기
  onMount(async () => {
    if (isLoggedIn) {
      try {
        const datasets = await getCustomDatasets();

        const uploadedBlocks = datasets
          .filter((dataset) => dataset.is_uploaded)
          .map((dataset) => ({
            title: formatBlockTitle(dataset.name),
            type: "custom_dataset",
            apiDataTemplate: {
              type: "custom_dataset",
              custom_id: dataset.id,
              options: [
                {
                  key: "fileInfo",
                  label: "Uploaded File",
                  type: "file",
                  value: {
                    name: dataset.name,
                    size: 0, // 서버에서 제공하지 않는 정보
                    content: null
                  }
                }
              ],
              image_size: dataset.image_size
            },
            details: {
              description: `업로드된 파일: ${dataset.name}`,
              usage: "모델의 가장 처음에 위치하여 데이터를 제공합니다.",
              parameters: [{ name: "파일명", explanation: dataset.name }]
            },
            category: "dataset",
            isUploadedFile: true,
            datasetId: dataset.id // dataset.id를 사용해야 함 (name이 아님)
          }));

        uploadedFiles = uploadedBlocks;
      } catch {
        // 에러 무시
      }
    }

    // 모델 상세 데이터 미리 받아서 map에 저장
    Promise.all(models.map((m) => getModelById(m.id))).then((r) =>
      r.forEach((m) => (modelDataMap[m.id] = m))
    );
  });

  $: if (searchTerm.trim() !== "") {
    isPanelOpen = true;
    selectedMainCategory = null;
  } else {
    // 검색창이 비어질 때, 마지막으로 선택한 카테고리로 복귀귀
    if (lastSelectedCategory) {
      selectedMainCategory = lastSelectedCategory;
    }
  }

  // 블록-카테고리 매핑
  const categoryMap = {
    // 데이터셋
    MNIST: "데이터셋",
    CIFAR10: "데이터셋",
    CIFAR100: "데이터셋",
    Fashion_MNIST: "데이터셋",

    // 기반
    Dense: "회귀",
    Activation: "회귀",
    EinsumDense: "회귀",
    Embedding: "회귀",
    Masking: "회귀",

    // 합성곱
    Conv1D: "합성곱",
    Conv2D: "합성곱",
    Conv3D: "합성곱",
    SeparableConv1D: "합성곱",
    SeparableConv2D: "합성곱",
    DepthwiseConv1D: "합성곱",
    DepthwiseConv2D: "합성곱",
    Conv1DTranspose: "합성곱",
    Conv2DTranspose: "합성곱",
    Conv3DTranspose: "합성곱",

    // 풀링
    MaxPooling1D: "풀링",
    MaxPooling2D: "풀링",
    MaxPooling3D: "풀링",
    AveragePooling1D: "풀링",
    AveragePooling2D: "풀링",
    AveragePooling3D: "풀링",
    GlobalMaxPooling1D: "풀링",
    GlobalMaxPooling2D: "풀링",
    GlobalMaxPooling3D: "풀링",
    GlobalAveragePooling1D: "풀링",
    GlobalAveragePooling2D: "풀링",
    GlobalAveragePooling3D: "풀링",

    // 정규화
    Dropout: "정규화",
    BatchNormalization: "정규화",

    // 변환
    Reshape: "변환",
    Flatten: "변환",
    RepeatVector: "변환",
    Permute: "변환",
    Cropping1D: "변환",
    Cropping2D: "변환",
    Cropping3D: "변환",
    UpSampling1D: "변환",
    UpSampling2D: "변환",
    UpSampling3D: "변환",
    ZeroPadding1D: "변환",
    ZeroPadding2D: "변환",
    ZeroPadding3D: "변환",

    //순환
    LSTM: "순환",
    SimpleRNN: "순환"
  };

  function handleCategoryClick(categoryName) {
    lastSelectedCategory = categoryName;
    if (isPanelOpen && selectedMainCategory === categoryName) {
      isPanelOpen = false;
      selectedMainCategory = null;

      if (browser) {
        Cookies.remove("editor.sidebar_open");
      }
    } else {
      selectedMainCategory = categoryName;
      isPanelOpen = true;
      searchTerm = "";

      if (browser) {
        Cookies.set("editor.sidebar_open", selectedMainCategory);
      }
    }
  }

  $: filteredBlocks = availableBlocks.filter((block) => {
    const isSearching = searchTerm.trim() !== "";
    if (isSearching) {
      return block.title.toLowerCase().includes(searchTerm.trim().toLowerCase());
    } else {
      if (!isPanelOpen) return false;
      const myCategory = categoryMap[block.title];
      return myCategory === selectedMainCategory;
    }
  });

  // 업로드된 파일 블록과 기본 블록을 합쳐서 표시
  $: allBlocks =
    selectedMainCategory === "데이터셋"
      ? [...filteredBlocks, ...uploadedFiles]
      : selectedMainCategory === "모델"
        ? modelBlocks
        : filteredBlocks;

  function handleDragStart(e, blockInfo) {
    const dragData = {
      title: blockInfo.title,
      category: blockInfo.category,
      apiDataTemplate: JSON.parse(JSON.stringify(blockInfo.apiDataTemplate)),
      disabled: blockInfo.disabled
    };
    e.dataTransfer.setData("application/json", JSON.stringify(dragData));
    e.dataTransfer.effectAllowed = "copy";
  }

  // BlockDetailModal 열기 함수에서 색상 추출
  function openDetailModal(event, blockInfo) {
    event.preventDefault();
    event.stopPropagation();
    const rect = event.currentTarget.getBoundingClientRect();

    // 모달 크기 (고정값)
    const modalWidth = 350;
    const modalHeight = 400; // 실제 최대 높이로 여유있게

    // 화면 크기
    const screenWidth = window.innerWidth;
    const screenHeight = window.innerHeight;

    // 기본 위치 (버튼 오른쪽)
    let x = rect.right + 10;
    let y = rect.top;

    // 오른쪽으로 넘어가는 경우 왼쪽에 표시
    if (x + modalWidth > screenWidth - 20) {
      x = rect.left - modalWidth - 10;
    }

    // 아래로 넘어가는 경우 위에 표시
    if (y + modalHeight > screenHeight - 20) {
      y = screenHeight - modalHeight - 20;
    }

    // 위로도 넘어가는 경우 최소값으로 조정
    if (y < 20) {
      y = 20;
    }

    // 왼쪽으로도 넘어가는 경우 최소값으로 조정
    if (x < 20) {
      x = 20;
    }

    // 사이드바가 열려있을 때 사이드바 영역을 피해서 표시
    if (isPanelOpen && x < 400) {
      x = 420; // 사이드바 너비 + 여백
    }

    // 카테고리 색상 추출 (모델 카테고리도 정확히 처리)
    let categoryName = blockInfo.category || (blockInfo.modelId ? "모델" : "");
    let color = mainCategories.find((c) => c.name === categoryName)?.color || "#2980b9";
    detailModalState = {
      show: true,
      blockInfo: blockInfo,
      x: x,
      y: y,
      color: color
    };
  }

  function closeDetailModal() {
    detailModalState = { ...detailModalState, show: false };
  }

  // 파일 업로드 처리 함수
  function handleFileUpload(event) {
    const file = event.target.files[0];
    if (!file) return;

    // zip 파일만 허용
    if (!file.name.toLowerCase().endsWith(".zip")) {
      alert("ZIP 파일만 업로드 가능합니다.");
      return;
    }

    // 모달로 이름 입력 받기 준비
    nameInputDefault = file.name.replace(/\.zip$/i, "");
    pendingUploadFile = file;
    nameInputModalOpen = true;
    if (fileInput) fileInput.value = "";
  }

  // 파일명 중복 체크 및 번호 추가 함수
  function generateUniqueFileName(baseName) {
    let fileName = baseName;
    let counter = 1;

    // 현재 업로드된 파일들과 비교
    while (uploadedFiles.some((f) => f.title === fileName)) {
      fileName = `${baseName}(${counter})`;
      counter++;
    }

    return fileName;
  }

  async function startFileUploadWithModal(name, file) {
    uploadModalOpen = true;
    uploadProgress = { current: 0, size: 0 };
    uploadError = "";

    // 새로운 AbortController 생성
    uploadAbortController = new AbortController();

    // 고유한 파일명 생성
    const uniqueName = generateUniqueFileName(name);

    try {
      const datasetId = await uploadCustomDataset(
        uniqueName,
        file,
        (current, size) => {
          uploadProgress = { current, size };
        },
        uploadAbortController
      );

      // 업로드 성공 시 블록 추가
      const newFileBlock = {
        title: uniqueName,
        type: "custom_dataset",
        apiDataTemplate: {
          type: "custom_dataset",
          custom_id: datasetId,
          options: [
            {
              key: "fileInfo",
              label: "Uploaded File",
              type: "file",
              value: {
                name: file.name,
                size: file.size,
                content: null
              }
            }
          ]
        },
        details: {
          description: `업로드된 파일: ${file.name}`,
          usage: "모델의 가장 처음에 위치하여 데이터를 제공합니다.",
          parameters: [{ name: "파일명", explanation: file.name }]
        },
        category: "dataset",
        isUploadedFile: true,
        datasetId: datasetId
      };

      uploadedFiles = [...uploadedFiles, newFileBlock];
      uploadModalOpen = false;
      uploadAbortController = null;

      // 이러면 안 돼요... (3)
      window.location.href = "/editor";
    } catch (err) {
      if (err.message === "Upload cancelled") {
        uploadError = "업로드가 취소되었습니다.";
      } else {
        uploadError = err?.message || "업로드 실패";
      }
    }
  }

  function handleNameInputConfirm(event) {
    const customName = event.detail.name;
    if (!customName || !customName.trim() || !pendingUploadFile) {
      nameInputModalOpen = false;
      pendingUploadFile = null;
      return;
    }
    const file = pendingUploadFile;
    nameInputModalOpen = false;
    pendingUploadFile = null;
    startFileUploadWithModal(customName.trim(), file);
  }
  function handleNameInputCancel() {
    nameInputModalOpen = false;
    pendingUploadFile = null;
  }

  function handleUploadCancel() {
    if (uploadAbortController) {
      uploadAbortController.abort();
      uploadAbortController = null;
    }
    uploadModalOpen = false;
    uploadError = "";
    uploadProgress = { current: 0, size: 0 };
  }

  // 파일 업로드 버튼 클릭 처리
  function triggerFileUpload() {
    if (fileInput) {
      fileInput.click();
    }
  }

  function showDeleteConfirmation(blockInfo) {
    pendingDeleteBlock = blockInfo;
    deleteModalOpen = true;
  }

  // 서버에서 업로드된 데이터셋 다시 로드
  async function reloadUploadedDatasets() {
    if (isLoggedIn) {
      try {
        const datasets = await getCustomDatasets();

        const uploadedBlocks = datasets
          .filter((dataset) => dataset.is_uploaded)
          .map((dataset) => ({
            title: formatBlockTitle(dataset.name),
            type: "custom_dataset",
            apiDataTemplate: {
              type: "custom_dataset",
              custom_id: dataset.id,
              options: [
                {
                  key: "fileInfo",
                  label: "Uploaded File",
                  type: "file",
                  value: {
                    name: dataset.name,
                    size: 0,
                    content: null
                  }
                }
              ]
            },
            details: {
              description: `업로드된 파일: ${dataset.name}`,
              usage: "모델의 가장 처음에 위치하여 데이터를 제공합니다.",
              parameters: [{ name: "파일명", explanation: dataset.name }]
            },
            category: "dataset",
            isUploadedFile: true,
            datasetId: dataset.id
          }));

        uploadedFiles = uploadedBlocks;
      } catch (error) {
        console.error("Failed to reload datasets:", error);
      }
    }
  }

  async function confirmDelete() {
    if (!pendingDeleteBlock) return;

    const fileToDelete = uploadedFiles.find((f) => f.datasetId === pendingDeleteBlock.datasetId);

    if (fileToDelete && fileToDelete.datasetId) {
      try {
        await deleteCustomDataset(fileToDelete.datasetId);
        // 서버 삭제 성공 후 서버에서 데이터 다시 로드
        await reloadUploadedDatasets();
        console.log(`Dataset ${fileToDelete.datasetId} deleted successfully`);
      } catch (error) {
        console.error("Failed to delete dataset:", error);
        alert("데이터셋 삭제에 실패했습니다. 다시 시도해주세요.");
        return;
      }
    } else {
      // datasetId가 없는 경우 로컬에서만 삭제 (title로 비교)
      uploadedFiles = uploadedFiles.filter((f) => f.title !== pendingDeleteBlock.title);
    }

    // 모달 닫기
    deleteModalOpen = false;
    pendingDeleteBlock = null;
  }

  function cancelDelete() {
    deleteModalOpen = false;
    pendingDeleteBlock = null;
  }

  function handleModelDragStart(e, modelBlock) {
    // dragstart는 동기여야 하므로, 미리 받아둔 데이터 사용
    const modelData = modelDataMap[modelBlock.modelId];
    if (!modelData) {
      alert("모델 정보를 불러오지 못했습니다.");
      return;
    }
    const dragData = {
      type: "model",
      modelId: modelBlock.modelId,
      modelData: modelData.data
    };
    e.dataTransfer.setData("application/json", JSON.stringify(dragData));
    e.dataTransfer.effectAllowed = "copy";
  }

  let modalRef;

  function handleWindowClick(e) {
    if (detailModalState.show && modalRef && !modalRef.contains(e.target)) {
      closeDetailModal();
    }
  }

  $: if (browser && detailModalState.show) {
    window.addEventListener("mousedown", handleWindowClick);
  } else if (browser) {
    window.removeEventListener("mousedown", handleWindowClick);
  }
</script>

<div
  role="presentation"
  class="sidebar bg-sidebar border-r-sidebar-border border-r-2"
  class:open={isPanelOpen}
>
  <div class="category-nav bg-sidebar border-r-sidebar-border border-r-2">
    {#each mainCategories as category (category.name)}
      <button
        class="nav-button hover:bg-primary hover:text-white"
        class:bg-primary={selectedMainCategory === category.name}
        class:text-white={selectedMainCategory === category.name}
        on:click={() => handleCategoryClick(category.name)}
        title={category.name}
      >
        <svelte:component this={category.icon} size={24} />
        <span class="nav-label">{category.name}</span>
      </button>
    {/each}
  </div>

  {#if isPanelOpen}
    <div class="main-content">
      <div class="main-header">
        <h3 class="category-title">
          {#if searchTerm.trim() !== ""}
            검색 결과
          {:else}
            {selectedMainCategory}
          {/if}
        </h3>
      </div>

      <div class="search-container">
        <input
          type="text"
          placeholder="블록 검색"
          bind:value={searchTerm}
          class="search-input bg-input focus:border-primary border-2"
        />
      </div>

      {#if selectedMainCategory === "데이터셋"}
        <div class="upload-container">
          <Button class="w-full" disabled={!isLoggedIn} onclick={triggerFileUpload}>
            <Upload />
            파일 업로드
          </Button>

          {#if isLoggedIn}
            <input
              bind:this={fileInput}
              type="file"
              accept="application/zip"
              on:change={handleFileUpload}
              style="display: none;"
            />
          {/if}
        </div>
      {/if}

      <div class="block-list-container">
        {#each allBlocks as blockInfo, index (blockInfo.title + "_" + index + "_" + (blockInfo.datasetId || blockInfo.modelId || blockInfo.type))}
          {#if selectedMainCategory === "모델"}
            <div
              role="presentation"
              class="block-item bg-accent border-border border-2"
              draggable="true"
              on:dragstart={(e) => handleModelDragStart(e, blockInfo)}
              style="--block-color: #2ecc71"
            >
              <div class="block-item-title-wrapper">
                <div class="block-title">{blockInfo.title}</div>
              </div>
              <button
                class="help-button bg-border border-muted-foreground border-1"
                on:click={(e) => openDetailModal(e, blockInfo)}
              >
                ?
              </button>
            </div>
          {:else}
            <div
              role="presentation"
              class="block-item bg-accent border-border border-2 {blockInfo.disabled
                ? 'disabled-block'
                : ''}"
              draggable="true"
              on:dragstart={(e) => handleDragStart(e, blockInfo)}
              style="--block-color: {mainCategories.find(
                (c) =>
                  c.name === categoryMap[blockInfo.title] ||
                  (blockInfo.isUploadedFile && c.name === '데이터셋')
              )?.color || '#7f8c8d'}"
            >
              <div class="block-item-title-wrapper">
                <div class="block-title">{formatBlockTitle(blockInfo.title)}</div>
              </div>
              {#if blockInfo.isUploadedFile}
                <button
                  class="delete-block-btn"
                  title="삭제"
                  on:click={() => showDeleteConfirmation(blockInfo)}><X /></button
                >
              {:else}
                <button
                  class="help-button bg-border border-muted-foreground border-1"
                  on:click={(e) => openDetailModal(e, blockInfo)}
                >
                  ?
                </button>
              {/if}
            </div>
          {/if}
        {/each}
      </div>
    </div>
  {/if}
</div>

{#if detailModalState.show}
  <BlockDetailModal
    modalDivRef={(el) => (modalRef = el)}
    blockInfo={detailModalState.blockInfo}
    x={detailModalState.x}
    y={detailModalState.y}
    categoryColor={detailModalState.color}
    on:close={closeDetailModal}
  />
{/if}

<NameInputModal
  open={nameInputModalOpen}
  defaultValue={nameInputDefault}
  on:confirm={handleNameInputConfirm}
  on:cancel={handleNameInputCancel}
/>

<UploadProgressModal
  open={uploadModalOpen}
  progress={uploadProgress}
  error={uploadError}
  on:cancel={handleUploadCancel}
/>

<ConfirmationModal
  title="데이터셋 삭제"
  message="정말 이 데이터셋을 삭제하시겠습니까? 이 작업은 되돌릴 수 없습니다."
  on:confirm={confirmDelete}
  on:cancel={cancelDelete}
  open={deleteModalOpen}
/>

<style>
  .sidebar {
    width: 80px;
    height: 100%;
    display: flex;
    transition: width 0.3s ease-in-out;
    position: relative;
    z-index: 100;
  }
  .sidebar.open {
    width: 405px;
    min-width: unset;
  }
  .category-nav {
    width: 90px;
    padding: 16px 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 4px;
    flex-shrink: 0;
  }
  .nav-button {
    width: 75px;
    height: 80px;
    border-radius: 12px;
    border: none;
    cursor: pointer;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
    gap: 5px;
    transition: all 0.2s;
  }
  .nav-label {
    font-size: 13px;
    font-weight: 530;
    margin-top: 2px;
  }
  /* 사이드바 사이즈 조정 */
  .main-content {
    flex-grow: 1;
    display: flex;
    flex-direction: column;
    align-items: stretch;
    padding: 1rem;
    gap: 1rem;
    overflow: hidden;
    width: auto;
  }
  .category-title {
    font-size: 1.4rem;
    font-weight: 600;
    margin: 0;
  }
  .search-container {
    position: relative;
  }
  .search-input {
    width: 100%;
    box-sizing: border-box;
    padding: 10px 16px;
    border-radius: 8px;
    font-size: 1rem;
  }
  .search-input:focus {
    outline: none;
  }
  .upload-container {
    margin-bottom: 8px;
  }
  .block-list-container {
    flex-grow: 1;
    overflow-y: auto;
    padding-right: 0.5rem;
    padding-top: 4px;
    max-width: 100%;
  }
  .block-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    border-left: 5px solid var(--block-color);
    border-radius: 8px;
    padding: 12px 16px;
    cursor: grab;
    transition: all 0.2s ease-in-out;
    margin-bottom: 12px;
    gap: 8px;
  }
  .block-item:hover {
    border-color: var(--block-color);
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.08);
    transform: translateY(-2px);
  }
  .block-item-title-wrapper {
    flex: 1 1 auto;
    min-width: 0;
  }
  .block-title {
    font-weight: 600;
    font-size: 0.94rem;
    word-break: break-word;
    white-space: normal;
  }
  .help-button {
    width: 24px;
    height: 24px;
    border-radius: 50%;
    font-weight: bold;
    font-size: 0.9rem;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: all 0.2s;
    flex-shrink: 0;
    margin-left: 8px;
  }
  .delete-block-btn {
    width: 20px;
    height: 20px;
    border-radius: 50%;
    border: 1px solid #e57373;
    background-color: #fff0f0;
    color: #e74c3c;
    font-weight: bold;
    font-size: 1.1rem;
    display: flex;
    align-items: center;
    justify-content: center;
    cursor: pointer;
    transition: all 0.2s;
    flex-shrink: 0;
    margin-left: 8px;
  }
  .delete-block-btn:hover {
    background-color: #ffeaea;
    border-color: #e74c3c;
    color: #c0392b;
  }

  /* 비활성화된 블록 스타일 */
  .disabled-block {
    opacity: 0.5;
    filter: grayscale(0.8);
    cursor: not-allowed;
    position: relative;
  }

  .disabled-block::after {
    content: "구현중인 블록입니다!";
    position: absolute;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
    background-color: rgba(0, 0, 0, 0.8);
    color: white;
    padding: 4px 4px;
    border-radius: 4px;
    font-size: 0.75rem;
    font-weight: 600;
    z-index: 10;
    opacity: 0;
    transition: opacity 0.2s;
  }

  .disabled-block:hover::after {
    opacity: 1;
  }

  .disabled-block:hover {
    transform: none;
    box-shadow: none;
  }
</style>
