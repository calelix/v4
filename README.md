# v4

AI Agent를 활용해 바이브 코딩으로 개발하는 개인 사이트 프로젝트입니다.

이 프로젝트의 목표는 개발 과정에서 어떤 일을 AI에 맡길 수 있고, 언제 사람의 검토가 필요한지 판단할 기준을 세우는 것입니다.

## 기술 스택

- **언어 및 런타임**: TypeScript 7, Node.js 26 LTS
- **프레임워크 및 라이브러리**: Next.js 16 App Router
- **UI 및 스타일**: Base UI, Tailwind CSS 4
- **컴포넌트 개발**: Storybook 11
- **테스트**: Vitest 5, React Testing Library, Playwright
- **블로그**: MDX, Shiki
- **패키지 관리**: pnpm 12.28.0

## 로컬 실행

1. 의존성을 설치합니다.

   ```sh
   pnpm install
   ```

2. 개발 서버를 시작합니다.

   ```sh
   pnpm dev
   ```

3. 브라우저에서 확인합니다.

   - 홈페이지 `http://localhost:3000`

## Storybook

1. Storybook 개발 서버를 시작합니다.

   ```sh
   pnpm storybook
   ```

2. 브라우저에서 확인합니다.

   - Storybook `http://localhost:6006`
