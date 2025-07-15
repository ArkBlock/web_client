<script lang="ts">
  import type { PageProps } from "./$types";

  let { data }: PageProps = $props();
</script>

<h1 class="mb-8 text-3xl">테스트 코드 모음</h1>

<ul>
  <li>
    <h3>API 관련 테스트</h3>
    <ul class="pl-4">
      <li><a class="underline" href="/test/api/v1_alpha">New v1</a></li>
      <li><a class="underline" href="/test/api/v2_alpha">New v2</a></li>
      <li><a class="underline" href="/test/api/v3_alpha">New v3</a></li>
      <li><a class="underline" href="/test/api/v6.5">v6.5</a></li>

      <li><a class="underline" href="/test/api/upload">대용량 파일 업로드</a></li>
    </ul>
  </li>

  <li class="mt-8"><a class="underline" href="/test/ui">UI 관련 테스트</a></li>

  <li class="mt-8">
    <a class="underline" href="/test/block">SvelteFlow 블록 코딩 UI 관련 테스트</a>
  </li>
</ul>

<h3 class="mt-12 text-lg">현재 로그인 세션:</h3>
{#if data.authUser}
  <p class="whitespace-pre-wrap">{JSON.stringify(data.authUser, null, 4)}</p>
{:else}
  <p>로그인되지 않았습니다.</p>
{/if}
