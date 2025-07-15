<script lang="ts">
  import { deleteCustomDataset, uploadCustomDataset } from "$lib/api/dataset";
  import { Button } from "$lib/components/ui/button/index.js";
  import * as Card from "$lib/components/ui/card/index.js";
  import { Label } from "$lib/components/ui/label/index.js";
  import { Input } from "$lib/components/ui/input/index.js";
  import { Progress } from "$lib/components/ui/progress/index.js";

  let formName = $state("");
  let formFiles = $state<FileList>();

  let datasetId = $state<string>();
  let progress = $state({
    current: 0,
    size: 0
  });

  const onUploadProgress = (current: number, size: number) => {
    progress.current = current;
    progress.size = size;
  };

  const onFormUpload = async () => {
    if (formFiles?.length != 1) {
      return;
    }

    try {
      const id = await uploadCustomDataset(formName, formFiles[0], onUploadProgress);
      datasetId = id;
    } catch (err: unknown) {
      alert(err);
    }
  };

  const onFormDelete = async () => {
    if (!datasetId) {
      alert("삭제는 ID가 필요합니다.");
      return;
    }

    try {
      await deleteCustomDataset(datasetId);
    } catch (err: unknown) {
      alert(err);
    }
  };
</script>

<div class="flex justify-center">
  <Card.Root class="mt-16 min-w-[30rem]">
    <Card.Header>
      <Card.Title>대용량 파일 업로드 테스트</Card.Title>
      <Card.Description>커스텀 데이터셋 예시</Card.Description>
    </Card.Header>

    <Card.Content>
      <div class="flex flex-col gap-6">
        <p>데이터셋 ID: {datasetId ?? "(없음)"}</p>

        <Progress value={progress.current} max={progress.size} />

        <div class="grid gap-2">
          <Label for="name">이름</Label>
          <Input
            bind:value={formName}
            id="name"
            type="text"
            placeholder="데이터셋 이름"
            required
            min={1}
            max={50}
          />
        </div>

        <div class="grid gap-2">
          <Label for="file">파일 (ZIP 파일)</Label>
          <Input bind:files={formFiles} id="file" type="file" accept="application/zip" required />
        </div>
      </div>
    </Card.Content>

    <Card.Footer class="flex flex-col gap-2">
      <Button class="w-full" onclick={onFormUpload}>업로드</Button>
      <Button variant="destructive" class="w-full" onclick={onFormDelete}>삭제</Button>
    </Card.Footer>
  </Card.Root>
</div>
