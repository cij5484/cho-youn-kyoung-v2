# 두 줄 사이 / 소리의 풍경 — 1단계 작업 계획

2026-12-23 · 설계 승인: 사용자 "설계대로 시작해봐". 1단계(생김새와 하위 페이지)만 다룬다.

**목표:** 두 장면의 생김새를 Lab에서 완성하고, 하위 페이지의 군더더기를 걷어낸다.
**설계:** [STRINGS-LANDSCAPE-DESIGN.md](STRINGS-LANDSCAPE-DESIGN.md). 만드는 사람은 두 문서를 함께 읽는다.
**도구:** three 0.185.1 `WebGLRenderer`, GLSL3, React 19, TypeScript 6, `node --test`. 새 라이브러리 없음.

## 공통 규칙

- 꼭짓점 10만 이하, 그리기 호출 50 이하, 이미지 2048px 이하. 자체 코드는 압축 후 줄 15KB, 산 12KB 이하.
- 1440×900에서 한 프레임 8ms 이하. 390×844, CPU 4배 느리게에서 초당 55프레임 이상.
- 멈춰 있으면 그리지 않는다. 화면 밖·다른 탭에서는 0.
- 새 글자는 설계 문서의 목록에 있는 것만. Lab 조작 단추는 예외지만 짧게 쓴다.
- 자기 파일만 고친다. `package.json`, `tsconfig.*`, `eslint.config.js`, `vite.*.config.ts`, `src/gl/`, `docs/`는 통합 담당만 고친다.
- HOME 04(`src/home/SelectedWorks.tsx`, `works-motion.ts`와 그 CSS), Hero, Haegeum, `CLASSIC` 저장소는 건드리지 않는다.
- 커밋, 푸시, 배포를 하지 않는다.

> 2026-12-23 이후 산은 그림 장면으로 바뀌었다. 아래 `terrain.ts`와 `ink.webp`는 없어졌고 `compose.ts`, `scenes.ts`, `ink-<음반>.webp`가 대신한다. 지금 규칙은 설계 6절이다.

## 특히 조심할 입력

1. 창 크기를 재생 중에 바꾸거나 휴대폰을 돌릴 때: 장면이 비거나 찌그러지지 않는다. (작업 1, 2)
2. 3D가 도중에 꺼질 때: 검은 화면이 아니라 글자와 바탕이 남는다. (작업 1, 2)
3. 아주 짧은 곡(다스름 1분대)과 아주 긴 곡(상령산 13분대): 산의 폭과 시작 화면이 모두 그럴듯하다. (작업 2)
4. HOME이 아닌 페이지에서 재생을 시작·정지·빠르게 반복할 때: 재생 막대 밖에 선이 남지 않는다. (작업 3)
5. `/about/#about-career`로 바로 들어오거나 글자를 200%로 키울 때: 약력이 보이고 가로로 넘치지 않는다. (작업 3)

## 작업 0 — 공용 장면 틀 (끝남)

`src/gl/stage.ts`, `tests/gl-stage.test.ts`.

- `createStage(host, build): Stage` — host 안에 캔버스 하나를 만든다. `build(renderer)`는 `StageScene`을 돌려준다.
- `StageScene { frame(dt, now): boolean; resize(width, height, ratio): void; dispose(): void }`. `frame`은 아직 움직이면 `true`.
- `Stage { request(): void; destroy(): void }`. `host.dataset.state`는 `ready` 또는 `fallback`.

## 작업 1 — 줄의 생김새

**파일:** 만들기 `src/strings/scene.ts` `shaders.ts` `response.ts` `bowing.ts`, `labs/strings/index.html` `main.ts` `lab.css`, `tests/strings-response.test.ts`.
출발점은 `.cache/sketches/strings/`.

**내보내는 것**

- `scene.ts`: `createStringsScene(renderer: WebGLRenderer, framing: 'entry' | 'listen'): StringsScene`,
  `StringsScene extends StageScene { set(state: Partial<StringsState>): void }`,
  `StringsState { light: number; energy: number; bowTravel: number; played: 'inner' | 'outer' | null }`. `light`는 0 쉼, 1 재생.
- `response.ts`: `envelopeWidth(position: number, energy: number): number` — 줄 위의 위치(0..1)와 소리 크기(0..1)에서 흐린 폭.
- `bowing.ts`: `bowing: readonly { time: number; string: 'inner' | 'outer'; direction: 1 | -1 }[]` — 임시 값이라고 적는다.

**단계**

