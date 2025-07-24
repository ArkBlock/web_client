<script lang="ts">
  import { page } from "$app/state";

  interface Props {
    title?: string;
    description?: string;
  }

  let {
    title,
    description = "AI 모델을 블록을 조립해서 만드세요! 초보자부터 전문가에게 적합한 강력한 AI 모델 레이어 편집기입니다."
  }: Props = $props();

  let formatTitle = $derived(title ? `${title} - 아크블록` : "아크블록");
  const absoluteUrl = page.url.origin + page.url.pathname;
</script>

<svelte:head>
  <title>{formatTitle}</title>
  <meta name="description" content={description} />

  <meta property="og:url" content={absoluteUrl} />
  <meta property="og:type" content="website" />
  <meta property="og:title" content={formatTitle} />
  <meta property="og:image" content={`${page.url.origin}/assets/images/logo.png`} />
  <meta property="og:image:alt" content="아크블록 (ArkBlock) 로고 이미지입니다." />
  <meta property="og:description" content={description} />
  <meta property="og:site_name" content="아크블록 (ArkBlock)" />
  <meta property="og:locale" content="ko_KR" />

  <meta name="twitter:card" content="summary" />
  <meta name="twitter:url" content={absoluteUrl} />
  <meta name="twitter:title" content={formatTitle} />
  <meta name="twitter:description" content={description} />
  <meta name="twitter:image" content={`${page.url.origin}/assets/images/logo.png`} />
  <meta name="twitter:image:alt" content="아크블록 (ArkBlock) 로고 이미지입니다." />

  <link rel="canonical" href={absoluteUrl} />
</svelte:head>
