# bit41-web

비트 고급 41기 1조 프로젝트의 웹 서버입니다.

## 사용법

### 개발 서버

1. [Bun 패키지 관리자](https://bun.sh/)를 설치합니다.

2. 필요한 의존 패키지를 설치합니다.

```sh
bun install
```

3. 개발 서버를 시작합니다.

```sh
bun run dev
```

### 포맷

1. 아래 명령어로 파일을 [Prettier](https://prettier.io/)로 특정 스타일로 코드를 포맷할 수 있습니다.

```sh
bun run format
```

### check 및 lint

1. 아래 명령어로 문법 검사 및 [ESLint](https://eslint.org/)를 수행할 수 있습니다.

```sh
bun run check && bun run lint
```

### 빌드

1. 빌드 명령어를 실행합니다.

```
bun run build
```

2. `build/` 디렉토리에 빌드한 파일이 나옵니다. `bun run index.js` 명령어로 서버를 시작할 수 있습니다.
