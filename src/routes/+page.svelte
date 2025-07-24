<script lang="ts">
  import editorPreviewImage from "$lib/assets/images/home/editor-preview.png";
  import trainPreviewImage from "$lib/assets/images/home/train-preview.png";
  import profileLeoImage from "$lib/assets/images/home/profile/leo.jpg";
  import profileMichaelImage from "$lib/assets/images/home/profile/michael.jpg";
  import profileSarahImage from "$lib/assets/images/home/profile/sarah.jpg";
  import modelDenseImage from "$lib/assets/images/home/model/dense.png";
  import HeaderLogo from "$lib/components/layout/HeaderLogo.svelte";
  import ThemeToggle from "$lib/components/layout/settings/ThemeToggle.svelte";
  import { Badge } from "$lib/components/ui/badge/index.js";
  import { Button } from "$lib/components/ui/button/index.js";
  import * as Card from "$lib/components/ui/card/index.js";
  import {
    LucideArrowRight,
    LucideBarChart3,
    LucideBrain,
    LucideCode,
    LucideCpu,
    LucideGithub,
    LucideLayers,
    LucideLinkedin,
    LucideMail,
    LucideMenu,
    LucideStar,
    LucideTwitter,
    LucideUsers
  } from "@lucide/svelte";
</script>

<header class="bg-muted/60 sticky top-0 z-50 flex w-full justify-center border-b backdrop-blur">
  <div class="container flex h-16 w-full items-center justify-between px-4 md:px-6">
    <div class="flex items-center space-x-2">
      <HeaderLogo href="/" />
    </div>

    <nav class="hidden items-center space-x-6 md:flex">
      <a href="/about" class="hover:text-primary text-sm font-medium transition-colors">소개</a>
      <a href="/docs" class="hover:text-primary text-sm font-medium transition-colors">문서</a>
      <a href="/models" class="hover:text-primary text-sm font-medium transition-colors">모델</a>
      <a href="/contact" class="hover:text-primary text-sm font-medium transition-colors">문의</a>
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

<section class="py-20 md:py-32">
  <div class="container px-4 md:px-6">
    <div class="grid gap-6 lg:grid-cols-[1fr_400px] lg:gap-12 xl:grid-cols-[1fr_600px]">
      <div class="flex flex-col justify-center space-y-4">
        <div class="space-y-2">
          <h1 class="text-3xl font-bold tracking-tighter break-keep sm:text-5xl xl:text-6xl/none">
            AI 모델을 블록을 조립해서 만드세요!
          </h1>
          <p class="text-muted-foreground max-w-[600px] md:text-xl">
            AI를 만들고 싶지만, 파이썬 코드 작성이 어려우신 분, AI 학습자에게 적극 추천합니다.
          </p>
        </div>
        <div class="flex flex-col gap-2 min-[400px]:flex-row">
          <Button size="lg" class="h-12 px-8" href="/editor">
            지금 시작하기
            <LucideArrowRight class="ml-2 h-4 w-4" />
          </Button>
        </div>
        <div class="text-muted-foreground flex items-center space-x-4 text-sm">
          <div class="flex items-center space-x-1">
            <LucideBrain class="text-primary h-4 w-4" />
            <span>시각적인 AI 레이어 편집기</span>
          </div>
          <div class="flex items-center space-x-1">
            <LucideCode class="text-primary h-4 w-4" />
            <span>Keras 파이썬 코드로 변환</span>
          </div>
        </div>
      </div>
      <div>
        <div
          class="relative mx-auto h-[182px] max-w-[301px] rounded-t-xl border-[8px] border-gray-800 bg-gray-800 md:h-[304px] md:max-w-[512px] dark:border-gray-800"
        >
          <div class="h-[166px] overflow-hidden rounded-lg bg-white md:h-[278px] dark:bg-gray-800">
            <img
              src={editorPreviewImage}
              class="h-[166px] w-full rounded-lg md:h-[278px] dark:hidden"
              alt="라이트 모드 편집기 미리보기"
            />
            <img
              src={editorPreviewImage}
              class="hidden h-[166px] w-full rounded-lg md:h-[278px] dark:block"
              alt="다크 모드 편집기 미리보기"
            />
          </div>
        </div>
        <div
          class="relative mx-auto h-[17px] max-w-[351px] rounded-t-sm rounded-b-xl bg-gray-900 md:h-[21px] md:max-w-[597px] dark:bg-gray-700"
        >
          <div
            class="absolute top-0 left-1/2 h-[5px] w-[56px] -translate-x-1/2 rounded-b-xl bg-gray-800 md:h-[8px] md:w-[96px]"
          ></div>
        </div>
      </div>
    </div>
  </div>
</section>

