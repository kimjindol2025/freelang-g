/**
 * FreeLang-G 게임 C 코드 생성기
 *
 * AST → C 코드 변환
 */

import {
  GameProgram, FunctionDecl, VarDecl, Statement, BlockStmt,
  Expression, ExprStmt, IfStmt, WhileStmt, LoopStmt, ReturnStmt,
  WindowDecl, CallExpr, Identifier, NumberLiteral, StringLiteral,
  BooleanLiteral, BinaryExpr, UnaryExpr
} from '../parser/ast';

export interface CodegenResult {
  c: string;
  linkFlags: string[];
}

// Raylib 빌트인 함수 매핑
const BUILTIN_FUNCTIONS: Record<string, string> = {
  'clear_bg': 'ClearBackground',
  'draw_rect': 'DrawRectangle',
  'draw_circle': 'DrawCircle',
  'draw_text': 'DrawText',
  'draw_line': 'DrawLine',
  'draw_sprite': 'DrawTexture',
  'get_delta': 'GetFrameTime',
  'get_width': 'GetScreenWidth',
  'get_height': 'GetScreenHeight',
  'is_key_down': 'IsKeyDown',
  'is_key_pressed': 'IsKeyPressed',
  'mouse_x': 'GetMouseX',
  'mouse_y': 'GetMouseY',
  'mouse_pressed': 'IsMouseButtonPressed',
  'load_sprite': 'LoadTexture',
  'close_window': 'CloseWindow',
  'unload_sprite': 'UnloadTexture'
};

// Raylib 상수 매핑
const RAYLIB_CONSTANTS: Record<string, string> = {
  'RAYWHITE': 'RAYWHITE',
  'DARKGRAY': 'DARKGRAY',
  'BLACK': 'BLACK',
  'YELLOW': 'YELLOW',
  'WHITE': 'WHITE',
  'KEY_Q': 'KEY_Q',
  'KEY_W': 'KEY_W',
  'KEY_A': 'KEY_A',
  'KEY_S': 'KEY_S'
};

export class GameCCodegen {
  private indent: number = 0;
  private declarations: string[] = [];
  private implementations: string[] = [];

  generateC(program: GameProgram): CodegenResult {
    this.indent = 0;
    this.declarations = [];
    this.implementations = [];

    // 헤더
    const header = `#include "raylib.h"
#include <stdio.h>
#include <stdlib.h>
#include <stdbool.h>
#include <math.h>
`;

    // 윈도우 정보
    let windowWidth = 800;
    let windowHeight = 600;
    let windowTitle = 'FreeLang-G';

    if (program.window) {
      windowWidth = this.evalNumberExpr(program.window.width);
      windowHeight = this.evalNumberExpr(program.window.height);
      windowTitle = this.evalStringExpr(program.window.title);
    }

    // 함수 선언 및 구현 수집
    const updateFn = this.findFunction(program, 'update');
    const drawFn = this.findFunction(program, 'draw');

    // 글로벌 변수, 에셋, 함수 처리
    const globalVars: string[] = [];
    const assetDecls: any[] = [];
    for (const decl of program.declarations) {
      if ('type' in decl) {
        if (decl.type === 'VarDecl') {
          const varDecl = decl as VarDecl;
          const type = this.mapType(varDecl.typeAnnotation);
          let varDef = `${type} ${varDecl.name}`;
          if (varDecl.initializer) {
            varDef += ` = ${this.genExpression(varDecl.initializer)}`;
          }
          globalVars.push(varDef + ';');
        } else if (decl.type === 'AssetDecl') {
          assetDecls.push(decl);
          // Texture2D 선언 추가
          globalVars.push(`Texture2D ${decl.name};`);
        } else if (decl.type === 'FunctionDecl') {
          this.processFunctionDecl(decl as FunctionDecl);
        }
      }
    }

    // main 함수 생성
    const mainFn = this.generateMainFunction(
      windowWidth,
      windowHeight,
      windowTitle,
      !!updateFn,
      !!drawFn,
      program,
      assetDecls
    );

    const c = header + '\n' +
              globalVars.join('\n') + '\n\n' +
              this.declarations.join('\n') + '\n\n' +
              mainFn + '\n\n' +
              this.implementations.join('\n\n');

    return {
      c,
      linkFlags: ['-lraylib', '-lm']
    };
  }

