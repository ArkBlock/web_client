<script lang="ts">
  import { Background, Controls, SvelteFlow, type Edge, type Node } from "@xyflow/svelte";

  import "@xyflow/svelte/dist/style.css";
  import "$lib/assets/styles/svelteflow.css"

  let nodes = $state.raw<Node[]>([
    { id: "1", position: { x: 0, y: 0 }, data: { label: "1" } },
    { id: "2", position: { x: 0, y: 100 }, data: { label: "2" } }
  ]);

  let edges = $state.raw<Edge[]>([{ id: "1", source: "1", target: "2" }]);
</script>

<SvelteFlow bind:nodes bind:edges fitView proOptions={{ hideAttribution: true }}>
  <Controls position={"bottom-right"} />
  <Background class="!bg-input" />
</SvelteFlow>
