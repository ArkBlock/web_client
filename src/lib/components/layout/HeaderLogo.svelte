<script lang="ts">
  import logoImage from "$lib/assets/images/logo.svg";

  interface Props {
    href?: string;
  }

  let { href = "/editor" }: Props = $props();
</script>

<a
  class="flex items-center gap-2 px-2 transition-transform duration-50 hover:scale-105 active:scale-100"
  {href}
>
  <img class="size-10 select-none" src={logoImage} alt="로고" width="50" height="50" />
  <span class="text-xl font-bold max-sm:hidden">ArkBlock</span>
</a>
