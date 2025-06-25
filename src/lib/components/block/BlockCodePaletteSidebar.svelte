<script lang="ts">
  import { useDnD } from "$lib/components/block/DnDProvider.svelte";
  import * as Sidebar from "$lib/components/ui/sidebar/index.js";
  import { cn } from "$lib/utils";

  const layerBlocks = [
    {
      type: "dense",
      label: "Dense"
    }
  ];

  const type = useDnD();

  const onDragStart = (event: DragEvent, blockType: string) => {
    if (!event.dataTransfer) {
      return null;
    }

    type.current = blockType;

    event.dataTransfer.effectAllowed = "move";
  };
</script>

<Sidebar.Root variant="inset">
  <Sidebar.Header />

  <Sidebar.Content>
    <Sidebar.Group>
      <Sidebar.GroupLabel class="mb-4 text-lg">레이어</Sidebar.GroupLabel>
      <Sidebar.GroupContent>
        <Sidebar.Menu>
          {#each layerBlocks as block (block.type)}
            <Sidebar.MenuItem>
              <Sidebar.MenuButton>
                {#snippet child({ props })}
                  <div
                    draggable={true}
                    on:dragstart={(event) => onDragStart(event, block.type)}
                    {...props}
                    class={cn(props.class as string, "border-2 border-black bg-[#ddd] px-12 py-8")}
                  >
                    {block.label}
                  </div>
                {/snippet}
              </Sidebar.MenuButton>
            </Sidebar.MenuItem>
          {/each}
        </Sidebar.Menu>
      </Sidebar.GroupContent>
    </Sidebar.Group>
  </Sidebar.Content>

  <Sidebar.Footer />
</Sidebar.Root>