<section id="features" class="bg-muted/80 rounded-2xl py-20">
  <div class="container px-4 md:px-6">
    <div class="flex flex-col items-center justify-center space-y-4 text-center">
      <div class="space-y-2">
        <Badge variant="secondary">기능</Badge>
        <h2 class="text-3xl font-bold tracking-tighter sm:text-5xl">
          AI 모델을 블록으로 만들어 보세요!
        </h2>
        <p
          class="text-muted-foreground max-w-[900px] md:text-xl/relaxed lg:text-base/relaxed xl:text-xl/relaxed"
        >
          초보자부터 전문가에게 적합한 강력한 AI 모델 레이어 편집기입니다.
        </p>
      </div>
    </div>
    <div class="mx-auto grid max-w-5xl items-center gap-6 py-12 lg:grid-cols-2 lg:gap-12">
      <div class="grid gap-6">
        <div class="grid gap-1">
          <div class="flex items-center space-x-3">
            <div class="bg-primary flex h-10 w-10 items-center justify-center rounded-lg">
              <LucideLayers class="h-5 w-5 text-white" />
            </div>
            <h3 class="text-xl font-bold">시각적인 모델 편집</h3>
          </div>
          <p class="text-muted-foreground">
            드래그 앤 드롭으로 레이어를 이동시켜 복잡한 AI 모델을 구축하세요. 코딩이 필요 없습니다.
            단순히 노드를 연결하고 매개변수를 시각적으로 설정하면 됩니다. 드래그 앤 드롭으로
            레이어를 이동시켜 복잡한 AI 모델을 구축하세요. 코딩이 필요 없습니다. 단순히 노드를
            연결하고 매개변수를 시각적으로 설정하면 됩니다.
          </p>
        </div>
        <div class="grid gap-1">
          <div class="flex items-center space-x-3">
            <div class="bg-primary flex h-10 w-10 items-center justify-center rounded-lg">
              <LucideCpu class="h-5 w-5 text-white" />
            </div>
            <h3 class="text-xl font-bold">스마트한 최적화</h3>
          </div>
          <p class="text-muted-foreground">
            자동화된 하이퍼파라미터 조정, 분산 훈련, 및 실시간 성능 모니터링을 통해 모델을
            최적화합니다.
          </p>
        </div>
        <div class="grid gap-1">
          <div class="flex items-center space-x-3">
            <div class="bg-primary flex h-10 w-10 items-center justify-center rounded-lg">
              <LucideUsers class="h-5 w-5 text-white" />
            </div>
            <h3 class="text-xl font-bold">코드 변환</h3>
          </div>
          <p class="text-muted-foreground">
            시각적인 레이어 편집기로 수정할 때, 실시간으로 변환된 파이썬 코드를 볼 수 있습니다.
          </p>
        </div>
        <div class="grid gap-1">
          <div class="flex items-center space-x-3">
            <div class="bg-primary flex h-10 w-10 items-center justify-center rounded-lg">
              <LucideBarChart3 class="h-5 w-5 text-white" />
            </div>
            <h3 class="text-xl font-bold">모델 분석</h3>
          </div>
          <p class="text-muted-foreground">
            모델의 동작을 이해하기 위한 종합적인 지표, 성능 추적 도구 및 실험 비교 도구입니다.
          </p>
        </div>
      </div>
      <div class="flex items-center justify-center">
        <img
          src={trainPreviewImage}
          alt="학습 미리보기"
          class="aspect-video overflow-hidden rounded-xl border-4 border-gray-400 object-cover shadow-xl"
        />
      </div>
    </div>
  </div>
</section>

