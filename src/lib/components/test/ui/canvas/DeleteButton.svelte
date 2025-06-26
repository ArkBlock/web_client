<script>
  // @ts-nocheck

  import { createEventDispatcher } from "svelte";

  const dispatch = createEventDispatcher();

  function handleClick(e) {
    e.stopPropagation();
    dispatch("delete");
  }
</script>

<button class="delete-btn" on:mousedown={handleClick} title="블록 삭제">×</button>

<style>
  .delete-btn {
    position: absolute;
    top: -8px;
    right: -8px;
    width: 20px;
    height: 20px;
    background-color: #e74c3c;
    color: white;
    border-radius: 50%;
    display: flex;
    align-items: center;
    justify-content: center;
    font-size: 16px;
    font-weight: bold;
    cursor: pointer;
    transition:
      transform 0.2s,
      background-color 0.2s;
    opacity: 0;
    pointer-events: none;
  }
  :global(.block:hover) .delete-btn {
    opacity: 1;
    pointer-events: all;
  }
  .delete-btn:hover {
    background-color: #c0392b;
    transform: scale(1.1);
  }
</style>
