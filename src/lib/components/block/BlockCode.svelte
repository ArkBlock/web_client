<script lang="ts">
  import DnDProvider, { useDnD } from "$lib/components/block/DnDProvider.svelte";
  import {
    Background,
    Controls,
    Panel,
    SvelteFlow,
    SvelteFlowProvider,
    useSvelteFlow,
    type Edge,
    type Node
  } from "@xyflow/svelte";
  import type { Snippet } from "svelte";

  import "@xyflow/svelte/dist/style.css";
  import "$lib/assets/styles/svelteflow.css";

  interface Props {
    class?: string;
    topLeftPanel?: Snippet;
  }

  let { class: className, topLeftPanel }: Props = $props();

  let nodes = $state.raw<Node[]>([
    { id: "1", position: { x: 0, y: 0 }, data: { label: "1" } },
    { id: "2", position: { x: 0, y: 100 }, data: { label: "2" } }
  ]);

  let edges = $state.raw<Edge[]>([{ id: "1", source: "1", target: "2" }]);

  const { screenToFlowPosition } = useSvelteFlow();
 
  const type = useDnD();
 
  const onDragOver = (event: DragEvent) => {
    event.preventDefault();
 
    if (event.dataTransfer) {
      event.dataTransfer.dropEffect = 'move';
    }
  };
 
  const onDrop = (event: DragEvent) => {
    event.preventDefault();
 
    if (!type.current) {
      return;
    }
 
    const position = screenToFlowPosition({
      x: event.clientX,
      y: event.clientY,
    });
 
    const newNode = {
      id: `${Math.random()}`,
      type: type.current,
      position,
      data: { label: `${type.current} node` },
      origin: [0.5, 0.0],
    } satisfies Node;
 
    nodes = [...nodes, newNode];
  };
</script>

<SvelteFlowProvider>
  <DnDProvider>
    <SvelteFlow
      class={className}
      bind:nodes
      bind:edges
      fitView
      proOptions={{ hideAttribution: true }}
      ondragover={onDragOver} ondrop={onDrop}
    >
      <Controls position="bottom-right" />
      <Background class="!bg-input" />

      {#if topLeftPanel}
        <Panel class={className} position="top-left">
          {@render topLeftPanel()}
        </Panel>
      {/if}
    </SvelteFlow>
  </DnDProvider>
</SvelteFlowProvider>
