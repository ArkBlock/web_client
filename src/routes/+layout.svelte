<script lang="ts">
  import "$lib/assets/styles/app.css";

  let { children } = $props();
</script>

<main class="flex flex-col">
  {@render children()}
</main>
