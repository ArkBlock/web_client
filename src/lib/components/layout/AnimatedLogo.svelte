<script lang="ts">
  import logoAnimatedImage from "$lib/assets/images/logo-animated.svg?raw";
</script>

<div class="flex items-center gap-8">
  <!-- eslint-disable-next-line svelte/no-at-html-tags -->
  {@html logoAnimatedImage}

  <span
    class="to-foreground animate-[logo-text_6s_ease-out_infinite] bg-gradient-to-l from-transparent via-transparent bg-size-[1000%] bg-clip-text text-6xl font-bold text-transparent"
  >
    ArkBlock
  </span>
</div>

<style>
  :global {
    svg#logo-animated {
      width: 10rem;
      height: 10rem;

      #red {
        animation: logo-red 6s infinite ease-out;
      }

      #yellow {
        animation: logo-yellow 6s infinite ease-out;
      }

      #green {
        animation: logo-green 6s infinite ease-out;
      }

      #blue {
        animation: logo-blue 6s infinite ease-out;
      }
    }

    @keyframes logo-red {
      0%,
      10% {
        transform: translateY(-80rem);
      }

      20% {
        transform: translateY(0);
      }

      0%,
      95% {
        opacity: 100%;
      }

      100% {
        opacity: 0%;
      }
    }

    @keyframes logo-yellow {
      0%,
      20% {
        transform: translateX(-80rem);
      }

      30% {
        transform: translateX(0);
      }

      0%,
      95% {
        opacity: 100%;
      }

      100% {
        opacity: 0%;
      }
    }

    @keyframes logo-green {
      0%,
      30% {
        transform: translateY(80rem);
      }

      40% {
        transform: translateY(0);
      }

      0%,
      95% {
        opacity: 100%;
      }

      100% {
        opacity: 0%;
      }
    }

    @keyframes logo-blue {
      0%,
      40% {
        transform: translateX(80rem);
      }

      50% {
        transform: translateX(0);
      }

      0%,
      95% {
        opacity: 100%;
      }

      100% {
        opacity: 0%;
      }
    }

    @keyframes logo-text {
      0%,
      50% {
        background-position: 100% 50%;
      }

      65% {
        background-position: 0% 50%;
      }

      95% {
        opacity: 100%;
      }

      100% {
        opacity: 0%;
      }
    }
  }
</style>
