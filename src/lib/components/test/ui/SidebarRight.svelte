<script>
  // @ts-nocheck

  let activeTab = "register"; // 'register' 또는 'examples'

  let uploadedFiles = [];

  // [추가] 현재 선택된 파일(등록 또는 예시)의 고유 식별자를 저장할 변수
  let selectedFileIdentifier = null;

  const exampleDatasets = [
    { name: "Iris Dataset", type: "CSV", size: "150 rows" },
    { name: "Titanic Passengers", type: "CSV", size: "891 rows" },
    { name: "MNIST Digits", type: "Image", size: "70,000 images" },
    { name: "Boston Housing", type: "CSV", size: "506 rows" },
    { name: "Wine Quality", type: "CSV", size: "4898 rows" }
  ];

  function handleFileUpload(event) {
    const file = event.target.files[0];
    if (file) {
      const newFile = {
        id: Date.now(),
        name: file.name,
        size: (file.size / 1024).toFixed(2) + " KB"
      };
      uploadedFiles = [...uploadedFiles, newFile];
      event.target.value = "";
    }
  }

  function removeFile(fileId) {
    // 파일을 삭제할 때, 만약 삭제되는 파일이 현재 선택된 파일이라면 선택 상태도 초기화
    if (selectedFileIdentifier === fileId) {
      selectedFileIdentifier = null;
    }
    uploadedFiles = uploadedFiles.filter((f) => f.id !== fileId);
  }

  // [수정] 파일 항목 클릭 시 선택 상태를 업데이트하는 함수
  function handleFileClick(fileId) {
    selectedFileIdentifier = fileId;
    console.log(`Selected registered file ID: ${fileId}`);
  }

  // [수정] 예시 데이터셋 클릭 시 선택 상태를 업데이트하는 함수
  function handleExampleClick(datasetName) {
    selectedFileIdentifier = datasetName;
    console.log(`Selected example dataset: ${datasetName}`);
  }
</script>

<aside
  style="width:250px; background:#f5f6fa; border-left:1px solid #e1e1e1; padding:16px; display: flex; flex-direction: column;"
>
  <div style="display: flex; margin-bottom: 15px;">
    <button
      class="tab-button"
      class:active={activeTab === "register"}
      on:click={() => (activeTab = "register")}
    >
      등록
    </button>
    <button
      class="tab-button"
      class:active={activeTab === "examples"}
      on:click={() => (activeTab = "examples")}
    >
      예시
    </button>
  </div>

  <div class="content-area" style="flex-grow: 1; overflow-y: auto;">
    {#if activeTab === "register"}
      <h4 style="margin-top:0; margin-bottom:15px;">파일 등록</h4>
      <label class="file-upload-label">
        <input type="file" on:change={handleFileUpload} style="display: none;" />
        파일 업로드
      </label>
      <p style="margin-top:15px; font-size:0.9em; color:#666;">CSV, JSON 등 데이터 파일 업로드</p>

      {#if uploadedFiles.length > 0}
        <div class="list-container">
          <!-- svelte-ignore a11y_click_events_have_key_events -->
          {#each uploadedFiles as file (file.id)}
            <!-- [수정] 클릭 이벤트 및 선택 클래스 추가 -->
            <!-- svelte-ignore a11y_click_events_have_key_events -->
            <!-- svelte-ignore a11y_no_static_element_interactions -->
            <div
              class="item uploaded-file-item"
              class:selected={selectedFileIdentifier === file.id}
              on:click={() => handleFileClick(file.id)}
            >
              <div class="file-info">
                <span class="file-name" title={file.name}>{file.name}</span>
                <span class="file-size">{file.size}</span>
              </div>
              <button class="remove-file-btn" on:click|stopPropagation={() => removeFile(file.id)}>
                ×
              </button>
            </div>
          {/each}
        </div>
      {/if}
    {:else if activeTab === "examples"}
      <h4 style="margin-top:0; margin-bottom:15px;">예시 데이터셋</h4>
      <div class="list-container">
        {#each exampleDatasets as dataset (dataset.name)}
          <!-- [수정] 클릭 이벤트 및 선택 클래스 추가 -->
          <!-- svelte-ignore a11y_click_events_have_key_events -->
          <!-- svelte-ignore a11y_no_static_element_interactions -->
          <div
            class="item example-item"
            class:selected={selectedFileIdentifier === dataset.name}
            on:click={() => handleExampleClick(dataset.name)}
          >
            <div style="font-weight:bold;">{dataset.name}</div>
            <div style="font-size:0.85em; color:#888;">{dataset.type}, {dataset.size}</div>
          </div>
        {/each}
      </div>
    {/if}
  </div>
</aside>

<style>
  .tab-button {
    flex: 1;
    padding: 10px 5px;
    border: 1px solid #d1d8e0;
    background: #e9ecef;
    cursor: pointer;
    font-size: 0.95em;
    font-weight: bold;
    color: #495057;
    transition:
      background 0.2s,
      color 0.2s;
  }
  .tab-button:first-child {
    border-top-left-radius: 8px;
    border-bottom-left-radius: 8px;
    margin-right: -1px;
  }
  .tab-button:last-child {
    border-top-right-radius: 8px;
    border-bottom-right-radius: 8px;
  }
  .tab-button.active {
    background: #2980b9;
    color: white;
    border-color: #2980b9;
    z-index: 1;
  }
  .tab-button:hover:not(.active) {
    background: #cfe2f3;
  }

  .file-upload-label {
    display: block;
    width: 100%;
    padding: 12px;
    background-color: #007bff;
    color: white;
    text-align: center;
    border-radius: 8px;
    cursor: pointer;
    font-weight: bold;
    transition: background-color 0.2s;
  }
  .file-upload-label:hover {
    background-color: #0056b3;
  }

  .list-container {
    margin-top: 20px;
    border-top: 1px solid #e1e1e1;
    padding-top: 15px;
  }

  .item {
    background: #fff;
    border: 2px solid #d1d8e0;
    border-radius: 8px;
    padding: 12px;
    margin-bottom: 10px;
    cursor: pointer;
    transition:
      box-shadow 0.2s,
      transform 0.1s,
      border-color 0.2s;
  }
  .item:hover {
    box-shadow: 0 2px 8px rgba(44, 62, 80, 0.1);
    transform: translateY(-2px);
  }

  /* [추가] 선택된 항목의 스타일 */
  .item.selected {
    border-color: #2980b9;
    box-shadow: 0 0 10px rgba(41, 128, 185, 0.4);
    background-color: #eaf5ff;
  }

  .uploaded-file-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 8px 12px;
  }

  .file-info {
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }
  .file-name {
    font-weight: bold;
    font-size: 0.9em;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .file-size {
    font-size: 0.8em;
    color: #888;
  }
  .remove-file-btn {
    width: 20px;
    height: 20px;
    border: none;
    background: #e74c3c;
    color: white;
    border-radius: 50%;
    cursor: pointer;
    font-weight: bold;
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 0;
    margin-left: 10px;
    flex-shrink: 0; /* 버튼 크기가 줄어들지 않도록 */
    transition: background-color 0.2s;
  }
  .remove-file-btn:hover {
    background-color: #c0392b;
  }
</style>