- [x] 실패하는 테스트: `envelopeWidth(0, 1) === 0`, `envelopeWidth(1, 1) === 0`, `envelopeWidth(.5, 0) === 0`, 가운데가 가장 넓고 좌우 대칭, 소리가 클수록 넓고 상한이 있음. `bowing`은 시각 오름차순, 0..18초 안.
- [x] 시안의 장면을 `createStage` 위로 옮긴다. 전역 `window` 크기 대신 `resize` 값을 쓴다. 포인터와 재생 연결은 2단계에서 한다.
- [x] 줄: 데스크톱 화면 너비의 6% 이하, 휴대폰 12% 이하. 실제 사진을 보고 꼬임·광택·털을 맞춘다.
- [x] 떨림: 겹쳐 그리기를 없애고 `envelopeWidth`로 흐린 폭 하나를 그린다.
- [x] 활털 끝 얼룩과 앞줄 뭉개짐을 없앤다.
- [x] 두 구도 `entry`(줄 전체가 서 있는 거리), `listen`(활이 닿는 곳). 쉼과 재생 빛. 1440×900, 1920×1080, 820×1180, 390×844.
- [x] 글자는 장면이 아니라 HTML로 놓는다. 활과 줄이 글자를 가리지 않는다.
- [x] 공통 규칙의 수치를 재서 적는다.

## 작업 2 — 산의 생김새, 29곡

**파일:** 만들기 `scripts/audio/pack-landscape.mjs`, `src/landscape/scene.ts` `shaders.ts` `terrain.ts` `data.ts`, `src/landscape/data/{hanbeomsu,jiyounghee,pyeongjo,yeongsan}.json`,
`src/landscape/assets/{ink,hanji}.webp`와 `manifest.json`, `labs/landscape/index.html` `main.ts` `lab.css`, `tests/landscape-data.test.ts`. 출발점은 `.cache/sketches/landscape/`.

**내보내는 것**

- `pack-landscape.mjs`: `packTrack(features): PackedTrack`, `packAlbum(folder): Promise<PackedAlbum>`. 직접 실행하면 네 파일을 다시 쓴다.
- `data.ts`: `PackedAlbum { version: 'landscape/1'; hz: 5; tracks: PackedTrack[] }`,
  `PackedTrack { trackId: string; sourceSha256: string; duration: number; pulse: number; energy: string; onsets: string; flux: string; phrase: string }` (base64 8비트),
  `loadLandscape(slug: string): Promise<PackedAlbum | null>`.
- `terrain.ts`: `trackChannels(track): Float32Array[]`, `openingWindow(track): { start: number; seconds: number }` — 처음 화면에 보일 구간. 3D 없이 계산만.
- `scene.ts`: `createLandscapeScene(renderer: WebGLRenderer, album: PackedAlbum): LandscapeScene`,
  `LandscapeScene extends StageScene { show(track: number, seconds: number, immediate?: boolean): void }`.

**단계**

- [x] 실패하는 테스트: 29곡 모두 있음, `trackId`와 `sourceSha256`이 원본 분석과 같음, 저장된 파일이 `packAlbum` 결과와 같음, 길이는 `ceil(duration × 5)`,
  음반 파일마다 압축 후 60KB 이하, 같은 곡을 두 번 계산하면 같은 값, `openingWindow` 안의 평균 높이가 0.25 이상.
- [x] 자료를 만들고 테스트를 통과시킨다.
- [x] 장면을 `createStage` 위로 옮기고 꼭짓점을 10만 이하로 줄인다.
- [x] 붓 자국과 한지 이미지를 재료로 쓴다. 둘을 합쳐 300KB 이하. `manifest.json`에 생성 이미지라고 적는다.
- [x] 정악은 길고 낮은 능선과 넓은 여백, 산조는 장단이 빠를수록 가파르고 가깝게. 네 음반 29곡을 한 장에 늘어놓고 비교한다.
- [x] 1440×900, 1920×1080, 820×1180, 390×844에서 글자 자리(데스크톱 왼쪽, 휴대폰 아래)를 비워 둔다.
- [x] 공통 규칙의 수치를 재서 적는다.

## 작업 3 — 하위 페이지 정리

**파일:** 고치기 `src/album-detail/AlbumDetail.tsx`, `src/performance-detail/PerformanceDetail.tsx`, `src/works/candidates/AtmosphericDepth.tsx`, `src/audio/AudioSignature.tsx`,
`src/about/AboutPrototype.tsx` `about-motion.ts` `about.css`, `src/contact/ContactPrototype.tsx` `contact.css`, `tests/audio-signature-contract.test.ts`.
지우기 `AlbumSignaturePair.tsx` `album-signature.css` `WorksSignaturePair.tsx` `works-signature-pair.css`와 이것만 쓰던 속성·CSS.

**단계**

