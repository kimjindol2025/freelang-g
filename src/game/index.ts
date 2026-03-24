#!/usr/bin/env node

import * as fs from 'fs';
import { execSync } from 'child_process';
import * as path from 'path';
import { GameCCodegen } from './codegen/game-c-codegen';
import { Lexer, TokenBuffer } from './lexer/lexer';
import { GameParser } from './parser/game-parser';

async function runGame(filePath?: string): Promise<void> {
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

    // 코드젠 실행
    const codegen = new GameCCodegen();
    const { c, linkFlags } = codegen.generateC(program);
    console.log('⚙️  코드 생성 완료');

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

  } catch (e) {
    console.error(`❌ 오류: ${(e as Error).message}`);
    process.exit(1);
  }
}

function printUsage() {
  console.log(`
FreeLang-G 게임 개발 언어

사용법:
  nexusg run              게임 실행 (기본)
  nexusg --version       버전
  nexusg --help         도움말
`);
}

async function main() {
  const args = process.argv.slice(2);

  if (args.length === 0 || args[0] === 'run') {
    const filePath = args[1];
    if (!filePath) {
      console.error('❌ 파일 경로를 지정하세요');
      printUsage();
      process.exit(1);
    }
    await runGame(filePath);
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
