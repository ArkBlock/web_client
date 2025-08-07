<script>
  // @ts-nocheck
  import { createEventDispatcher, onMount } from "svelte";
  import { X } from "@lucide/svelte";

  export let epochs = 50;
  export let batchSize = 32;
  export let optimizer = "adam";
  export let learningRate = 0.001;
  export let loss = "sparse_categorical_crossentropy";

  const dispatch = createEventDispatcher();

  // Optimizer 종류
  const optimizerOptions = [
    "sgd",
    "rmsprop",
    "adam",
    "adamw",
    "nadam",
    "adadelta",
    "adamax",
    "muon",
    "lossscaleoptimizer"
  ];

  // Optimizer 표시용 이름
  const optimizerDisplayNames = {
    sgd: "SGD",
    rmsprop: "RMSprop",
    adam: "Adam",
    adamw: "AdamW",
    nadam: "Nadam",
    adadelta: "Adadelta",
    adamax: "Adamax",
    muon: "Muon",
    lossscaleoptimizer: "LossScaleOptimizer"
  };

  // Loss 종류
  const lossOptions = [
    "binary_crossentropy",
    "categorical_crossentropy",
    "sparse_categorical_crossentropy",
    "mean_squared_error",
    "mean_absolute_error",
    "huber_loss",
    "poisson",
    "logcosh"
  ];

  // 내부 상태 관리를 위한 변수
  let localEpochs = epochs;
  let localBatchSize = batchSize;
  let localOptimizer = optimizer;
  let localLearningRate = learningRate;
  let localLoss = loss;

  function handleSave() {
    // 부모에게 변경된 값을 전달
    dispatch("save", {
      epochs: Number(localEpochs),
      batchSize: Number(localBatchSize),
      compile: {
        optimizer: {
          type: localOptimizer,
          learning_rate: Number(localLearningRate)
        },
        loss: localLoss,
        metrics: ["accuracy"]
      }
    });
  }

  function handleClose() {
    dispatch("close");
  }

  // Esc 키를 누르면 모달이 닫히도록 설정
  function handleKeydown(e) {
    if (e.key === "Escape") {
      handleClose();
    }
  }

  // 숫자 이외의 문자 입력 방지 및 최소값 검증
  function onlyNumber(e) {
    if (e.key === "e" || e.key === "E" || e.key === "." || e.key === "-" || e.key === "+") {
      e.preventDefault();
    }
  }

  // 학습률 입력 시 양의 실수만 허용
  function onlyPositiveNumber(e) {
    if (e.key === "e" || e.key === "E" || e.key === "-" || e.key === "+") {
      e.preventDefault();
    }
  }

  // 최소값 검증 함수
  function validateMinValue(value, minValue = 1) {
    return Math.max(Number(value) || minValue, minValue);
  }

  // 양의 실수 검증 함수
  function validatePositiveFloat(value, defaultValue = 0.001) {
    const num = Number(value);
    return num > 0 ? num : defaultValue;
  }

  // 에포크 값 변경 시 최소값 검증
  $: localEpochs = validateMinValue(localEpochs, 1);

  // 배치 사이즈 값 변경 시 최소값 검증
  $: localBatchSize = validateMinValue(localBatchSize, 1);

  // 학습률 값 변경 시 양의 실수 검증
  $: localLearningRate = validatePositiveFloat(localLearningRate, 0.001);

  onMount(() => {
    // 컴포넌트가 마운트될 때 이벤트 리스너 추가
    window.addEventListener("keydown", handleKeydown);
    return () => {
      // 컴포넌트가 파괴될 때 이벤트 리스너 제거
      window.removeEventListener("keydown", handleKeydown);
    };
  });
</script>

