<script>
  import { createEventDispatcher } from "svelte";
  import { X } from "@lucide/svelte";

  const dispatch = createEventDispatcher();

  function closeView() {
    dispatch("close");
  }

  const generatedCode = `
import tensorflow as tf

# ==================================
# 임시 코드 페이지 !1!
# diss a point - justhis
# ==================================

model = tf.keras.Sequential([
    tf.keras.layers.Flatten(input_shape=(28, 28)),
    tf.keras.layers.Dense(128, activation='relu'),
    tf.keras.layers.Dense(10)
])
  `;
</script>

<div class="code-view-container">
  <div class="code-view-header">
    <h2>생성된 코드</h2>
    <button class="close-button" on:click={closeView} title="캔버스로 돌아가기">
      <X size={24} />
    </button>
  </div>
  <div class="code-area">
    <pre><code>{generatedCode}</code></pre>
  </div>
</div>

<style>
  .code-view-container {
    display: flex;
    flex-direction: column;
    width: 100%;
    height: 100vh;
    background-color: #2d3748; /* 어두운 배경색 */
    color: #edf2f7; /* 밝은 글자색 */
  }

  .code-view-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 16px 24px;
    background-color: #1a202c;
    border-bottom: 1px solid #4a5568;
  }

  .code-view-header h2 {
    margin: 0;
    font-size: 20px;
  }

  .close-button {
    background: none;
    border: none;
    color: #a0aec0;
    cursor: pointer;
    padding: 4px;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    transition:
      background-color 0.2s,
      color 0.2s;
  }
  .close-button:hover {
    background-color: #4a5568;
    color: white;
  }

  .code-area {
    flex-grow: 1;
    overflow: auto; /* 코드가 길어지면 스크롤 */
    padding: 24px;
  }

  pre {
    margin: 0;
    font-family: "Courier New", Courier, monospace;
    font-size: 14px;
    white-space: pre-wrap; /* 자동 줄바꿈 */
  }
</style>
