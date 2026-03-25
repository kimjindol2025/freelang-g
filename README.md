# FreeLang-G 🎮
> **게임 개발자를 위한 실용적인 프로그래밍 언어**

FreeLang-G는 게임 개발을 단순하고 직관적으로 만드는 프로그래밍 언어입니다. Raylib을 기반으로 하며, C로 컴파일되어 고성능을 유지합니다.

## 특징

- **간단한 문법**: 초보자부터 전문가까지 배우기 쉬운 구조
- **빠른 컴파일**: TypeScript 기반 컴파일러로 C 코드 생성
- **Raylib 지원**: 2D 게임 개발을 위한 완벽한 API
- **실시간 입력 처리**: 키보드/마우스 이벤트 직관적 처리
- **에셋 관리**: 스프라이트, 이미지, 폰트 쉽게 로드

## 빠른 시작

### 설치

```bash
git clone https://gogs.dclub.kr/kim/freelang-g.git
cd freelang-g
npm install
npm run build
```

### 첫 번째 게임 실행

```bash
# 간단한 윈도우 예제
cat examples/hello-window.fl

# 컴파일 및 실행
node dist/game/index.js examples/hello-window.fl
```

## 코드 예제

### Hello World

```freelang
@mode(game)

window(800, 600, "FreeLang-G Hello World")

fn update(dt: f32) {
  // 게임 로직
}

fn draw() {
  clear_bg(RAYWHITE)
  draw_text("Hello, FreeLang-G!", 50, 50, 20, DARKGRAY)
}

loop {
  update(get_delta())
  draw()
}
```

### Pong 게임 (완전한 예제)

```freelang
@mode(game)

window(800, 600, "Pong")

// 공
let ball_x: f32 = 400.0
let ball_y: f32 = 300.0
let ball_vx: f32 = 5.0
let ball_vy: f32 = 4.0

// 패들
let pad1_x: f32 = 20.0
let pad1_y: f32 = 250.0

fn update(dt: f32) {
  ball_x = ball_x + ball_vx
  ball_y = ball_y + ball_vy

  // 충돌 감지
  if ball_y < 0.0 || ball_y > 600.0 {
    ball_vy = ball_vy * -1.0
  }
}

fn draw() {
  clear_bg(BLACK)
  draw_circle(ball_x, ball_y, 8.0, WHITE)
  draw_rect(pad1_x, pad1_y, 15.0, 100.0, WHITE)
}

on_key(KEY_W) {
  if pad1_y > 0.0 {
    pad1_y = pad1_y - 6.0
  }
}

loop {
  update(get_delta())
  draw()
}
```

## 제공 예제

| 예제 | 설명 | 난이도 |
|------|------|--------|
| `hello-window.fl` | 기본 윈도우 생성 | ⭐ 초급 |
| `bouncing-ball.fl` | 공 튀기기 물리 | ⭐⭐ 중급 |
| `keyboard-input.fl` | 키보드 입력 처리 | ⭐⭐ 중급 |
| `sprite-loader.fl` | 에셋 로드 및 렌더링 | ⭐⭐ 중급 |
| `pong.fl` | 완전한 게임 | ⭐⭐⭐ 고급 |
| `test-expr.fl` | 표현식 테스트 | ⭐ 초급 |

## 언어 가이드

### 기본 타입

```freelang
let name: str = "FreeLang"
let age: i32 = 25
let score: f32 = 99.5
let is_active: bool = true
```

### 함수 선언

```freelang
fn add(a: i32, b: i32) -> i32 {
  a + b
}

fn greet(name: str) {
  print("Hello, " + name)
}
```

### 게임 루프 구조

```freelang
@mode(game)
window(800, 600, "Game Title")

// 초기화 변수들
let player_x: f32 = 400.0

// 게임 로직 함수
fn update(dt: f32) {
  // dt: 이전 프레임 이후 경과 시간
  player_x = player_x + 5.0
}

// 렌더링 함수
fn draw() {
  clear_bg(BLACK)
  draw_rect(player_x, 300.0, 50.0, 50.0, WHITE)
}

// 입력 처리
on_key(KEY_RIGHT) {
  player_x = player_x + 10.0
}

// 게임 루프
loop {
  update(get_delta())
  draw()
}
```

### Raylib API

**색상 상수**:
```
BLACK, WHITE, GRAY, DARKGRAY, LIGHTGRAY,
RED, GREEN, BLUE, YELLOW, CYAN, MAGENTA,
RAYWHITE, ...
```