<div class="modal-backdrop" role="presentation">
  <div class="modal-content bg-muted" role="presentation" on:click|stopPropagation>
    <div class="modal-header">
      <h3>학습 설정</h3>

      <button class="close-button" on:click={handleClose} title="닫기">
        <X size={24} />
      </button>
    </div>

    <div class="modal-body">
      <div class="form-group">
        <label for="epochs-input">에포크 (Epochs)</label>
        <input
          type="number"
          id="epochs-input"
          bind:value={localEpochs}
          min="1"
          step="1"
          class="form-control"
          on:keydown={onlyNumber}
        />
        <p class="description">전체 데이터셋을 몇 번 반복하여 학습할지 설정합니다.</p>
      </div>

      <div class="form-group">
        <label for="batchsize-input">배치 사이즈 (Batch Size)</label>
        <input
          type="number"
          id="batchsize-input"
          bind:value={localBatchSize}
          min="1"
          step="1"
          class="form-control"
          on:keydown={onlyNumber}
        />
        <p class="description">한 번의 학습 단계(Iteration)에서 사용할 데이터의 개수입니다.</p>
      </div>

      <div class="form-group">
        <label for="optimizer-select">최적화 함수 (Optimizer)</label>
        <select id="optimizer-select" bind:value={localOptimizer} class="form-control">
          {#each optimizerOptions as option (option)}
            <option value={option}>{optimizerDisplayNames[option]}</option>
          {/each}
        </select>
        <p class="description">신경망의 가중치를 업데이트하는 최적화 알고리즘을 선택합니다.</p>
      </div>

      <div class="form-group">
        <label for="learning-rate-input">학습률 (Learning Rate)</label>
        <input
          type="number"
          id="learning-rate-input"
          bind:value={localLearningRate}
          min="0.0001"
          step="0.0001"
          class="form-control"
          on:keydown={onlyPositiveNumber}
        />
        <p class="description">
          학습 과정에서 가중치를 얼마나 크게 업데이트할지 결정하는 값(기본값: 0.001)
        </p>
      </div>

      <div class="form-group">
        <label for="loss-select">손실함수 (Loss Function)</label>
        <select id="loss-select" bind:value={localLoss} class="form-control">
          {#each lossOptions as option (option)}
            <option value={option}>{option}</option>
          {/each}
        </select>
        <p class="description">모델의 예측값과 실제값 간 차이를 측정하는 함수를 선택합니다.</p>
      </div>
    </div>

    <div class="modal-footer">
      <button class="btn btn-secondary" on:click={handleClose}>취소</button>
      <button class="btn btn-primary" on:click={handleSave}>학습하기</button>
    </div>
  </div>
</div>

<style>
  .modal-backdrop {
    position: fixed;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background-color: rgba(0, 0, 0, 0.6);
    display: flex;
    justify-content: center;
    align-items: center;
    z-index: 2500;
  }

  .modal-content {
    border-radius: 12px;
    box-shadow: 0 8px 25px rgba(0, 0, 0, 0.2);
    width: 90%;
    max-width: 450px;
    display: flex;
    flex-direction: column;
    overflow: hidden;
  }

  .modal-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 16px 24px;
    border-bottom: 1px solid var(--border);
  }

  .modal-header h3 {
    margin: 0;
    font-size: 1.25rem;
    font-weight: 600;
    color: var(--text-dark);
  }

  .close-button {
    background: none;
    border: none;
    cursor: pointer;
    color: #a0aec0;
    padding: 4px;
    line-height: 1;
    transition: color 0.2s;
  }
  .close-button:hover {
    color: var(--text-dark);
  }

  .modal-body {
    padding: 24px;
    display: flex;
    flex-direction: column;
    gap: 20px;
  }

  .form-group {
    display: flex;
    flex-direction: column;
  }

  .form-group label {
    font-weight: 600;
    margin-bottom: 8px;
    font-size: 0.95rem;
    color: var(--text-dark);
  }

  .form-control {
    padding: 10px 12px;
    border: 1px solid var(--border);
    border-radius: 6px;
    font-size: 1rem;
    transition:
      border-color 0.2s,
      box-shadow 0.2s;
    background-color: var(--background);
    color: var(--text-dark);
  }

  .form-control:focus {
    outline: none;
    border-color: #3b82f6;
    box-shadow: 0 0 0 3px rgba(59, 130, 246, 0.1);
    background-color: var(--background);
    color: var(--text-dark);
  }

  .form-control:hover {
    border-color: #3b82f6;
    background-color: var(--background);
    color: var(--text-dark);
  }

  select.form-control {
    background-image: url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%236b7280' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='m6 8 4 4 4-4'/%3e%3c/svg%3e");
    background-position: right 8px center;
    background-repeat: no-repeat;
    background-size: 16px;
    padding-right: 40px;
    -webkit-appearance: none;
    -moz-appearance: none;
    appearance: none;
  }

  select.form-control:focus {
    background-image: url("data:image/svg+xml,%3csvg xmlns='http://www.w3.org/2000/svg' fill='none' viewBox='0 0 20 20'%3e%3cpath stroke='%233b82f6' stroke-linecap='round' stroke-linejoin='round' stroke-width='1.5' d='m6 8 4 4 4-4'/%3e%3c/svg%3e");
  }

  /* Select 옵션들의 다크모드 스타일 */
  select.form-control option {
    background-color: var(--background);
    color: var(--text-dark);
  }

  /* Select 드롭다운이 열렸을 때의 스타일 */
  select.form-control:focus option:hover,
  select.form-control:focus option:focus {
    background-color: var(--accent);
    color: var(--text-dark);
  }

  .description {
    font-size: 0.85rem;
    margin: 8px 0 0 0;
    color: var(--text-muted);
  }

  .modal-footer {
    display: flex;
    justify-content: flex-end;
    gap: 12px;
    padding: 16px 24px;
    border-top: 1px solid var(--border);
  }

  .btn {
    padding: 10px 20px;
    border: none;
    border-radius: 6px;
    font-size: 1rem;
    font-weight: 600;
    cursor: pointer;
    transition: all 0.2s;
  }

  .btn-primary {
    background-color: var(--primary);
    color: white;
  }

  .btn-secondary {
    background-color: var(--secondary);
    border: 1px solid var(--border);
  }

  .btn-secondary:hover {
    background-color: var(--muted-foreground);
  }
</style>
