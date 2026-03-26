#!/usr/bin/env node

import * as fs from 'fs';
import { execSync } from 'child_process';
import * as path from 'path';
import { GameCCodegen } from './codegen/game-c-codegen';
import { GameJSCodegen } from './codegen/game-js-codegen';
import { GameJavaCodegen } from './codegen/game-java-codegen';
import { Lexer, TokenBuffer } from './lexer/lexer';
import { GameParser } from './parser/game-parser';

async function runGame(filePath?: string, target: string = 'native'): Promise<void> {
  console.log('🎮 FreeLang-G - 게임 개발 언어');
  console.log('');

  try {
    // .fl 파일 읽기
    if (!filePath) {
      throw new Error('파일 경로가 필요합니다');
    }

    const source = fs.readFileSync(filePath, 'utf-8');
    console.log(`📝 파일 읽기: ${filePath}`);

    // 렉서 실행
    const lexer = new Lexer(source);
    const buffer = new TokenBuffer(lexer);
    console.log('🔤 렉싱 완료');

    // 파서 실행
    const parser = new GameParser(buffer);
    const program = parser.parseProgram();
    console.log('🌳 파싱 완료');

    // 타겟별 코드 생성
    console.log(`⚙️  타겟: ${target}`);

    if (target === 'web') {
      // JavaScript/Canvas 생성
      const jsCodegen = new GameJSCodegen();
      const { js, html } = jsCodegen.generateJS(program);
      console.log('⚙️  JavaScript 코드 생성 완료');

      // HTML 파일 생성
      const outDir = path.dirname(filePath);
      const baseName = path.basename(filePath, '.fl');
      const htmlFile = path.join(outDir, baseName + '.html');

      fs.writeFileSync(htmlFile, html!);
      console.log(`✅ HTML 파일 생성: ${htmlFile}`);
      console.log(`\n🌐 웹 게임이 생성되었습니다!`);
      console.log(`브라우저에서 열기: file://${htmlFile}`);
    } else if (target === 'android') {
      // Java/LibGDX 생성 (Android)
      const javaCodegen = new GameJavaCodegen();
      const { java, gradle } = javaCodegen.generateJava(program);
      console.log('⚙️  Java 코드 생성 완료');

      // 출력 디렉토리 생성
      const outDir = path.dirname(filePath);
      const baseName = path.basename(filePath, '.fl');
      const androidDir = path.join(outDir, baseName + '-android');
      const srcDir = path.join(androidDir, 'src', 'main', 'java', 'com', 'freelang', 'game');

      fs.mkdirSync(srcDir, { recursive: true });

      // Java 파일 생성
      const javaFile = path.join(srcDir, 'PongGame.java');
      fs.writeFileSync(javaFile, java);
      console.log(`✅ Java 파일 생성: ${javaFile}`);

      // build.gradle 생성
      const buildFile = path.join(androidDir, 'build.gradle');
      fs.writeFileSync(buildFile, gradle!);
      console.log(`✅ build.gradle 생성: ${buildFile}`);

      console.log(`\n🤖 Android 프로젝트가 생성되었습니다!`);
      console.log(`위치: ${androidDir}`);
      console.log(`빌드: gradle build`);
      console.log(`APK: gradle assembleDebug`);
    } else {
      // C/Raylib 생성 (native)
      const codegen = new GameCCodegen();
      const { c, linkFlags } = codegen.generateC(program);
      console.log('⚙️  C 코드 생성 완료');

      // 임시 C 파일 생성
      const tmpDir = '/tmp/freelang-g-' + Date.now();
      fs.mkdirSync(tmpDir, { recursive: true });

      const cFile = path.join(tmpDir, 'game.c');
      const binFile = path.join(tmpDir, 'game');

      fs.writeFileSync(cFile, c);
      console.log(`✅ C 파일 생성: ${cFile}`);

      // 컴파일
      const flags = linkFlags.join(' ');
      const compileCmd = `gcc -o ${binFile} ${cFile} ${flags}`;
      console.log(`⚙️  컴파일: gcc ...`);

      try {
        execSync(compileCmd, { stdio: 'inherit' });
      } catch (e) {
        console.error(`❌ 컴파일 실패: Raylib가 설치되어 있는지 확인하세요`);
        console.log(`설치: apt install libraylib-dev 또는 brew install raylib`);
        process.exit(1);
      }

      // 실행
      console.log(`\n🚀 게임 실행...`);
      execSync(binFile, { stdio: 'inherit' });
    }

  } catch (e) {
    console.error(`❌ 오류: ${(e as Error).message}`);
    process.exit(1);
  }
}

function printUsage() {
  console.log(`
FreeLang-G 게임 개발 언어

사용법:
  nexusg run <file.fl>                 C/Raylib 게임 실행 (기본)
  nexusg run --target native <file>    C/Raylib 게임 실행
  nexusg run --target web <file>       HTML5 Canvas 웹 게임 생성
  nexusg run --target android <file>   Java/LibGDX Android 앱 생성
  nexusg --version                     버전
  nexusg --help                        도움말
`);
}

async function main() {
  const args = process.argv.slice(2);

  if (args.length === 0 || args[0] === 'run') {
    let filePath = args[1];
    let target = 'native';

    // --target 플래그 처리
    if (args[1] === '--target' && args[2]) {
      target = args[2];
      filePath = args[3];
    }

    if (!filePath) {
      console.error('❌ 파일 경로를 지정하세요');
      printUsage();
      process.exit(1);
    }

    await runGame(filePath, target);
  } else if (args[0] === '--help' || args[0] === '-h') {
    printUsage();
  } else if (args[0] === '--version' || args[0] === '-v') {
    console.log('FreeLang-G 1.0.0');
  } else {
    console.error(`❌ 알 수 없는 명령어: ${args[0]}`);
    printUsage();
    process.exit(1);
  }
}

main().catch(console.error);