<section id="testimonials" class="py-20">
  <div class="container px-4 md:px-6">
    <div class="flex flex-col items-center justify-center space-y-4 text-center">
      <div class="space-y-2">
        <Badge variant="secondary">고객 후기</Badge>
        <h2 class="text-3xl font-bold tracking-tighter sm:text-5xl">
          전세계 AI 연구자들로부터 신뢰받고 있습니다.
        </h2>
        <p
          class="text-muted-foreground max-w-[900px] md:text-xl/relaxed lg:text-base/relaxed xl:text-xl/relaxed"
        >
          AI 연구자, 데이터 과학자, 및 머신러닝 엔지니어들이 ArkBlock에 대해 어떻게 말하는지 확인해
          보세요.
        </p>
      </div>
    </div>
    <div class="mx-auto grid max-w-5xl items-center gap-6 py-12 lg:grid-cols-3">
      <Card.Root>
        <Card.Header>
          <div class="flex items-center space-x-1">
            {#each [...Array(4).keys()] as i (i)}
              <LucideStar class="h-4 w-4 fill-yellow-400 text-yellow-400" />
            {/each}
          </div>
        </Card.Header>
        <Card.Content>
          <p class="text-muted-foreground">
            "ArkBlock은 신경망 프로토타이핑 방식을 완전히 혁신했습니다. 과거에는 며칠이 걸리던 코딩
            작업이 시각적 편집기를 사용하면 이제 몇 분 만에 완료할 수 있습니다."
          </p>
        </Card.Content>
        <Card.Footer>
          <div class="flex items-center space-x-3">
            <img
              src={profileSarahImage}
              alt="Sarah Chan 박사"
              width={40}
              height={40}
              class="rounded-full"
            />
            <div>
              <p class="text-sm font-medium">Sarah Chan 박사</p>
              <p class="text-muted-foreground text-xs">AI 연구 책임자, NIT</p>
            </div>
          </div>
        </Card.Footer>
      </Card.Root>
      <Card.Root>
        <Card.Header>
          <div class="flex items-center space-x-1">
            {#each [...Array(5).keys()] as i (i)}
              <LucideStar class="h-4 w-4 fill-yellow-400 text-yellow-400" />
            {/each}
          </div>
        </Card.Header>
        <Card.Content>
          <p class="text-muted-foreground">
            "파이썬 코드 변환 기능은 정말 놀랍습니다. 우리 머신러닝 팀 전체가 모델을 동시에 작업할
            수 있으며, 통합도 원활합니다."
          </p>
        </Card.Content>
        <Card.Footer>
          <div class="flex items-center space-x-3">
            <img
              src={profileMichaelImage}
              alt="Michael Rodrick"
              width={40}
              height={40}
              class="rounded-full"
            />
            <div>
              <p class="text-sm font-medium">Michael Rodrick</p>
              <p class="text-muted-foreground text-xs">시니어 머신러닝 엔지니어, CloseAI</p>
            </div>
          </div>
        </Card.Footer>
      </Card.Root>
      <Card.Root>
        <Card.Header>
          <div class="flex items-center space-x-1">
            {#each [...Array(4).keys()] as i (i)}
              <LucideStar class="h-4 w-4 fill-yellow-400 text-yellow-400" />
            {/each}
          </div>
        </Card.Header>
        <Card.Content>
          <p class="text-muted-foreground">
            "딥러닝에 처음 접하는 사람으로서, ArkBlock은 코드에 휩쓸리지 않고 복잡한 모델을 구축하고
            이해할 수 있도록 해주었습니다."
          </p>
        </Card.Content>
        <Card.Footer>
          <div class="flex items-center space-x-3">
            <img
              src={profileLeoImage}
              alt="Leo Jonson"
              width={40}
              height={40}
              class="rounded-full"
            />
            <div>
              <p class="text-sm font-medium">Leo Jonson</p>
              <p class="text-muted-foreground text-xs">데이터 과학자, 고글 라이트마인드</p>
            </div>
          </div>
        </Card.Footer>
      </Card.Root>
    </div>
  </div>
</section>

<section id="models" class="bg-muted/80 rounded-2xl py-20">
  <div class="container px-4 md:px-6">
    <div class="flex flex-col items-center justify-center space-y-4 text-center">
      <div class="space-y-2">
        <Badge variant="secondary">모델 커뮤니티</Badge>
        <h2 class="text-3xl font-bold tracking-tighter sm:text-5xl">사전 구축된 모델 템플릿</h2>
        <p
          class="text-muted-foreground max-w-[900px] md:text-xl/relaxed lg:text-base/relaxed xl:text-xl/relaxed"
        >
          검증된 아키텍처를 기반으로 시작하고, 특정 요구사항에 맞게 맞춤화하세요. 컴퓨터 비전부터
          자연어 처리(NLP)까지!
        </p>
      </div>
    </div>
    <div class="mx-auto grid max-w-5xl items-center gap-6 py-12 lg:grid-cols-3">
      <Card.Root>
        <Card.Header>
          <Card.Title>ResNet-50</Card.Title>
          <Card.Description>이미지 분류 및 컴퓨터 비전</Card.Description>
        </Card.Header>
        <Card.Content>
          <img
            src={modelDenseImage}
            alt="ResNet-50 Architecture"
            width={600}
            height={400}
            class="aspect-video w-full rounded-lg"
          />
        </Card.Content>
        <Card.Footer>
          <Button class="w-full bg-transparent" variant="outline" href="/editor?template=resnet-50">
            사용하기
          </Button>
        </Card.Footer>
      </Card.Root>
      <Card.Root>
        <Card.Header>
          <Card.Title>트랜스포머</Card.Title>
          <Card.Description>자연어 처리 및 텍스트 생성</Card.Description>
        </Card.Header>
        <Card.Content>
          <img
            src={modelDenseImage}
            alt="Transformer Architecture"
            width={600}
            height={400}
            class="aspect-video w-full rounded-lg"
          />
        </Card.Content>
        <Card.Footer>
          <Button
            class="w-full bg-transparent"
            variant="outline"
            href="/editor?template=transformer">사용하기</Button
          >
        </Card.Footer>
      </Card.Root>
      <Card.Root>
        <Card.Header>
          <Card.Title>GAN</Card.Title>
          <Card.Description>이미지 합성을 위한 생성적 적대 네트워크</Card.Description>
        </Card.Header>
        <Card.Content>
          <img
            src={modelDenseImage}
            alt="GAN Architecture"
            width={600}
            height={400}
            class="aspect-video w-full rounded-lg"
          />
        </Card.Content>
        <Card.Footer>
          <Button class="w-full bg-transparent" variant="outline" href="/editor?template=gan">
            사용하기
          </Button>
        </Card.Footer>
      </Card.Root>
    </div>
  </div>
</section>

<section class="py-20">
  <div class="container px-4 md:px-6">
    <div class="flex flex-col items-center justify-center space-y-4 text-center">
      <div class="flex flex-col items-center space-y-2">
        <h2 class="text-3xl font-bold tracking-tighter sm:text-5xl">
          AI로 미래를 만들어갈 준비가 되었나요?
        </h2>
        <p
          class="text-muted-foreground max-w-[600px] text-center md:text-xl/relaxed lg:text-base/relaxed xl:text-xl/relaxed"
        >
          수천 명의 연구자와 개발자들이 이미 ArkBlock을 사용하여 차세대 AI 모델을 개발하고 있습니다.
          함께 참여하세요!
        </p>
      </div>
      <div class="flex flex-col gap-2 min-[400px]:flex-row">
        <Button size="lg" class="h-12 px-8" href="/editor">
          지금 시작하기
          <LucideArrowRight class="ml-2 h-4 w-4" />
        </Button>
      </div>
      <div class="text-muted-foreground flex items-center space-x-4 text-sm">
        <div class="flex items-center space-x-1">
          <LucideBrain class="text-primary h-4 w-4" />
          <span>시각적인 레이어 편집</span>
        </div>
        <div class="flex items-center space-x-1">
          <LucideCode class="text-primary h-4 w-4" />
          <span>Keras 파이썬 코드로 변환</span>
        </div>
        <div class="flex items-center space-x-1">
          <LucideUsers class="text-primary h-4 w-4" />
          <span>모델 커뮤니티</span>
        </div>
      </div>
    </div>
  </div>
</section>

<footer id="contact" class="bg-muted flex w-full justify-center border-t">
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
      <div class="space-y-4">
        <h4 class="text-sm font-semibold">제품</h4>
        <ul class="space-y-2 text-sm">
          <li>
            <a href="/editor" class="text-muted-foreground hover:text-primary">모델 편집기</a>
          </li>
          <li>
            <a href="#/" class="text-muted-foreground hover:text-primary">학습 도구</a>
          </li>
          <li>
            <a href="#/" class="text-muted-foreground hover:text-primary">배포</a>
          </li>
          <li>
            <a href="#/" class="text-muted-foreground hover:text-primary">템플릿</a>
          </li>
        </ul>
      </div>
      <div class="space-y-4">
        <h4 class="text-sm font-semibold">리소스</h4>
        <ul class="space-y-2 text-sm">
          <li>
            <a href="/docs" class="text-muted-foreground hover:text-primary">문서</a>
          </li>
          <li>
            <a href="#/" class="text-muted-foreground hover:text-primary">튜토리얼</a>
          </li>
          <li>
            <a href="#/" class="text-muted-foreground hover:text-primary">논문</a>
          </li>
          <li>
            <a href="#/" class="text-muted-foreground hover:text-primary">커뮤니티</a>
          </li>
        </ul>
      </div>
      <div class="space-y-4">
        <h4 class="text-sm font-semibold">지원</h4>
        <ul class="space-y-2 text-sm">
          <li>
            <a href="/contact" class="text-muted-foreground hover:text-primary">문의</a>
          </li>
          <li>
            <a href="/docs/api" class="text-muted-foreground hover:text-primary">API 문서</a>
          </li>
          <li>
            <a href="#/" class="text-muted-foreground hover:text-primary">서버 상태</a>
          </li>
          <li>
            <a href="/privacy" class="text-muted-foreground hover:text-primary">개인정보 이용약관</a
            >
          </li>
        </ul>
      </div>
    </div>
    <div class="text-muted-foreground mt-8 border-t pt-8 text-center text-sm">
      <p>&copy; 2025 ArkBlock(아크 블록). All rights reserved.</p>
    </div>
  </div>
</footer>
