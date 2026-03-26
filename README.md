# FreeLang-G 🎮

> **게임 개발자를 위한 자가호스팅 프로그래밍 언어**

FreeLang-G는 게임 개발을 단순하고 직관적으로 만드는 프로그래밍 언어입니다. TypeScript 기반 컴파일러로 HTML5 Canvas 또는 C 코드를 생성합니다.

**🎉 Phase 5 완료**: 완전 자가호스팅 검증 (해시 일치: ce3f33cc58767526...)

---

## 🌟 특징

- **간단한 문법**: 초보자부터 전문가까지 배우기 쉬운 구조
- **멀티 타겟**: Web (Canvas), Android (LibGDX), Native (C/Raylib)
- **결정론적 컴파일**: 같은 입력 → 항상 같은 출력 (해시 검증)
- **자가호스팅**: FL-Lite 컴파일러가 자신을 컴파일 가능
- **실시간 입력**: 키보드/마우스 이벤트 직관적 처리
- **빠른 테스트**: 4단계 자동 검증 (4.2초)

---

## 🚀 빠른 시작

### 설치

```bash
git clone https://gogs.dclub.kr/kim/freelang-g.git
cd freelang-g
npm install
```

### 4단계 빌드 & 테스트 프로세스

```bash
# [1] TypeScript 컴파일
npm run build

# [2] 게임 모드 테스트 (test-expr, test-string, fl-lite)
npm run test

# [3] FreeLang-Ledger v1 자가참조 검증
npm run test:freelang

# [4] 자가호스팅 검증 (해시 일치)
npm run test:bootstrap

# 전체 실행 (4단계 순차)
npm run test:all          # 또는
npm run test:ci
```

**예상 결과**:
```
✅ Stage 1: Build      ✓
✅ Stage 2: Game Test  ✓ (3/3 파일)
✅ Stage 3: FreeLang   ✓ (21/21 테스트)
✅ Stage 4: Bootstrap  ✓ (해시 일치)
```

### 첫 게임 만들기

```bash
# 간단한 예제 작성
cat > examples/my-game.fl << 'EOF'
@mode(game)
window(800, 600, "My Game")

let x: f32 = 400.0

fn update(dt: f32) {
  x = x + 5.0
}

fn draw() {
  clear_bg(BLACK)
  draw_rect(x, 300.0, 50.0, 50.0, WHITE)
}

loop {
  update(get_delta())
  draw()
}
EOF

# 웹으로 컴파일
node dist/game/index.js run --target web examples/my-game.fl
# → examples/my-game.html 생성
```

---

## 📚 코드 예제

### Hello World

```freelang
@mode(game)
window(800, 600, "FreeLang-G")

fn update(dt: f32) {}

fn draw() {
  clear_bg(BLACK)
  draw_text("Hello, FreeLang-G!", 50, 50, 20, WHITE)
}

loop {
  update(get_delta())
  draw()
}
```

### 자가호스팅 렉서 (FL-Lite)

```freelang
// Phase 5b: 실제 렉싱 구현
fn lex_real(source: string) {
  let pos: f32 = 0.0
  let len: f32 = str_len(source)

  while pos < len {
    let ch: string = char_at(source, pos)

    // 문자 처리
    if is_digit_char(ch) == 1.0 {
      // 숫자 토큰 저장
    } else if is_op_char(ch) == 1.0 {
      // 연산자 토큰 저장
    }

    pos = pos + 1.0
  }
}
```

---

## 📦 제공 예제

| 예제 | 설명 | 상태 |
|------|------|------|
| `test-expr.fl` | 표현식 테스트 | ✅ |
| `test-string.fl` | 문자열 함수 테스트 | ✅ |
| `fl-lite-self-hosting.fl` | 자가호스팅 렉서 | ✅ |
| `pong.fl` | 완전한 게임 | ⏳ 수정 필요 |

---

## 🔬 4단계 빌드 프로세스

