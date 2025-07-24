<script lang="ts">
  import editorPreviewImage from "$lib/assets/images/home/editor-preview.png";
  import HeaderLogo from "$lib/components/layout/HeaderLogo.svelte";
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
    LucideShield,
    LucideStar,
    LucideTwitter,
    LucideUsers
  } from "@lucide/svelte";
</script>

<header
  class="supports-[backdrop-filter]:bg-muted/60 sticky top-0 z-50 w-full border-b bg-white/95 backdrop-blur"
>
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
          <h1 class="text-3xl font-bold tracking-tighter sm:text-5xl xl:text-6xl/none">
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
      <div class="flex items-center justify-center">
        <img
          src={editorPreviewImage}
          alt="편집기 미리보기"
          width={1336}
          height={920}
          class="aspect-video overflow-hidden object-cover shadow-2xl"
        />
      </div>
    </div>
  </div>
</section>

<section id="features" class="bg-muted/50 py-20">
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
            <h3 class="text-xl font-bold">Team Collaboration</h3>
          </div>
          <p class="text-muted-foreground">
            Share models, collaborate on experiments, and manage versions with built-in team
            features and access controls.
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
            Comprehensive metrics, performance tracking, and experiment comparison tools to
            understand your model's behavior.
          </p>
        </div>
      </div>
      <div class="flex items-center justify-center">
        <img
          src="/placeholder.svg?height=400&width=500"
          alt="Features Overview"
          width={500}
          height={400}
          class="aspect-video overflow-hidden rounded-xl object-cover shadow-lg"
        />
      </div>
    </div>
  </div>
</section>