**그리기 함수**:
- `clear_bg(color)` - 배경 지우기
- `draw_circle(x, y, radius, color)` - 원 그리기
- `draw_rect(x, y, width, height, color)` - 사각형 그리기
- `draw_line(x1, y1, x2, y2, color)` - 선 그리기
- `draw_text(text, x, y, size, color)` - 텍스트 그리기
- `draw_sprite(sprite, x, y)` - 스프라이트 그리기

**입력 함수**:
- `on_key(KEY_CODE) { ... }` - 키 입력 처리
- `get_delta()` - 프레임 간 경과 시간

**에셋 함수**:
- `load_sprite(path)` - 스프라이트 로드
- `load_font(path)` - 폰트 로드
- `unload_sprite(sprite)` - 스프라이트 해제

## 개발 워크플로우

### 1. FreeLang 코드 작성

```bash
# examples/my-game.fl 생성
nano examples/my-game.fl
```

### 2. 컴파일

```bash
npm run build
node dist/game/index.js examples/my-game.fl > my-game.c
```

### 3. C 코드로 컴파일 및 실행

```bash
gcc -o my-game my-game.c -lraylib -lGL -lm
./my-game
```

## 프로젝트 구조

```
freelang-g/
├── src/
│   └── game/
│       ├── lexer/         # 토큰화
│       ├── parser/        # AST 생성
│       ├── codegen/       # C 코드 생성
│       └── index.ts       # 메인 컴파일러
├── examples/              # 게임 예제
├── tests/                 # 테스트 스위트
├── package.json
└── README.md
```

## 테스트 실행

```bash
# 자가참조 테스트 (모든 예제 검증)
npm run test:freelang

# TypeScript 타입 검사
npm run build
```

**최근 테스트 결과**:
```
✅ 21개 테스트 통과
  - hello-window: 4/4 ✅
  - bouncing-ball: 4/4 ✅
  - keyboard-input: 3/3 ✅
  - sprite-loader: 4/4 ✅
  - pong: 6/6 ✅
```

## 컴파일러 아키텍처

### 처리 파이프라인

```
FreeLang 소스 코드
    ↓
Lexer (토큰화)
    ↓
Parser (AST 생성)
    ↓
Code Generator (C 코드 생성)
    ↓
C 코드 (Raylib)
```

### 주요 컴포넌트

| 모듈 | 역할 |
|------|------|
| `lexer.ts` | 소스 코드를 토큰으로 분할 |
| `parser.ts` | 토큰을 추상 구문 트리(AST)로 변환 |
| `game-c-codegen.ts` | AST를 C 코드로 생성 |
| `zero-copy-tokenizer.ts` | 고성능 토큰화 |

## 자주 묻는 질문

**Q: FreeLang-G는 3D 게임을 만들 수 있나요?**
> Raylib은 기본적으로 2D를 지원하며, 제한적인 3D 기능이 있습니다. 현재는 2D 게임 개발에 최적화되어 있습니다.

**Q: 생성된 C 코드를 볼 수 있나요?**
> 네, 컴파일러 출력을 파일로 리다이렉트하면 C 코드를 볼 수 있습니다:
> ```bash
> node dist/game/index.js examples/hello-window.fl > output.c
> ```

**Q: 리눅스/맥/윈도우에서 동작하나요?**
> 예, TypeScript 컴파일러는 모든 플랫폼에서 동작합니다. 생성된 C 코드는 Raylib이 설치된 플랫폼에서 컴파일 가능합니다.

**Q: 성능은 어느 정도인가요?**
> Raylib은 고성능 게임 엔진으로 설계되었으며, 2D 게임에서 60fps+ 성능을 제공합니다. 생성된 C 코드는 C 수준의 네이티브 성능을 달성합니다.

## 기여하기

FreeLang-G 개발에 참여하고 싶으신가요?

1. **이슈 제출**: 버그나 기능 아이디어를 [GitHub Issues](https://gogs.dclub.kr/kim/freelang-g)에 등록
2. **예제 작성**: 새로운 게임 예제 기여
3. **문서 개선**: README나 코드 주석 개선
4. **테스트 추가**: 새로운 테스트 케이스 작성

## 라이선스

MIT License - 자유롭게 사용, 수정, 배포 가능합니다.

## 연락처

- **GitHub**: [kim/freelang-g](https://gogs.dclub.kr/kim/freelang-g)
- **문제 보고**: Issues 탭 사용

---

**FreeLang-G로 멋진 게임을 만들어보세요!** 🚀

마지막 업데이트: 2026년 3월 25일