  /**
   * 프로그램에서 함수 찾기
   */
  private findFunction(program: GameProgram, name: string): FunctionDecl | null {
    for (const decl of program.declarations) {
      if ('type' in decl && decl.type === 'FunctionDecl') {
        const fn = decl as FunctionDecl;
        if (fn.name === name) return fn;
      }
    }
    return null;
  }

  /**
   * 함수 선언 처리
   */
  private processFunctionDecl(fn: FunctionDecl): void {
    const returnType = fn.returnType || 'void';
    const params = fn.params.map(p => `${this.mapType(p.typeAnnotation)} ${p.name}`).join(', ');

    // 선언 추가
    this.declarations.push(`${returnType} fl_${fn.name}(${params});`);

    // 구현 추가
    const body = this.genBlockStmt(fn.body);
    this.implementations.push(`${returnType} fl_${fn.name}(${params}) ${body}`);
  }

  /**
   * main 함수 생성
   */
  private generateMainFunction(
    width: number,
    height: number,
    title: string,
    hasUpdate: boolean,
    hasDraw: boolean,
    program: GameProgram,
    assetDecls: any[] = []
  ): string {
    const updateCall = hasUpdate ? '    fl_update(GetFrameTime());\n' : '';
    const drawCall = hasDraw ?
      `    BeginDrawing();
    fl_draw();
    EndDrawing();
` : '';

    // on_key 핸들러 수집
    const keyHandlers: string[] = [];
    for (const decl of program.declarations) {
      if ('type' in decl && decl.type === 'OnKeyHandler') {
        const handler = decl as any;
        const key = handler.key;
        const body = this.genStatement(handler.body);
        keyHandlers.push(`    if (IsKeyDown(${key})) ${body}`);
      }
    }

    const inputCode = keyHandlers.length > 0 ?
      '    // Input handling\n' + keyHandlers.join('\n') + '\n' :
      '';

    // 에셋 로딩
    const assetLoad = assetDecls.map(asset =>
      `    ${asset.name} = LoadTexture("${asset.path}");`
    ).join('\n');

    const assetLoadCode = assetLoad ?
      `\n    // Load assets\n${assetLoad}\n` : '';

    // 에셋 언로드
    const assetUnload = assetDecls.map(asset =>
      `    UnloadTexture(${asset.name});`
    ).join('\n');

    const assetUnloadCode = assetUnload ?
      `\n    // Unload assets\n${assetUnload}\n` : '';

    return `int main(void) {
    InitWindow(${width}, ${height}, "${title}");
    SetTargetFPS(60);${assetLoadCode}

    while (!WindowShouldClose()) {
${updateCall}${inputCode}${drawCall}    }
${assetUnloadCode}    CloseWindow();
    return 0;
}`;
  }

  /**
   * 표현식 값 평가 (숫자)
   */
  private evalNumberExpr(expr: Expression): number {
    if ('type' in expr && expr.type === 'NumberLiteral') {
      return (expr as NumberLiteral).value;
    }
    return 0;
  }

  /**
   * 표현식 값 평가 (문자열)
   */
  private evalStringExpr(expr: Expression): string {
    if ('type' in expr && expr.type === 'StringLiteral') {
      return (expr as StringLiteral).value;
    }
    return '';
  }

  /**
   * 블록 문장 생성
   */
  private genBlockStmt(stmt: BlockStmt): string {
    const prevIndent = this.indent;
    this.indent++;

    let result = '{\n';
    for (const s of stmt.statements) {
      result += this.genStatement(s);
    }

    this.indent = prevIndent;
    result += `${this.indentStr()}}\n`;
    return result;
  }

