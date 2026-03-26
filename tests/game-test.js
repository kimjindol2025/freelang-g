#!/usr/bin/env node

/**
 * Game Mode Test Runner (100% Runtime Verification)
 *
 * Step 2: 게임 모드 FreeLang 코드를 HTML5로 컴파일하고 정적+동적 검증
 * - 정적: HTML 생성 여부, 함수명 존재 확인
 * - 동적: vm.runInContext()로 JavaScript 실제 실행 검증
 */

const fs = require('fs');
const { execSync } = require('child_process');
const path = require('path');
const vm = require('vm');

console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
console.log('Step 2: Game Mode Test Runner (100% Runtime Verification)');
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
console.log('');

const gameFiles = [
  'examples/pong-test.fl',
  'examples/test-expr.fl',
  'examples/test-string.fl',
  'examples/fl-lite-self-hosting.fl'
];

let passCount = 0;
let failCount = 0;

/**
 * Runtime 검증: vm.runInContext()로 생성된 JavaScript 실행
 */
function verifyRuntime(htmlPath) {
  const html = fs.readFileSync(htmlPath, 'utf-8');

  // HTML에서 <script> 태그 내 JavaScript 추출
  const scriptMatch = html.match(/<script>([\s\S]*?)<\/script>/);
  if (!scriptMatch) return { ok: false, error: 'script 태그 없음' };

  const jsCode = scriptMatch[1];

  // Canvas API Mock (Node.js에서 브라우저 환경 시뮬레이션)
  let canvasCalls = [];
  let rafCallCount = 0;
  const mockCanvas = {
    getContext: () => ({
      fillStyle: '',
      strokeStyle: '',
      lineWidth: 1,
      font: '12px Arial',
      clearRect: (...args) => canvasCalls.push(['clearRect', args]),
      fillRect: (...args) => canvasCalls.push(['fillRect', args]),
      strokeRect: (...args) => canvasCalls.push(['strokeRect', args]),
      beginPath: () => canvasCalls.push(['beginPath']),
      arc: (...args) => canvasCalls.push(['arc', args]),
      rect: (...args) => canvasCalls.push(['rect', args]),
      fill: () => canvasCalls.push(['fill']),
      stroke: () => canvasCalls.push(['stroke']),
      fillText: (...args) => canvasCalls.push(['fillText', args]),
      strokeText: (...args) => canvasCalls.push(['strokeText', args]),
      drawImage: (...args) => canvasCalls.push(['drawImage', args]),
      moveTo: (...args) => canvasCalls.push(['moveTo', args]),
      lineTo: (...args) => canvasCalls.push(['lineTo', args]),
    }),
    addEventListener: () => {} // Canvas 이벤트 리스너 (mouse, keyboard)
  };

  let rafCalled = false;
  const context = vm.createContext({
    document: { getElementById: () => mockCanvas, addEventListener: () => {} },
    requestAnimationFrame: (fn) => {
      rafCalled = true;
      // 무한 루프 방지: 최대 1회만 호출
      if (rafCallCount === 0) {
        rafCallCount++;
        fn(16);
      }
    },
    Math, String, Number, console,
    errors: [],
  });

  try {
    vm.runInContext(jsCode, context, { timeout: 3000 });

    // Canvas API 호출이 없으면 경고
    if (canvasCalls.length === 0) {
      return {
        ok: false,
        error: 'Canvas API가 호출되지 않음 (렌더링 함수 누락?)'
      };
    }

    // 동적으로 게임 상태 추출 (모든 숫자형 변수)
    const gameState = Object.entries(context)
      .filter(([key, val]) => typeof val === 'number' && !key.startsWith('_'))
      .reduce((acc, [k, v]) => ({...acc, [k]: typeof v === 'number' ? v.toFixed(1) : v}), {});

    return {
      ok: true,
      rafCalled,
      canvasCalls: canvasCalls.length,
      gameState: Object.keys(gameState).length > 0 ? gameState : null
    };
  } catch (e) {
    // 상세한 에러 정보 반환
    const stack = e.stack?.split('\n').slice(0, 3).join(' | ') || '';
    return {
      ok: false,
      error: e.message,
      type: e.constructor.name,
      details: stack
    };
  }
}