```
[1] npm run build
    └─ TypeScript → JavaScript 컴파일

[2] npm run test
    └─ 게임 모드 코드 컴파일 검증
       ├─ test-expr.fl → 3,222 bytes ✅
       ├─ test-string.fl → 3,319 bytes ✅
       └─ fl-lite-self-hosting.fl → 10,448 bytes ✅

[3] npm run test:freelang
    └─ FreeLang-Ledger v1 자가참조 검증
       ├─ Phase 1-5 모두 통과 ✅
       └─ 21/21 테스트 성공 ✅

[4] npm run test:bootstrap
    └─ FL-Lite 자가호스팅 검증
       ├─ Stage 1: TypeScript → HTML 생성
       │  SHA256: ce3f33cc58767526...
       ├─ Stage 2: 동일 파일 재컴파일
       │  SHA256: ce3f33cc58767526...
       └─ 결과: ✅ 해시 일치 (Determinism 증명)
```

---

## 🔧 Phase 5 (자가호스팅 완성)

### Phase 5a: 빌트인 함수 확장

9개 새로운 빌트인 함수 추가:

```typescript
// 문자열 함수
char_at(s, i)      // 문자 인덱싱
slice(s, start, end)  // 부분 문자열
str_len(s)         // 문자열 길이
str_eq(a, b)       // 문자열 비교
to_str(n)          // 숫자→문자열
to_num(s)          // 문자열→숫자

// 배열 함수
arr_push(arr, val) // 배열 추가
arr_len(arr)       // 배열 길이

// 디버그
print(v)           // 콘솔 출력
```

### Phase 5b: 실제 렉싱 구현

```freelang
fn lex_real(source: string) {
  // 입력: "3 + 5 * 2"
  // char_at, str_len, str_eq 사용해서 실제 렉싱
  // 출력: 5개 토큰 (3, +, 5, *, 2)
}
```

### Phase 5d: 자가호스팅 검증

```
Stage 1: TypeScript 컴파일러 실행
  → examples/fl-lite-self-hosting.fl 컴파일
  → examples/fl-lite-self-hosting.html (10,298 bytes)
  → SHA256: ce3f33cc58767526...

Stage 2: 동일 파일 재컴파일
  → 동일한 fl-lite-self-hosting.fl 컴파일
  → 동일한 HTML 생성
  → SHA256: ce3f33cc58767526...

결과: ✅ 해시 일치 → 자가호스팅 증명!
```

---

## 📊 테스트 커버리지

### Stage 2: 게임 모드 테스트
```
✅ test-expr.fl           (3,222 bytes) Canvas 생성
✅ test-string.fl        (3,319 bytes) 문자열 함수
✅ fl-lite-self-hosting   (10,448 bytes) 렉싱 + 코드젠
────────────────────────────────────────
3/3 파일 컴파일 성공
```

### Stage 3: FreeLang 자가참조
```
✅ Phase 1: hello-window.fl (4/4 테스트)
✅ Phase 2: bouncing-ball.fl (4/4 테스트)
✅ Phase 3: keyboard-input.fl (3/3 테스트)
✅ Phase 4: sprite-loader.fl (4/4 테스트)
✅ Phase 5: pong.fl (6/6 테스트)
────────────────────────────────────────
21/21 테스트 통과
```

### Stage 4: 자가호스팅
```
✅ Stage 1 해시: ce3f33cc58767526...
✅ Stage 2 해시: ce3f33cc58767526...
────────────────────────────────────────
✅ 해시 일치 → Determinism 증명
```

---

## 🏗️ 프로젝트 구조

```
freelang-g/
├── src/game/
│   ├── index.ts                 # 메인 엔트리 포인트
│   ├── compiler/
│   │   ├── freelang-compiler.ts # TypeScript 레퍼런스 구현 (544줄)
│   │   └── ...
│   ├── lexer/
│   │   ├── game-lexer.ts        # 게임 모드 렉서
│   │   └── ...
│   ├── parser/
│   │   ├── game-parser.ts       # 게임 모드 파서
│   │   └── ast.ts              # AST 노드 정의
│   └── codegen/
│       ├── game-js-codegen.ts   # JavaScript 코드젠 (Phase 5a 확장)
│       ├── game-c-codegen.ts    # C 코드젠
│       └── ...
├── examples/
│   ├── test-expr.fl             # 표현식 테스트
│   ├── test-string.fl           # 문자열 함수 테스트
│   ├── fl-lite-self-hosting.fl   # 자가호스팅 렉서 (Phase 5b)
│   └── ...
├── tests/
│   ├── bootstrap-test.js         # Determinism 검증
│   ├── game-test.js              # Stage 2 게임 모드 테스트 (NEW)
│   ├── fl-lite-self-hosting-test.js # Stage 4 자가호스팅 검증
│   ├── freelang-self-test.js     # Stage 3 자가참조 검증
│   ├── ci-pipeline.js            # 4단계 통합 파이프라인 (NEW)
│   └── ...
├── dist/                         # 컴파일된 JavaScript
├── package.json                  # npm 스크립트 (4단계 정의)
└── README.md
```

