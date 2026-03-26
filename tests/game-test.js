#!/usr/bin/env node

/**
 * Game Mode Test Runner
 *
 * Step 2: 게임 모드 FreeLang 코드를 HTML5로 컴파일하고 생성 확인
 * 테스트: pong-test.fl → pong.html (Canvas 생성 및 기본 기능 검증)
 */

const fs = require('fs');
const { execSync } = require('child_process');
const path = require('path');

console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
console.log('Step 2: Game Mode Test Runner');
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

      // 게임 루프 검증: Canvas + 핵심 함수 확인
      const hasCanvas = content.includes('<canvas');
      const hasUpdate = content.includes('fl_update');
      const hasDraw = content.includes('fl_draw');
      const hasAnimFrame = content.includes('requestAnimationFrame');

      if (hasCanvas && hasUpdate && hasDraw && hasAnimFrame) {
        console.log(`  ✅ 성공 (HTML 생성, ${size} bytes, 게임 루프 검증됨)`);
        passCount++;
      } else {
        const missing = [];
        if (!hasCanvas) missing.push('canvas');
        if (!hasUpdate) missing.push('update');
        if (!hasDraw) missing.push('draw');
        if (!hasAnimFrame) missing.push('loop');
        console.log(`  ⚠️  경고 (${missing.join(', ')} 없음)`);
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
  console.log('🎉 모든 게임 모드 테스트 성공!');
  console.log('');
  console.log('다음 단계:');
  console.log('  3. npm run test:freelang  - freelang-ledger-v1 자가참조 검증');
  console.log('  4. npm run test:bootstrap  - 자가호스팅 검증');
  process.exit(0);
} else {
  console.log('⚠️  일부 테스트 실패');
  process.exit(1);
}
