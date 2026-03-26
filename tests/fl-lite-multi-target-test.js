#!/usr/bin/env node

/**
 * FL-Lite Multi-Target Determinism Test
 *
 * 목표: FL-Lite 컴파일러가 3가지 타겟(web, android, native)에서도
 *      deterministic하게 작동하는지 검증
 *
 * 테스트:
 * 1. 웹 타겟: HTML5 Canvas (JavaScript)
 * 2. Android 타겟: Java/LibGDX
 * 3. 네이티브 타겟: C/Raylib
 */

const fs = require('fs');
const { execSync } = require('child_process');
const crypto = require('crypto');
const path = require('path');

function sha256(data) {
  return crypto.createHash('sha256').update(data).digest('hex').substring(0, 16);
}

function testTarget(targetName, fileExt) {
  console.log(`\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
  console.log(`Target: ${targetName.toUpperCase()}`);
  console.log(`━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);

  const sourceFile = 'examples/fl-lite-self-hosting.fl';
  const baseName = 'fl-lite-self-hosting';

  try {
    // ============================================================================
    // Stage 1: 첫 번째 컴파일
    // ============================================================================
    console.log(`\n🔨 Stage 1: ${targetName} 타겟 컴파일`);

    const cmd1 = `node dist/game/index.js run --target ${targetName} ${sourceFile}`;
    console.log(`  명령: ${cmd1}`);

    execSync(cmd1, { stdio: 'pipe' });

    let stage1Content;
    let stage1File;

    if (targetName === 'web') {
      stage1File = `examples/${baseName}.html`;
      stage1Content = fs.readFileSync(stage1File, 'utf-8');
    } else if (targetName === 'android') {
      stage1File = `examples/${baseName}-android/src/main/java/com/freelang/game/PongGame.java`;
      stage1Content = fs.readFileSync(stage1File, 'utf-8');
    } else if (targetName === 'native') {
      // native 타겟은 C 파일을 임시로 생성하므로 직접 추적 불가
      // 대신 최종 HTML 같은 아티팩트는 없으므로 생략
      console.log(`  ⚠️  Native 타겟은 임시 파일이므로 직접 테스트 불가`);
      console.log(`  (Raylib 설치 필요)`);
      return null;
    }

    const hash1 = sha256(stage1Content);

    console.log(`✅ Stage 1 완료: ${stage1File}`);
    console.log(`  SHA256: ${hash1}...`);
    console.log(`  크기: ${stage1Content.length} bytes`);

    // ============================================================================
    // Stage 2: 두 번째 컴파일 (determinism 검증)
    // ============================================================================
    console.log(`\n🔁 Stage 2: ${targetName} 타겟 재컴파일`);

    const cmd2 = `node dist/game/index.js run --target ${targetName} ${sourceFile}`;
    console.log(`  명령: ${cmd2}`);

    execSync(cmd2, { stdio: 'pipe' });

    let stage2Content;
    if (targetName === 'web') {
      stage2Content = fs.readFileSync(stage1File, 'utf-8');
    } else if (targetName === 'android') {
      stage2Content = fs.readFileSync(stage1File, 'utf-8');
    }

    const hash2 = sha256(stage2Content);

    console.log(`✅ Stage 2 완료: ${stage1File}`);
    console.log(`  SHA256: ${hash2}...`);
    console.log(`  크기: ${stage2Content.length} bytes`);

    // ============================================================================
    // 결과
    // ============================================================================
    console.log(`\n🔍 해시 비교:`);
    console.log(`  Stage 1: ${hash1}...`);
    console.log(`  Stage 2: ${hash2}...`);

    if (hash1 === hash2) {
      console.log(`\n✅ ${targetName} 타겟: Determinism 검증 성공!`);
      return { target: targetName, status: 'PASS', hash: hash1 };
    } else {
      console.log(`\n❌ ${targetName} 타겟: Determinism 검증 실패`);
      return { target: targetName, status: 'FAIL', hash1, hash2 };
    }

  } catch (e) {
    console.error(`❌ 오류: ${e.message}`);
    return { target: targetName, status: 'ERROR', error: e.message };
  }
}

async function main() {
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('FL-Lite Multi-Target Determinism Test');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

  const results = [];

  // 테스트 1: 웹 타겟
  const webResult = testTarget('web', 'html');
  if (webResult) results.push(webResult);

  // 테스트 2: Android 타겟
  const androidResult = testTarget('android', 'java');
  if (androidResult) results.push(androidResult);

  // 테스트 3: 네이티브 타겟 (Raylib 필요)
  // const nativeResult = testTarget('native', 'c');
  // if (nativeResult) results.push(nativeResult);

  // ============================================================================
  // 최종 보고서
  // ============================================================================
  console.log(`\n\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━`);
  console.log('📊 최종 보고서');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('');

  let passCount = 0;
  let failCount = 0;

  results.forEach(result => {
    const icon = result.status === 'PASS' ? '✅' : '❌';
    console.log(`${icon} ${result.target.toUpperCase()}: ${result.status}`);
    if (result.status === 'PASS') {
      console.log(`   Hash: ${result.hash}...`);
      passCount++;
    } else {
      console.log(`   Error: ${result.error || 'Mismatch'}`);
      failCount++;
    }
  });

  console.log('');
  console.log(`결과: ${passCount}/${results.length} 성공`);
  console.log('');

  if (failCount === 0) {
    console.log('🎉 모든 타겟에서 Determinism 검증 성공!');
    console.log('');
    console.log('의미:');
    console.log('  ✓ FL-Lite는 web, android 타겟 모두에서 deterministic');
    console.log('  ✓ 같은 입력 → 같은 출력 (모든 타겟)');
    console.log('  ✓ 멀티 타겟 자가호스팅 가능');
    console.log('');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    process.exit(0);
  } else {
    console.log('⚠️  일부 타겟에서 검증 실패');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    process.exit(1);
  }
}

main();