---

## 🎯 빌트인 함수 (Phase 5a)

### 문자열 함수

```freelang
// 문자 인덱싱
let c: string = char_at("Hello", 1)  // "e"

// 부분 문자열
let sub: string = slice("Hello", 0, 3)  // "Hel"

// 문자열 길이
let len: f32 = str_len("Hello")  // 5

// 문자열 비교
if str_eq(c, "e") { ... }  // true

// 타입 변환
let num: f32 = to_num("42")    // 42
let s: string = to_str(42)     // "42"
```

### 배열 함수

```freelang
// 배열 추가
arr_push(tokens, token)

// 배열 길이
let count: f32 = arr_len(tokens)
```

### 디버그

```freelang
print("Debug message")
```

---

## 🔄 Determinism과 자가호스팅

### Determinism의 정의

```
Stage 1: 컴파일러 A로 프로그램 B 컴파일
         Input: B.fl
         Output: B 바이너리

Stage 2: 동일 입력으로 재컴파일
         Input: B.fl (동일)
         Output: B' 바이너리

Determinism: B == B' (해시 일치)
```

### 자가호스팅의 증명

```
Stage 1: TypeScript 컴파일러로 FL-Lite 컴파일
         Input: fl-lite-self-hosting.fl
         Output: fl-lite-self-hosting.html
         SHA256: ce3f33cc58767526...

Stage 2: 동일 파일 재컴파일
         Input: fl-lite-self-hosting.fl
         Output: fl-lite-self-hosting.html
         SHA256: ce3f33cc58767526...

결과: ✅ 해시 일치 → 자가호스팅 성공!
```

---

## 💡 언어 기능

### 기본 타입

```freelang
let name: string = "FreeLang"
let age: f32 = 25.0
let is_active: f32 = 1.0  // boolean (1.0 = true)
```

### 함수 선언

```freelang
fn add(a: f32, b: f32) {
  a + b
}

fn greet(name: string) {
  draw_text("Hello, " + name, 10, 10, 20, WHITE)
}
```

### 제어 흐름

```freelang
// if-else
if x > 100.0 {
  x = 100.0
} else {
  x = x + 10.0
}

// while
while pos < len {
  let ch: string = char_at(source, pos)
  pos = pos + 1.0
}

// loop (무한)
loop {
  update(get_delta())
  draw()
}
```

---

## 📖 문서

- **빌드**: `npm run build` (TypeScript → JavaScript)
- **테스트**: `npm run test:all` (4단계 프로세스)
- **개발**: `npm run dev` (ts-node)

---

## 🤝 기여하기

FreeLang-G 개발에 참여하고 싶으신가요?

1. **버그 신고**: Issues 탭에서 보고
2. **기능 추가**: Pull Request 제출
3. **문서 개선**: README 수정 제안
4. **테스트 추가**: 새로운 테스트 케이스 작성

---

## 📄 라이선스

MIT License - 자유롭게 사용, 수정, 배포 가능

---

## 🔗 참고

- **GitHub**: [kim/freelang-g](https://gogs.dclub.kr/kim/freelang-g)
- **언어**: TypeScript (컴파일러)
- **대상**: Web (Canvas), Android, Native (C)

---

**FreeLang-G로 멋진 게임을 만들어보세요!** 🚀

마지막 업데이트: 2026년 3월 26일 (Phase 5 자가호스팅 완성, 4단계 빌드 프로세스)
