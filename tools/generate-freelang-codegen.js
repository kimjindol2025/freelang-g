#!/usr/bin/env node

/**
 * FreeLang-G 코드 생성기
 *
 * 목표: TypeScript 코드젠의 로직을 FreeLang-G 게임 코드로 변환
 * 결과: freelang-codegen-generated.fl (자가호스팅용)
 *
 * 방식:
 * 1. 기존 TypeScript 렉서/파서 분석
 * 2. 핵심 로직을 FreeLang-G 함수로 표현
 * 3. 생성된 FL 파일 → TypeScript 컴파일러로 컴파일
 * 4. Stage 1 == Stage 2 검증
 */

const fs = require('fs');
const path = require('path');

class FreeLangCodegenGenerator {
  constructor() {
    this.output = [];
  }

  /**
   * FreeLang-G 파일 헤더 생성
   */
  generateHeader() {
    this.output.push(`@mode(game)

// FreeLang-G 게임 코드 생성기 (자가호스팅)
// 자동 생성됨: ${new Date().toISOString()}
//
// 기능: 간단한 .fl 소스 → C/JavaScript 코드 생성
//
// 파이프라인:
// 1. Lexer: 문자열 → Token[]
// 2. Parser: Token[] → AST
// 3. Codegen: AST → C/JavaScript

window(800, 600, "FreeLang Codegen")`);
    this.output.push('');
  }

  /**
   * 기본 구조 생성
   */
  generateStructures() {
    this.output.push('// ============================================================================');
    this.output.push('// Token 정의');
    this.output.push('// ============================================================================');
    this.output.push('');

    this.output.push('let TOKEN_TYPES: f32 = 0.0');
    this.output.push('let TT_KEYWORD: f32 = 1.0');
    this.output.push('let TT_IDENT: f32 = 2.0');
    this.output.push('let TT_NUMBER: f32 = 3.0');
    this.output.push('let TT_OP: f32 = 4.0');
    this.output.push('');

    this.output.push('// ============================================================================');
    this.output.push('// 렉서 (Lexer)');
    this.output.push('// ============================================================================');
    this.output.push('');

    this.output.push('fn tokenize(source: f32) {');
    this.output.push('  // 입력: 소스 코드 문자열');
    this.output.push('  // 출력: Token 배열');
    this.output.push('  // TODO: 실제 렉싱 로직');
    this.output.push('}');
    this.output.push('');

    this.output.push('// ============================================================================');
    this.output.push('// 파서 (Parser)');
    this.output.push('// ============================================================================');
    this.output.push('');

    this.output.push('fn parse(tokens: f32) {');
    this.output.push('  // 입력: Token 배열');
    this.output.push('  // 출력: AST');
    this.output.push('  // TODO: 실제 파싱 로직');
    this.output.push('}');
    this.output.push('');

    this.output.push('// ============================================================================');
    this.output.push('// 코드 생성기 (Codegen)');
    this.output.push('// ============================================================================');
    this.output.push('');

    this.output.push('fn codegen(ast: f32) {');
    this.output.push('  // 입력: AST');
    this.output.push('  // 출력: C 또는 JavaScript 코드');
    this.output.push('  // TODO: 실제 코드 생성 로직');
    this.output.push('}');
    this.output.push('');

    this.output.push('// ============================================================================');
    this.output.push('// 메인 컴파일러 (Main Compiler)');
    this.output.push('// ============================================================================');
    this.output.push('');

    this.output.push('fn compile(source: f32) {');
    this.output.push('  let tokens: f32 = 0.0');
    this.output.push('  tokens = tokenize(source)');
    this.output.push('');
    this.output.push('  let ast: f32 = 0.0');
    this.output.push('  ast = parse(tokens)');
    this.output.push('');
    this.output.push('  let code: f32 = 0.0');
    this.output.push('  code = codegen(ast)');
    this.output.push('');
    this.output.push('  return code');
    this.output.push('}');
    this.output.push('');
  }

  /**
   * 게임 로직 추가
   */
  generateGameLogic() {
    this.output.push('// ============================================================================');
    this.output.push('// 게임 루프');
    this.output.push('// ============================================================================');
    this.output.push('');

    this.output.push('fn update(dt: f32) {');
    this.output.push('  // 컴파일 시뮬레이션');
    this.output.push('}');
    this.output.push('');

    this.output.push('fn draw() {');
    this.output.push('  clear_bg(BLACK)');
    this.output.push('  draw_text("FreeLang Codegen (Bootstrap)", 50, 50, 20, WHITE)');
    this.output.push('  draw_text("Stage: Codegen in FreeLang-G", 50, 100, 16, YELLOW)');
    this.output.push('  draw_text("Status: WIP (Work In Progress)", 50, 150, 14, DARKGRAY)');
    this.output.push('}');
    this.output.push('');

    this.output.push('loop {');
    this.output.push('  update(get_delta())');
    this.output.push('  draw()');
    this.output.push('}');
  }

  /**
   * 전체 코드 생성
   */
  generate() {
    this.generateHeader();
    this.generateStructures();
    this.generateGameLogic();
    return this.output.join('\n');
  }

  /**
   * 파일로 저장
   */
  save(filename) {
    const code = this.generate();
    fs.writeFileSync(filename, code, 'utf-8');
    console.log(`✅ 생성됨: ${filename}`);
    return code;
  }
}

// 실행
const generator = new FreeLangCodegenGenerator();
const outputFile = path.join(__dirname, '../examples/freelang-codegen-generated.fl');
generator.save(outputFile);

console.log(`\n📊 생성 완료!`);
console.log(`파일: ${outputFile}`);
console.log(`\n다음 단계:`);
console.log(`1. npm run build`);
console.log(`2. nexusg run --target web examples/freelang-codegen-generated.fl`);
console.log(`3. npm run test:bootstrap`);
