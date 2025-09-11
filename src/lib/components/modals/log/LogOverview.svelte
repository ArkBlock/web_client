<script>
  // @ts-nocheck
  import LogHeader from "$lib/components/modals/log/LogHeader.svelte";
  import LogLayerHistory from "$lib/components/modals/log/LogLayerHistory.svelte";
  import * as Card from "$lib/components/ui/card/index.js";

  export let log = null;
</script>

<Card.Header>
  <Card.Title>
    <LogHeader
      projectName={log?.projectName}
      statusList={[log?.status]}
      isOptimized={log?.isOptimized}
    />
  </Card.Title>
</Card.Header>

<Card.Content class="flex h-full flex-col gap-4">
  <div class="border-border h-[50vh] overflow-y-auto rounded-2xl border-2 p-4">
    <LogLayerHistory layerData={log?.data?.model_summary} />
  </div>

  <p class="text-wrap break-all">{log?.summary}</p>
</Card.Content>