gameFiles.forEach((gameFile, index) => {
  const num = index + 1;
  console.log(`[${num}/${gameFiles.length}] Testing: ${gameFile}`);

  if (!fs.existsSync(gameFile)) {
    console.log(`  ❌ 파일 없음: ${gameFile}`);
    failCount++;
    return;
  }

  try {
    // 게임 파일 컴파일
    const cmd = `node dist/game/index.js run --target web ${gameFile}`;
    execSync(cmd, { stdio: 'pipe', timeout: 10000 });

    // 출력 파일 확인
    const baseName = path.basename(gameFile, '.fl');
    const examplesDir = path.dirname(gameFile);
    const htmlFile = path.join(examplesDir, `${baseName}.html`);

    if (fs.existsSync(htmlFile)) {
      const size = fs.statSync(htmlFile).size;
      const content = fs.readFileSync(htmlFile, 'utf-8');

      // 정적 검증: Canvas + 핵심 함수 확인
      const hasCanvas = content.includes('<canvas');
      const hasUpdate = content.includes('fl_update');
      const hasDraw = content.includes('fl_draw');
      const hasAnimFrame = content.includes('requestAnimationFrame');
      const staticOk = hasCanvas && hasUpdate && hasDraw && hasAnimFrame;

      if (!staticOk) {
        const missing = [];
        if (!hasCanvas) missing.push('canvas');
        if (!hasUpdate) missing.push('update');
        if (!hasDraw) missing.push('draw');
        if (!hasAnimFrame) missing.push('loop');
        console.log(`  ❌ 정적 검증 실패 (${missing.join(', ')} 없음)`);
        failCount++;
        return;
      }

      // 동적 검증: JavaScript 실행
      const runtimeResult = verifyRuntime(htmlFile);

      if (runtimeResult.ok) {
        console.log(`  ✅ 성공 (정적 검증 ✓, Runtime 실행 ✓)`);
        console.log(`     HTML: ${size} bytes, Canvas API 호출: ${runtimeResult.canvasCalls}회`);

        // 게임 상태 출력
        if (runtimeResult.gameState && Object.keys(runtimeResult.gameState).length > 0) {
          const stateStr = Object.entries(runtimeResult.gameState)
            .slice(0, 3)
            .map(([k, v]) => `${k}=${v}`)
            .join(', ');
          console.log(`     게임 상태: ${stateStr}${Object.keys(runtimeResult.gameState).length > 3 ? '...' : ''}`);
        }
        passCount++;
      } else {
        console.log(`  ❌ Runtime 검증 실패: ${runtimeResult.error}`);
        if (runtimeResult.type) {
          console.log(`     에러 타입: ${runtimeResult.type}`);
        }
        if (runtimeResult.details) {
          console.log(`     세부: ${runtimeResult.details}`);
        }
        failCount++;
      }
    } else {
      console.log(`  ❌ 실패 (HTML 파일 미생성)`);
      failCount++;
    }
  } catch (e) {
    console.log(`  ❌ 컴파일 오류: ${e.message.split('\n')[0]}`);
    failCount++;
  }
  console.log('');
});

console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
console.log(`📊 결과: ${passCount}/${gameFiles.length} 통과`);
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

if (failCount === 0) {
  console.log('🎉 모든 게임 모드 테스트 성공! (정적+동적 검증 완료)');
  console.log('');
  console.log('다음 단계:');
  console.log('  3. npm run test:freelang  - freelang-ledger-v1 자가참조 검증');
  console.log('  4. npm run test:bootstrap  - 자가호스팅 검증');
  process.exit(0);
} else {
  console.log('⚠️  일부 테스트 실패');
  process.exit(1);
}
