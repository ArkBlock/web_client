<script lang="ts">
  import HeaderLogo from "$lib/components/layout/HeaderLogo.svelte";
  import ThemeToggle from "$lib/components/layout/settings/ThemeToggle.svelte";
  import { Button } from "$lib/components/ui/button/index.js";
  import { LucideMenu } from "@lucide/svelte";

  interface HeaderMenu {
    label: string;
    href: string;
  }

  const menus: HeaderMenu[] = [
    {
      label: "소개",
      href: "/about"
    },
    {
      label: "문서",
      href: "/docs"
    },
    {
      label: "모델",
      href: "/models"
    },
    {
      label: "문의",
      href: "/contact"
    }
  ];
</script>

<header class="bg-muted/60 sticky top-0 z-50 flex w-full justify-center border-b backdrop-blur">
  <div class="container flex h-16 w-full items-center justify-between px-4 md:px-6">
    <div class="flex items-center space-x-2">
      <HeaderLogo href="/" />
    </div>

    <nav class="hidden items-center space-x-6 md:flex">
      {#each menus as menu (menu.href)}
        <a href={menu.href} class="hover:text-primary text-sm font-medium transition-colors">
          {menu.label}
        </a>
      {/each}
    </nav>

    <div class="flex items-center space-x-4">
      <ThemeToggle />

      <Button href="/editor">시작하기</Button>

      <Button variant="ghost" size="sm" class="md:hidden">
        <LucideMenu class="h-5 w-5" />
      </Button>
    </div>
  </div>
</header>
