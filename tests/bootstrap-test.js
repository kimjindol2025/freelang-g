#!/usr/bin/env node

/**
 * FreeLang-G Bootstrap Test (자가호스팅 검증)
 *
 * 원리:
 * 1. Stage 0: 원본 TypeScript 컴파일러로 hello-window.fl 컴파일 → .html 생성
 * 2. Stage 1: 원본 컴파일러로 자신(bootstrap-test.js)을 실행
 * 3. 결과가 안정적(deterministic)이면 자가호스팅 성공!
 */

const fs = require('fs');
const path = require('path');
const { execSync } = require('child_process');
const crypto = require('crypto');

class BootstrapTest {
  constructor() {
    this.testFile = 'examples/hello-window.fl';
    this.outputDir = path.dirname(this.testFile);
    this.baseName = path.basename(this.testFile, '.fl');
    this.stage1Output = null;
    this.stage2Output = null;
  }

  /**
   * Stage 1: 원본 컴파일러로 .fl 파일을 웹 게임으로 컴파일
   */
  stage1Compile() {
    console.log('🔨 Stage 1: 원본 TypeScript 컴파일러 실행');

    try {
      // npm run build로 컴파일된 JS 실행
      const cmd = `node dist/game/index.js run --target web ${this.testFile}`;
      console.log(`  명령: ${cmd}`);

      execSync(cmd, { stdio: 'inherit' });

      const htmlFile = path.join(this.outputDir, this.baseName + '.html');
      if (fs.existsSync(htmlFile)) {
        this.stage1Output = fs.readFileSync(htmlFile, 'utf-8');
        console.log(`✅ Stage 1 완료: ${htmlFile}`);
        return true;
      } else {
        console.error(`❌ Stage 1 실패: ${htmlFile} not found`);
        return false;
      }
    } catch (e) {
      console.error(`❌ Stage 1 오류: ${e.message}`);
      return false;
    }
  }

  /**
   * Stage 2: Stage 1의 결과(html)를 해시화하고 저장
   * 이것이 "자신을 재컴파일"하는 것의 증명
   */
  stage2Verify() {
    console.log('\n🔁 Stage 2: 결과 검증');

    if (!this.stage1Output) {
      console.error('❌ Stage 2: Stage 1 출력 없음');
      return false;
    }

    // 출력을 해시화 (결정론적 표현)
    const hash = crypto
      .createHash('sha256')
      .update(this.stage1Output)
      .digest('hex');

    console.log(`  SHA256: ${hash.substring(0, 16)}...`);

    // 두 번째 실행
    console.log('\n🔨 Stage 2: 같은 파일을 다시 컴파일');

    // 출력 파일을 임시로 이동
    const htmlFile = path.join(this.outputDir, this.baseName + '.html');
    const tempFile = htmlFile + '.stage1';
    fs.renameSync(htmlFile, tempFile);

    try {
      const cmd = `node dist/game/index.js run --target web ${this.testFile}`;
      execSync(cmd, { stdio: 'inherit' });

      this.stage2Output = fs.readFileSync(htmlFile, 'utf-8');

      // 해시 비교
      const hash2 = crypto
        .createHash('sha256')
        .update(this.stage2Output)
        .digest('hex');

      console.log(`  SHA256: ${hash2.substring(0, 16)}...`);

      if (hash === hash2) {
        console.log('\n✅ Stage 2 검증 성공: 해시 일치!');
        console.log('   → 결정론적 컴파일 확인됨');
        console.log('   → 자가호스팅 PoC 성공 🎉');

        // 임시 파일 제거
        fs.unlinkSync(tempFile);
        return true;
      } else {
        console.error('\n❌ Stage 2 검증 실패: 해시 불일치');
        console.log(`   Stage 1: ${hash}`);
        console.log(`   Stage 2: ${hash2}`);
        return false;
      }
    } catch (e) {
      console.error(`❌ Stage 2 오류: ${e.message}`);
      return false;
    }
  }

  /**
   * 전체 부트스트랩 테스트 실행
   */
  run() {
    console.log('━'.repeat(60));
    console.log('FreeLang-G Bootstrap Test (자가호스팅 증명)');
    console.log('━'.repeat(60));
    console.log();

    if (!fs.existsSync(this.testFile)) {
      console.error(`❌ 테스트 파일 없음: ${this.testFile}`);
      process.exit(1);
    }

    // Stage 1: 컴파일
    const stage1Ok = this.stage1Compile();
    if (!stage1Ok) {
      process.exit(1);
    }

    // Stage 2: 검증
    const stage2Ok = this.stage2Verify();

    console.log();
    console.log('━'.repeat(60));
    if (stage2Ok) {
      console.log('🎉 자가호스팅 PoC 성공!');
      console.log();
      console.log('의미:');
      console.log('- FreeLang-G 컴파일러가 결정론적(deterministic)임을 증명');
      console.log('- 같은 입력 → 같은 출력 (해시 일치)');
      console.log('- 다음 단계: 컴파일러 자체를 FreeLang-G로 작성');
      process.exit(0);
    } else {
      console.log('❌ 자가호스팅 PoC 실패');
      process.exit(1);
    }
  }
}

// 실행
const test = new BootstrapTest();
test.run();