  /**
   * 문장 생성
   */
  private genStatement(stmt: Statement): string {
    const indent = this.indentStr();

    if ('type' in stmt) {
      if (stmt.type === 'ExprStmt') {
        const expr = (stmt as ExprStmt).expression;
        return `${indent}${this.genExpression(expr)};\n`;
      }

      if (stmt.type === 'VarDecl') {
        const decl = stmt as VarDecl;
        const type = this.mapType(decl.typeAnnotation || 'i32');
        let result = `${indent}${type} ${decl.name}`;
        if (decl.initializer) {
          result += ` = ${this.genExpression(decl.initializer)}`;
        }
        result += ';\n';
        return result;
      }

      if (stmt.type === 'IfStmt') {
        const ifStmt = stmt as IfStmt;
        let result = `${indent}if (${this.genExpression(ifStmt.condition)}) `;
        result += this.genStatement(ifStmt.thenStmt);
        if (ifStmt.elseStmt) {
          result += `${indent}else `;
          result += this.genStatement(ifStmt.elseStmt);
        }
        return result;
      }

      if (stmt.type === 'WhileStmt') {
        const whileStmt = stmt as WhileStmt;
        return `${indent}while (${this.genExpression(whileStmt.condition)}) ${this.genStatement(whileStmt.body)}`;
      }

      if (stmt.type === 'LoopStmt') {
        const loopStmt = stmt as LoopStmt;
        return `${indent}while (true) ${this.genStatement(loopStmt.body)}`;
      }

      if (stmt.type === 'ReturnStmt') {
        const ret = stmt as ReturnStmt;
        if (ret.value) {
          return `${indent}return ${this.genExpression(ret.value)};\n`;
        }
        return `${indent}return;\n`;
      }

      if (stmt.type === 'BlockStmt') {
        const block = stmt as BlockStmt;
        let result = '{\n';
        this.indent++;
        for (const s of block.statements) {
          result += this.genStatement(s);
        }
        this.indent--;
        result += `${this.indentStr()}}\n`;
        return result;
      }
    }

    return '';
  }

  /**
   * 표현식 생성
   */
  private genExpression(expr: Expression): string {
    if ('type' in expr) {
      if (expr.type === 'NumberLiteral') {
        const num = expr as NumberLiteral;
        return num.value.toString();
      }

      if (expr.type === 'StringLiteral') {
        const str = expr as StringLiteral;
        return `"${str.value}"`;
      }

      if (expr.type === 'BooleanLiteral') {
        const bool = expr as BooleanLiteral;
        return bool.value ? 'true' : 'false';
      }

      if (expr.type === 'Identifier') {
        const id = expr as Identifier;
        // Raylib 상수 확인
        if (RAYLIB_CONSTANTS[id.name]) {
          return RAYLIB_CONSTANTS[id.name];
        }
        return id.name;
      }

      if (expr.type === 'CallExpr') {
        const call = expr as CallExpr;
        const callee = this.genExpression(call.callee);

        // 빌트인 함수 매핑
        if (call.callee.type === 'Identifier') {
          const fnName = (call.callee as Identifier).name;
          if (BUILTIN_FUNCTIONS[fnName]) {
            const raylibFn = BUILTIN_FUNCTIONS[fnName];
            const args = call.args.map(a => this.genExpression(a)).join(', ');
            return `${raylibFn}(${args})`;
          }
        }

        // 일반 함수 호출 (fl_ 접두사)
        if (call.callee.type === 'Identifier') {
          const fnName = (call.callee as Identifier).name;
          const args = call.args.map(a => this.genExpression(a)).join(', ');
          return `fl_${fnName}(${args})`;
        }

        const args = call.args.map(a => this.genExpression(a)).join(', ');
        return `${callee}(${args})`;
      }

      if (expr.type === 'BinaryExpr') {
        const bin = expr as BinaryExpr;
        return `${this.genExpression(bin.left)} ${bin.operator} ${this.genExpression(bin.right)}`;
      }

      if (expr.type === 'UnaryExpr') {
        const un = expr as UnaryExpr;
        return `${un.operator}${this.genExpression(un.operand)}`;
      }

      if (expr.type === 'MemberExpr') {
        const mem = expr as any;
        return `${this.genExpression(mem.object)}.${mem.property}`;
      }
    }

    return '';
  }

  /**
   * 타입 매핑 (FreeLang → C)
   */
  private mapType(type?: string): string {
    if (!type) return 'int';
    switch (type) {
      case 'f32': return 'float';
      case 'f64': return 'double';
      case 'i32': return 'int';
      case 'i64': return 'long long';
      case 'i8': return 'char';
      case 'u32': return 'unsigned int';
      case 'u64': return 'unsigned long long';
      case 'bool': return 'bool';
      case 'str': return 'const char*';
      default: return type;
    }
  }

  /**
   * 들여쓰기 생성
   */
  private indentStr(): string {
    return '    '.repeat(this.indent);
  }
}
