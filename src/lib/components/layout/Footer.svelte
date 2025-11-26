<script lang="ts">
  import HeaderLogo from "$lib/components/layout/HeaderLogo.svelte";
  import { LucideTwitter, LucideLinkedin, LucideGithub, LucideMail } from "@lucide/svelte";

  interface FooterLinkGroup {
    label: string;
    links: FooterLink[];
  }

  interface FooterLink {
    label: string;
    href: string;
  }

  const links: FooterLinkGroup[] = [
    {
      label: "제품",
      links: [
        {
          label: "모델 편집기",
          href: "/editor"
        },
        {
          label: "학습 도구",
          href: "#"
        },
        {
          label: "배포",
          href: "#"
        },
        {
          label: "템플릿",
          href: "#"
        }
      ]
    },
    {
      label: "리소스",
      links: [
        {
          label: "문서",
          href: "/docs"
        },
        {
          label: "튜토리얼",
          href: "#"
        },
        {
          label: "논문",
          href: "#"
        },
        {
          label: "커뮤니티",
          href: "#"
        }
      ]
    },
    {
      label: "지원",
      links: [
        {
          label: "문의",
          href: "/contact"
        },
        {
          label: "API 문서",
          href: "/docs/api"
        },
        {
          label: "서버 상태",
          href: "#"
        },
        {
          label: "개인정보 이용약관",
          href: "/privacy"
        }
      ]
    }
  ];
</script>

<footer id="contact" class="dark:bg-muted flex w-full justify-center border-t bg-gray-200">
  <div class="container px-4 py-12 md:px-6">
    <div class="grid gap-8 lg:grid-cols-4">
      <div class="space-y-4">
        <div class="flex items-center space-x-2">
          <HeaderLogo />
        </div>
        <p class="text-muted-foreground text-sm">
          AI 모델을 시각적으로 구축 및 훈련하세요. 학습자를 위한 가장 직관적인 AI 모델 편집기입니다.
        </p>

        <div class="flex space-x-4">
          <a href="#x" class="text-muted-foreground hover:text-primary">
            <LucideTwitter class="h-5 w-5" />
          </a>
          <a href="#l" class="text-muted-foreground hover:text-primary">
            <LucideLinkedin class="h-5 w-5" />
          </a>
          <a href="#g" class="text-muted-foreground hover:text-primary">
            <LucideGithub class="h-5 w-5" />
          </a>
          <a href="#m" class="text-muted-foreground hover:text-primary">
            <LucideMail class="h-5 w-5" />
          </a>
        </div>
      </div>

      {#each links as group (group.label)}
        <div class="space-y-4">
          <h4 class="text-sm font-semibold">제품</h4>
          <ul class="space-y-2 text-sm">
            {#each group.links as link (link.label)}
              <li>
                <a href={link.href} class="text-muted-foreground hover:text-primary">
                  {link.label}
                </a>
              </li>
            {/each}
          </ul>
        </div>
      {/each}
    </div>

    <div
      class="text-muted-foreground mt-8 flex justify-center gap-12 border-t pt-8 text-center text-sm"
    >
      <p>대표: 성원빈</p>
      <p>전화번호: 010-2088-3023</p>
      <p>사업자 등록 번호: 452-02-03478</p>
    </div>

    <div class="text-muted-foreground flex justify-center gap-12 pt-4 text-center text-sm">
      <p>이름: 정찬호</p>
      <p>전화번호: 010-2819-6867</p>
      <p>이메일: <a href="mailto:hello@chungchan.dev">hello@chungchan.dev</a></p>
    </div>

    <div class="text-muted-foreground pt-8 text-center text-sm">
      <p>&copy; 2025 ArkBlock(아크블록). All rights reserved.</p>
    </div>
  </div>
</footer>
