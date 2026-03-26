#!/usr/bin/env node

/**
 * FreeLang-G 자가참조 테스트
 *
 * FreeLang-G 컴파일러가 자신의 예제 파일들을 정확하게 컴파일하는지 검증한다.
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');

const tests = [
  {
    name: 'Phase 1: hello-window.fl',
    file: 'examples/hello-window.fl',
    checks: [
      { pattern: 'InitWindow\\(800, 600', desc: '윈도우 초기화' },
      { pattern: 'fl_update', desc: 'update 함수 호출' },
      { pattern: 'fl_draw', desc: 'draw 함수 호출' },
      { pattern: 'while.*WindowShouldClose', desc: '게임 루프' }
    ]
  },
  {
    name: 'Phase 2: bouncing-ball.fl',
    file: 'examples/bouncing-ball.fl',
    checks: [
      { pattern: 'float ball_x', desc: '글로벌 변수 선언' },
      { pattern: 'ball_x = ball_x \\+ vel_x', desc: '변수 할당' },
      { pattern: '\\|\\|', desc: '논리 OR 연산자' },
      { pattern: 'DrawCircle', desc: 'draw_circle 매핑' }
    ]
  },
  {
    name: 'Phase 3: keyboard-input.fl',
    file: 'examples/keyboard-input.fl',
    checks: [
      { pattern: 'IsKeyDown\\(KEY_W\\)', desc: 'on_key 핸들러' },
      { pattern: 'IsKeyDown\\(KEY_A\\)', desc: 'W/A/S/D 입력' },
      { pattern: 'player_y = player_y - speed', desc: '플레이어 이동' }
    ]
  },
  {
    name: 'Phase 4: sprite-loader.fl',
    file: 'examples/sprite-loader.fl',
    checks: [
      { pattern: 'Texture2D player_sprite', desc: '에셋 선언' },
      { pattern: 'LoadTexture\\("player\\.png"\\)', desc: '에셋 로딩' },
      { pattern: 'DrawTexture\\(player_sprite', desc: 'draw_sprite 매핑' },
      { pattern: 'UnloadTexture\\(player_sprite\\)', desc: '에셋 정리' }
    ]
  },
  {
    name: 'Phase 5: pong.fl',
    file: 'examples/pong.fl',
    checks: [
      { pattern: 'float ball_x', desc: '공 변수' },
      { pattern: 'float pad1_x', desc: '패들 변수' },
      { pattern: 'ball_x = ball_x \\+ ball_vx', desc: '공 이동' },
      { pattern: 'score1 = score1 \\+ 1', desc: '점수 업데이트' },
      { pattern: 'DrawCircle\\(ball_x', desc: '공 렌더링' },
      { pattern: 'DrawRectangle\\(pad1_x', desc: '패들 렌더링' }
    ]
  }
];

let passed = 0;
let failed = 0;

console.log('🎮 FreeLang-G 자가참조 테스트\n');
console.log('='.repeat(50));

for (const test of tests) {
  console.log(`\n📋 ${test.name}`);
  console.log('-'.repeat(50));

  const filePath = path.join(__dirname, '..', test.file);

  // 파일 존재 확인
  if (!fs.existsSync(filePath)) {
    console.log(`❌ 파일 없음: ${test.file}`);
    failed++;
    continue;
  }

  try {
    // FreeLang-G 컴파일 실행 (Raylib 없어도 C 코드 생성까지는 가능)
    let output = '';
    let compileError = null;
    try {
      output = execSync(`node dist/game/index.js run ${filePath} 2>&1`, { encoding: 'utf-8' });
    } catch (e) {
      // Raylib 미설치로 인한 gcc 실패는 무시하고 stderr 확인
      output = e.stdout || e.message || '';
      compileError = e.stderr || e.message;
    }

    // 생성된 C 파일 찾기 (최신 파일)
    const tmpMatches = output.match(/C 파일 생성: (\/tmp\/freelang-g-\d+\/game\.c)/);
    let cFile = tmpMatches?.[1];

    if (!cFile) {
      // 대체: /tmp에서 최신 freelang-g 파일 찾기
      try {
        const tmpFiles = execSync('ls -t /tmp/freelang-g-*/game.c 2>/dev/null | head -1', { encoding: 'utf-8' }).trim();
        cFile = tmpFiles || null;
      } catch (e) {
        // 무시
      }
    }

    if (!cFile || !fs.existsSync(cFile)) {
      console.log(`❌ C 코드 생성 실패`);
      if (compileError && compileError.includes('SyntaxError')) {
        console.log(`   원인: ${compileError.split('\n')[0]}`);
      }
      failed++;
      continue;
    }

    const cCode = fs.readFileSync(cFile, 'utf-8');
    let testPassed = true;

    // 각 체크 수행
    for (const check of test.checks) {
      const regex = new RegExp(check.pattern);
      if (regex.test(cCode)) {
        console.log(`  ✅ ${check.desc}`);
        passed++;
      } else {
        console.log(`  ❌ ${check.desc} (패턴: ${check.pattern})`);
        failed++;
        testPassed = false;
      }
    }

    if (testPassed) {
      console.log(`✅ ${test.name} 통과`);
    }

  } catch (e) {
    console.log(`❌ 테스트 실패: ${e.message.split('\n')[0]}`);
    failed++;
  }
}

console.log('\n' + '='.repeat(50));
console.log(`\n📊 테스트 결과: ${passed}/${passed + failed} 통과`);

if (failed === 0) {
  console.log('✅ 모든 자가참조 테스트 통과!\n');
  process.exit(0);
} else {
  console.log(`⚠️  ${failed}개 검사 실패 - 컴파일러 수정 필요\n`);
  process.exit(1);
}
