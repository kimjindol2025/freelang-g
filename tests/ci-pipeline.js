#!/usr/bin/env node

/**
 * 4단계 FreeLang-G CI/CD 파이프라인
 *
 * [1] npm run build          TypeScript 컴파일
 *     ↓
 * [2] npm run test           게임 모드 테스트 (pong, expr, string)
 *     ↓
 * [3] npm run test:freelang  FreeLang-Ledger v1 자가참조 검증
 *     ↓
 * [4] npm run test:bootstrap 자가호스팅 검증 (FL-Lite)
 *
 * 사용: node tests/ci-pipeline.js
 */

const { execSync } = require('child_process');

const stages = [
  {
    num: 1,
    name: 'Build',
    desc: 'TypeScript → JavaScript 컴파일',
    cmd: 'npm run build'
  },
  {
    num: 2,
    name: 'Game Test',
    desc: '게임 모드 코드 컴파일 검증',
    cmd: 'npm run test'
  },
  {
    num: 3,
    name: 'FreeLang Test',
    desc: 'FreeLang-Ledger v1 자가참조 검증',
    cmd: 'npm run test:freelang'
  },
  {
    num: 4,
    name: 'Bootstrap',
    desc: 'FL-Lite 자가호스팅 검증 (해시 일치)',
    cmd: 'npm run test:bootstrap'
  }
];

console.log('');
console.log('╔═══════════════════════════════════════════════════════════════════╗');
console.log('║     FreeLang-G 4-Stage Build & Test Pipeline                     ║');
console.log('╚═══════════════════════════════════════════════════════════════════╝');
console.log('');

let passCount = 0;
let failCount = 0;
const startTime = Date.now();

for (const stage of stages) {
  console.log(`[Stage ${stage.num}/4] ${stage.name}`);
  console.log(`└─ ${stage.desc}`);
  console.log(`   명령: ${stage.cmd}`);
  console.log('');

  try {
    // 각 단계 실행
    const output = execSync(stage.cmd, {
      stdio: 'pipe',
      timeout: 30000,
      encoding: 'utf-8'
    });

    console.log(`   ✅ 성공`);
    passCount++;
  } catch (e) {
    console.log(`   ❌ 실패: ${e.message.split('\n')[0]}`);
    failCount++;

    // 실패 시 중단
    console.log('');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('❌ 파이프라인 중단');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
    console.log('');
    process.exit(1);
  }

  console.log('');
}

const elapsed = ((Date.now() - startTime) / 1000).toFixed(1);

console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
console.log('📊 파이프라인 결과');
console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
console.log('');
console.log(`  ✅ 통과: ${passCount}/${stages.length} 단계`);
console.log(`  ⏱️  소요시간: ${elapsed}초`);
console.log('');

if (failCount === 0) {
  console.log('🎉 모든 단계 성공!');
  console.log('');
  console.log('의미:');
  console.log('  ✓ FreeLang-G 컴파일러는 결정론적(deterministic)');
  console.log('  ✓ 같은 입력 → 같은 출력 (해시 일치)');
  console.log('  ✓ FL-Lite 컴파일러가 자신을 컴파일 가능 (자가호스팅)');
  console.log('');
  process.exit(0);
} else {
  console.log('⚠️  일부 단계 실패');
  process.exit(1);
}
