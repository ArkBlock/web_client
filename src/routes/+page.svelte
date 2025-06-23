<script lang="ts">
  import { Button } from "$lib/components/ui/button/index.js";
  import { onMount } from "svelte";
  import { browser } from "$app/environment";

  export const ssr = false;
  //export const csr = false;

  let message = '';
  let connected = false;

  onMount(() => {
    if (browser) {
      let socket = new WebSocket("wss://www-dev.bit41.net/ws/train"); 

      socket.addEventListener('open', () => {
        connected = true;
        console.log('WebSocket connected');
      });

      socket.addEventListener('message', (event) => {
        message = event.data;
        console.log('Received message:', message);
      });

      socket.addEventListener('close', () => {
        connected = false;
        console.log('WebSocket closed');
      });

      socket.addEventListener('error', (error) => {
        console.error('WebSocket error:', error);
      });
    }
  });
  // const sendMessage = () => {
  //   if (socket && socket.readyState === WebSocket.OPEN) {
  //     socket.send(text);
  //   }
  // };

  // svelte에서 웹소켓 예제 - 수정중
  //document.addEventListener('DOMContentLoaded', onSockLoaded);

  // function onSockLoaded() {
  //     const button_sock = document.getElementById('button_sock');

  //     button_sock.addEventListener("click", connectSock);
  // }

  // function connectSock() {
  //     const socket = new WebSocket("wss://www-dev.bit41.net:3000/ws/run");

  //     try{
  //         socket.onopen = () => {
  //             console.log("소켓 연결 테스트");
  //         };
  //     }
  //     catch(err) {
  //         console.error(err);
  //     }
  // }

  // function sock_open() {
  //     try{
  //         socket.onopen = function(e) {  //커넥션 생성 코드
  //             alert("[open] 커넥션이 만들어졌습니다.");
  //             alert("데이터를 서버에 전송해봅시다.");
  //             socket.send("My name is Bora");
  //         };

  //         socket.onmessage = function(event) {  // 메세지 전송 코드
  //             alert(`[message] 서버로부터 전송받은 데이터: ${event.data}`);
  //         };

  //     }
  //     catch(err) {
  //         socket.onerror = function(err) {  //에러 코드
  //             alert(`[error] ${err.message}`);
  //         };
  //     }
  // }
</script>

<!--web socket client 예제 -->
{#if connected}
  <p>Connected to WebSocket server</p>
  <p>Last message: {message}</p>
  <!-- <button on:click={() => sendMessage('Hello from SvelteKit!')}>Send Message</button> -->
{:else}
  <p>Connecting to WebSocket server...</p>
{/if}

<h1 class="text-red-500">환영합니다!</h1>

<Button>버튼 테스트</Button>
