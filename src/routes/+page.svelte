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
    LucideTwitter,
    LucideUsers
  } from "@lucide/svelte";
</script>

<header
  class="sticky top-0 z-50 w-full border-b bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/60"
>
  <div class="container flex h-16 items-center justify-between px-4 md:px-6">
    <div class="flex items-center space-x-2">
      <HeaderLogo />
    </div>

    <nav class="hidden items-center space-x-6 md:flex">
      <a href="#features" class="hover:text-primary text-sm font-medium transition-colors">
        소개
      </a>
      <a href="#testimonials" class="hover:text-primary text-sm font-medium transition-colors">
        문서
      </a>
      <a href="#models" class="hover:text-primary text-sm font-medium transition-colors">
        모델
      </a>
      <a href="#contact" class="hover:text-primary text-sm font-medium transition-colors">
        문의
      </a>
    </nav>

    <div class="flex items-center space-x-4">
      <Button>시작하기</Button>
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
          <Button size="lg" class="h-12 px-8">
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
          class="aspect-video overflow-hidden rounded-xl object-cover shadow-2xl"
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
            드래그 앤 드롭으로 레이어를 이동시켜 복잡한 AI 모델을 구축하세요. 코딩이 필요 없습니다. 단순히 노드를 연결하고 매개변수를 시각적으로 설정하면 됩니다.
          </p>
        </div>
        <div class="grid gap-1">
          <div class="flex items-center space-x-3">
            <div class="bg-primary flex h-10 w-10 items-center justify-center rounded-lg">
              <LucideCpu class="h-5 w-5 text-white" />
            </div>
            <h3 class="text-xl font-bold">Smart Training</h3>
          </div>
          <p class="text-muted-foreground">
            Automated hyperparameter tuning, distributed training, and real-time performance
            monitoring to optimize your models.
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
            <h3 class="text-xl font-bold">Model Analytics</h3>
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
        <Badge variant="secondary">Testimonials</Badge>
        <h2 class="text-3xl font-bold tracking-tighter sm:text-5xl">
          Trusted by AI researchers worldwide
        </h2>
        <p
          class="text-muted-foreground max-w-[900px] md:text-xl/relaxed lg:text-base/relaxed xl:text-xl/relaxed"
        >
          See what AI researchers, data scientists, and ML engineers have to say about StreamLine.
        </p>
      </div>
    </div>
    <div class="mx-auto grid max-w-5xl items-center gap-6 py-12 lg:grid-cols-3">
      <Card.Root>
        <Card.Header>
          <div class="flex items-center space-x-1">
            <!-- {[...Array(5)].map((_, i) => (
                    <Star key={i} class="h-4 w-4 fill-yellow-400 text-yellow-400" />
                  ))} -->
          </div>
        </Card.Header>
        <Card.Content>
          <p class="text-muted-foreground">
            "StreamLine has completely transformed how we prototype neural networks. What used to
            take days of coding now takes minutes with the visual editor."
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
            <!-- {[...Array(5)].map((_, i) => (
                    <Star key={i} class="h-4 w-4 fill-yellow-400 text-yellow-400" />
                  ))} -->
          </div>
        </Card.Header>
        <Card.Content>
          <p class="text-muted-foreground">
            "The collaborative features are incredible. Our entire ML team can work on the same
            model simultaneously, and the version control is seamless."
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
            <!-- {[...Array(5)].map((_, i) => (
                    <Star key={i} class="h-4 w-4 fill-yellow-400 text-yellow-400" />
                  ))} -->
          </div>
        </Card.Header>
        <Card.Content>
          <p class="text-muted-foreground">
            "As someone new to deep learning, StreamLine made it possible for me to build and
            understand complex models without getting lost in code."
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
        <Badge variant="secondary">Model Gallery</Badge>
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
          Ready to build the future of AI?
        </h2>
        <p
          class="text-muted-foreground max-w-[600px] md:text-xl/relaxed lg:text-base/relaxed xl:text-xl/relaxed"
        >
          Join thousands of researchers and developers who are already building next-generation AI
          models with StreamLine.
        </p>
      </div>
      <div class="flex flex-col gap-2 min-[400px]:flex-row">
        <Button size="lg" class="h-12 px-8">
          Start Now
          <LucideArrowRight class="ml-2 h-4 w-4" />
        </Button>
        <Button variant="outline" size="lg" class="h-12 bg-transparent px-8">Schedule Demo</Button>
      </div>
      <div class="text-muted-foreground flex items-center space-x-4 text-sm">
        <div class="flex items-center space-x-1">
          <LucideBrain class="text-primary h-4 w-4" />
          <span>Visual model builder</span>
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
          <div class="bg-primary flex h-8 w-8 items-center justify-center rounded-lg">
            <LucideBrain class="h-5 w-5 text-white" />
          </div>
          <span class="text-xl font-bold">StreamLine</span>
        </div>
        <p class="text-muted-foreground text-sm">
          Build, train, and deploy AI models visually. The most intuitive AI model editor for modern
          teams.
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
      <p>&copy; {new Date().getFullYear()} StreamLine. All rights reserved.</p>
    </div>
  </div>
</footer>