<section id="testimonials" class="py-20">
  <div class="container px-4 md:px-6">
    <div class="flex flex-col items-center justify-center space-y-4 text-center">
      <div class="space-y-2">
        <Badge variant="secondary">후기</Badge>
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
            {#each [...Array(5).keys()] as i (i)}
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
              src="/placeholder.svg?height=40&width=40"
              alt="Dr. Sarah Chen"
              width={40}
              height={40}
              class="rounded-full"
            />
            <div>
              <p class="text-sm font-medium">Dr. Sarah Chen</p>
              <p class="text-muted-foreground text-xs">AI Research Lead, Stanford University</p>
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
            "협업 기능은 정말 놀랍습니다. 우리 머신러닝 팀 전체가 동일한 모델을 동시에 작업할 수
            있으며, 버전 관리도 원활합니다."
          </p>
        </Card.Content>
        <Card.Footer>
          <div class="flex items-center space-x-3">
            <img
              src="/placeholder.svg?height=40&width=40"
              alt="Michael Rodriguez"
              width={40}
              height={40}
              class="rounded-full"
            />
            <div>
              <p class="text-sm font-medium">Michael Rodriguez</p>
              <p class="text-muted-foreground text-xs">Senior ML Engineer, OpenAI</p>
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
            "딥러닝에 처음 접하는 사람으로서, ArkBlock은 코드에 휩쓸리지 않고 복잡한 모델을 구축하고
            이해할 수 있도록 해주었습니다."
          </p>
        </Card.Content>
        <Card.Footer>
          <div class="flex items-center space-x-3">
            <img
              src="/placeholder.svg?height=40&width=40"
              alt="Emily Johnson"
              width={40}
              height={40}
              class="rounded-full"
            />
            <div>
              <p class="text-sm font-medium">Emily Johnson</p>
              <p class="text-muted-foreground text-xs">Data Scientist, Google DeepMind</p>
            </div>
          </div>
        </Card.Footer>
      </Card.Root>
    </div>
  </div>
</section>

<section id="models" class="bg-muted/50 py-20">
  <div class="container px-4 md:px-6">
    <div class="flex flex-col items-center justify-center space-y-4 text-center">
      <div class="space-y-2">
        <Badge variant="secondary">모델 커뮤니티</Badge>
        <h2 class="text-3xl font-bold tracking-tighter sm:text-5xl">Pre-built model templates</h2>
        <p
          class="text-muted-foreground max-w-[900px] md:text-xl/relaxed lg:text-base/relaxed xl:text-xl/relaxed"
        >
          Start with proven architectures and customize them for your specific needs. From computer
          vision to NLP.
        </p>
      </div>
    </div>
    <div class="mx-auto grid max-w-5xl items-center gap-6 py-12 lg:grid-cols-3">
      <Card.Root>
        <Card.Header>
          <Card.Title>ResNet-50</Card.Title>
          <Card.Description>Image classification and computer vision</Card.Description>
        </Card.Header>
        <Card.Content>
          <img
            src="/placeholder.svg?height=200&width=300"
            alt="ResNet-50 Architecture"
            width={300}
            height={200}
            class="w-full rounded-lg"
          />
        </Card.Content>
        <Card.Footer>
          <Button class="w-full bg-transparent" variant="outline">Use Template</Button>
        </Card.Footer>
      </Card.Root>
      <Card.Root>
        <Card.Header>
          <Card.Title>Transformer</Card.Title>
          <Card.Description>Natural language processing and text generation</Card.Description>
        </Card.Header>
        <Card.Content>
          <img
            src="/placeholder.svg?height=200&width=300"
            alt="Transformer Architecture"
            width={300}
            height={200}
            class="w-full rounded-lg"
          />
        </Card.Content>
        <Card.Footer>
          <Button class="w-full bg-transparent" variant="outline">Use Template</Button>
        </Card.Footer>
      </Card.Root>
      <Card.Root>
        <Card.Header>
          <Card.Title>GAN</Card.Title>
          <Card.Description>Generative adversarial networks for image synthesis</Card.Description>
        </Card.Header>
        <Card.Content>
          <img
            src="/placeholder.svg?height=200&width=300"
            alt="GAN Architecture"
            width={300}
            height={200}
            class="w-full rounded-lg"
          />
        </Card.Content>
        <Card.Footer>
          <Button class="w-full bg-transparent" variant="outline">Use Template</Button>
        </Card.Footer>
      </Card.Root>
    </div>
  </div>
</section>

<section class="py-20">
  <div class="container px-4 md:px-6">
    <div class="flex flex-col items-center justify-center space-y-4 text-center">
      <div class="space-y-2">
        <h2 class="text-3xl font-bold tracking-tighter sm:text-5xl">
          AI로 미래를 만들어갈 준비가 되었나요?
        </h2>
        <p
          class="text-muted-foreground max-w-[600px] md:text-xl/relaxed lg:text-base/relaxed xl:text-xl/relaxed"
        >
          Join thousands of researchers and developers who are already building next-generation AI
          models with StreamLine.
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
          <LucideShield class="text-primary h-4 w-4" />
          <span>Enterprise security</span>
        </div>
        <div class="flex items-center space-x-1">
          <LucideUsers class="text-primary h-4 w-4" />
          <span>Team collaboration</span>
        </div>
      </div>
    </div>
  </div>
</section>

<footer id="contact" class="bg-muted/50 border-t">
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
        <h4 class="text-sm font-semibold">Product</h4>
        <ul class="space-y-2 text-sm">
          <li>
            <a href="#/" class="text-muted-foreground hover:text-primary">Model Builder</a>
          </li>
          <li>
            <a href="#/" class="text-muted-foreground hover:text-primary">Training Tools</a>
          </li>
          <li>
            <a href="#/" class="text-muted-foreground hover:text-primary">Deployment</a>
          </li>
          <li>
            <a href="#/" class="text-muted-foreground hover:text-primary">Templates</a>
          </li>
        </ul>
      </div>
      <div class="space-y-4">
        <h4 class="text-sm font-semibold">Resources</h4>
        <ul class="space-y-2 text-sm">
          <li>
            <a href="#/" class="text-muted-foreground hover:text-primary">Documentation</a>
          </li>
          <li>
            <a href="#/" class="text-muted-foreground hover:text-primary">Tutorials</a>
          </li>
          <li>
            <a href="#/" class="text-muted-foreground hover:text-primary">Research Papers</a>
          </li>
          <li>
            <a href="#/" class="text-muted-foreground hover:text-primary">Community</a>
          </li>
        </ul>
      </div>
      <div class="space-y-4">
        <h4 class="text-sm font-semibold">Support</h4>
        <ul class="space-y-2 text-sm">
          <li>
            <a href="#/" class="text-muted-foreground hover:text-primary">Help Center</a>
          </li>
          <li>
            <a href="#/" class="text-muted-foreground hover:text-primary">API Reference</a>
          </li>
          <li>
            <a href="#/" class="text-muted-foreground hover:text-primary">Status</a>
          </li>
          <li>
            <a href="#/" class="text-muted-foreground hover:text-primary">Privacy Policy</a>
          </li>
        </ul>
      </div>
    </div>
    <div class="text-muted-foreground mt-8 border-t pt-8 text-center text-sm">
      <p>&copy; 2025 ArkBlock(아크 블록). All rights reserved.</p>
    </div>
  </div>
</footer>
