<script lang="ts">
  import "$lib/assets/styles/app.css";

  let { children } = $props();
</script>

<svelte:head>
  <title>ArkBlock</title>
</svelte:head>

<main class="flex flex-col">
  {@render children()}
</main>