- [x] 선 두 종류를 지우고, 이제 아무도 안 쓰는 `data-*`와 함수도 지운다.
- [x] `AudioSignature`: `signatureAudioHandoff.getPagePair()`에 두 점이 있으면 지금 그대로. 없으면 재생 막대 안에서 바로 나타나고 그 안에서 사라진다. 막대 밖 픽셀은 0.
- [x] About: 클릭으로 열리는 단계를 없앤다. 데스크톱은 스크롤이 기존 펼침 움직임을 움직이고, 이어서 약력이 나온다. 휴대폰은 고정 화면 없이 사진 다음에 글. `펼치기` 삭제. 사진은 언제나 크게 보기.
- [x] Contact: 큰 영어 세 줄과 그 움직임을 지운다. 이메일이 화면에서 가장 크다. 휴대폰은 `@` 뒤에서만 줄바꿈.
- [x] 1440·390에서 전후 화면, 가로 넘침 0, 페이지 오류 0, 키보드로 모든 단추에 닿음.

## 통합

- [x] 타입, 린트, `test:scenes`, 바뀐 부분 테스트, 실제 빌드.
- [x] 다른 눈으로 변경 전체 검토. 고칠 것 고치기.
- [x] 화면을 사용자에게 보여 주고 멈춘다. 2단계는 사용자가 보고 정한다.

## 2단계 — 움직임과 속도

사용자가 1단계 화면을 보고 "2단계 시작"이라고 했다. 되돌리기 기록은 `.cache/checkpoints/stage2-before/`.

- [x] 줄: 분석 자료의 시각만으로 떨림·활·카메라를 정한다. 활을 바꿀 때와 큰 소리에 송진. 지나가거나 누르면 튕긴다. 멈추면 그리기도 멈춘다.
- [x] 산: 재생 시각을 따라 흐른다. 곡 바꾸기 1.8초. 시작한 곡만 옆으로 끌린다. 위아래 스크롤은 막지 않는다. 돌아오면 바로 지금 위치.
- [x] 8절 기준을 쟀다. 한지·붓 그림 287KB → 165KB. 산 코드 12.5KB는 3단계 빌드에서 셰이더 주석을 빼면 11.6KB.
- [x] 다른 눈으로 검토. 열 가지를 고쳤다: 버튼을 놓친 뒤 땅이 따라붙음, 세로로 움직여도 줄이 튕김, 돌아왔을 때 옛 모습, 연달아 끌 때 튐, 움직임을 줄인 설정에서 계속 그림 등.
- [x] 직접 눌러 볼 수 있는 화면을 보여 주고 멈춘다. `node .cache/stage2-view/build.mjs`가 두 장면을 소리 없는 HTML 하나로 묶는다(저장소에는 넣지 않음).

## 3단계 — 페이지 적용

사용자가 "3단계 시작"이라고 했다. 되돌리기 기록은 `.cache/checkpoints/stage3-before/`. 공개 배포는 하지 않는다. 한 번에 하나씩 한다.

- [x] 휴대폰에서 해금 사진이 좁아지지 않고 한 번에 사라지던 오류. `insetSides`가 브라우저가 줄여 쓴 `inset()`도 네 값으로 읽는다.
- [x] 음반 수록곡: 어두운 바탕과 큰 CD를 산으로. `src/album-detail/album-land.ts`가 플레이어와 산을 잇는다. 3D 코드는 이 칸 가까이 왔을 때만 받는다.
- (되돌림) HOME LISTEN: 사진 속 두 줄을 장면의 두 줄이 이어받고, 나갈 때 활털이 HOME 04의 두 선이 된다. 버튼과 큰 글자를 나눈다.
- (되돌림) 입장 화면: 장면 하나와 글자 다섯 개. 들어갈 때 두 줄 사이를 지난다. 셰이더는 뒤에서 준비해 화면이 멈칫하지 않는다.
- [x] 정지 그림(휴대폰·데스크톱, `scripts/capture-scene-stills.mjs`), 빌드에서 셰이더 주석 빼기, 안 쓰게 된 코드와 비교 화면 지우기.
- [x] 시험, 다른 눈으로 검토(결함 5개 고침), 문서, 실제 사이트와 같은 빌드를 보여 주고 멈춘다.

## 4단계 — 곡마다 다른 수묵화

- [x] 29곡의 장면, 먹선, 붓 자국, 비·눈·꽃잎·새·폭포.
- [x] 휴대폰에서 주인공이 화면 밖에 있던 문제, 하늘이 회색 덩어리로 보이던 문제, 눈 산의 흰 테, 뾰족한 봉우리, 새끼리 겹침, 낮은 화면에서 먹선이 곡명을 지나던 문제를 고쳤다.
- [x] 정지 그림 다시 만들기(`SOFT=1 node scripts/capture-scene-stills.mjs <주소>`는 그래픽카드 없이도 된다).
- [ ] 사용자 컴퓨터의 그래픽카드로 속도 다시 재기, 실제 휴대폰 확인.
