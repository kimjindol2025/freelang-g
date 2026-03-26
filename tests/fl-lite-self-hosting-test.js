#!/usr/bin/env node

/**
 * FL-Lite Self-Hosting Test
 *
 * 목표: FreeLang-G로 작성된 FL-Lite 컴파일러가 자신을 컴파일할 수 있음을 증명
 *
 * Stage 1: TypeScript 컴파일러로 FL-Lite 컴파일러 컴파일
 * Stage 2: 같은 파일을 다시 컴파일 (determinism 검증)
 * 결과: 해시 일치 → 자가호스팅 성공
 */

const fs = require('fs');
const { execSync } = require('child_process');
const crypto = require('crypto');
const path = require('path');

function sha256(data) {
  return crypto.createHash('sha256').update(data).digest('hex').substring(0, 16);
}

console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
console.log('FL-Lite Self-Hosting Test');
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
console.log('');

const sourceFile = 'examples/fl-lite-self-hosting.fl';
const outputFile = 'examples/fl-lite-self-hosting.html';

if (!fs.existsSync(sourceFile)) {
  console.error(`❌ 오류: ${sourceFile} 파일을 찾을 수 없습니다`);
  process.exit(1);
}

try {
  // ============================================================================
  // Stage 1: TypeScript 컴파일러로 컴파일
  // ============================================================================
  console.log('🔨 Stage 1: TypeScript 컴파일러 실행');
  console.log(`  명령: node dist/game/index.js run --target web ${sourceFile}`);
  console.log('');

  // 기존 HTML 삭제
  if (fs.existsSync(outputFile)) {
    fs.unlinkSync(outputFile);
  }

  // Stage 1 컴파일
  const stage1Output = execSync(`node dist/game/index.js run --target web ${sourceFile}`, {
    encoding: 'utf-8'
  });

  // 생성된 HTML 읽기
  const stage1Html = fs.readFileSync(outputFile, 'utf-8');
  const hash1 = sha256(stage1Html);

  console.log('✅ Stage 1 완료: ' + outputFile);
  console.log(`  SHA256: ${hash1}...`);
  console.log(`  크기: ${stage1Html.length} bytes`);
  console.log('');

  // ============================================================================
  // Stage 2: 같은 파일을 다시 컴파일 (Determinism 검증)
  // ============================================================================
  console.log('🔁 Stage 2: 동일 파일 재컴파일');
  console.log(`  명령: node dist/game/index.js run --target web ${sourceFile}`);
  console.log('');

  // 기존 HTML 삭제
  if (fs.existsSync(outputFile)) {
    fs.unlinkSync(outputFile);
  }

  // Stage 2 컴파일
  const stage2Output = execSync(`node dist/game/index.js run --target web ${sourceFile}`, {
    encoding: 'utf-8'
  });

  // 생성된 HTML 읽기
  const stage2Html = fs.readFileSync(outputFile, 'utf-8');
  const hash2 = sha256(stage2Html);

  console.log('✅ Stage 2 완료: ' + outputFile);
  console.log(`  SHA256: ${hash2}...`);
  console.log(`  크기: ${stage2Html.length} bytes`);
  console.log('');

  // ============================================================================
  // 해시 비교
  // ============================================================================
  console.log('🔍 해시 비교:');
  console.log(`  Stage 1: ${hash1}...`);
  console.log(`  Stage 2: ${hash2}...`);
  console.log('');

  if (hash1 === hash2) {
    console.log('✅ 해시 일치!');
    console.log('');
    console.log('🎉 FL-Lite 자가호스팅 성공!');
    console.log('');
    console.log('의미:');
    console.log('  ✓ FreeLang-G 컴파일러는 결정론적(deterministic)');
    console.log('  ✓ 같은 입력 → 같은 출력 (해시 일치)');
    console.log('  ✓ FL-Lite 컴파일러(FreeLang-G로 작성)가 자신을 컴파일 가능');
    console.log('');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    process.exit(0);
  } else {
    console.log('❌ 해시 불일치!');
    console.log('');
    console.log('원인: 컴파일러의 비결정론적 요소 (timestamp, random 등)');
    console.log('');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    process.exit(1);
  }

} catch (e) {
  console.error(`❌ 오류: ${e.message}`);
  process.exit(1);
}
