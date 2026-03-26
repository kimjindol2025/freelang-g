/**
 * FreeLang-G 게임 Java(LibGDX) 코드 생성기
 *
 * AST → Android/LibGDX Java 변환
 */

import {
  GameProgram, FunctionDecl, VarDecl, Statement, BlockStmt,
  Expression, ExprStmt, IfStmt, WhileStmt, LoopStmt, ReturnStmt,
  WindowDecl, CallExpr, Identifier, NumberLiteral, StringLiteral,
  BooleanLiteral, BinaryExpr, UnaryExpr, OnKeyHandler
} from '../parser/ast';

export interface CodegenResult {
  java: string;
  gradle?: string;
}

// FreeLang 빌트인 함수 → LibGDX Java 매핑
const BUILTIN_FUNCTIONS: Record<string, string> = {
  'clear_bg': 'clearBackground',
  'draw_rect': 'drawRect',
  'draw_circle': 'drawCircle',
  'draw_text': 'drawText',
  'draw_line': 'drawLine',
  'is_key_down': 'isKeyDown',
  'is_key_pressed': 'isKeyPressed',
  'get_delta': 'getDeltaTime',
  'get_width': 'getScreenWidth',
  'get_height': 'getScreenHeight',
  'mouse_x': 'getMouseX',
  'mouse_y': 'getMouseY',
  'close_window': 'closeWindow'
};

// Raylib 색상 상수 → 16진수 RGB
const RAYLIB_CONSTANTS: Record<string, string> = {
  'RAYWHITE': '0xf5f5f5ff',
  'DARKGRAY': '0x808080ff',
  'BLACK': '0x000000ff',
  'YELLOW': '0xffffff00',
  'WHITE': '0xffffffff',
  'RED': '0xff0000ff',
  'GREEN': '0x00ff00ff',
  'BLUE': '0x0000ffff',
  'ORANGE': '0xffa500ff'
};

export class GameJavaCodegen {
  private indent: number = 0;
  private javaCode: string[] = [];

  generateJava(program: GameProgram): CodegenResult {
    this.indent = 0;
    this.javaCode = [];

    // 윈도우 정보
    let windowWidth = 800;
    let windowHeight = 600;
    let windowTitle = 'FreeLang-G Game';

    if (program.window) {
      windowWidth = this.evalNumberExpr(program.window.width);
      windowHeight = this.evalNumberExpr(program.window.height);
      windowTitle = this.evalStringExpr(program.window.title);
    }

    // 함수 찾기
    const updateFn = this.findFunction(program, 'update');
    const drawFn = this.findFunction(program, 'draw');

    // 글로벌 변수 수집
    const globalVars: VarDecl[] = [];
    const onKeyHandlers: OnKeyHandler[] = [];

    for (const decl of program.declarations) {
      if ('type' in decl) {
        if (decl.type === 'VarDecl') {
          globalVars.push(decl as VarDecl);
        } else if (decl.type === 'OnKeyHandler') {
          onKeyHandlers.push(decl as OnKeyHandler);
        }
      }
    }

    // Java 클래스 생성
    const java = this.generateGameClass(
      windowWidth,
      windowHeight,
      windowTitle,
      globalVars,
      updateFn,
      drawFn,
      onKeyHandlers
    );

    // build.gradle 생성
    const gradle = this.generateGradle(windowTitle);

    return { java, gradle };
  }

  /**
   * LibGDX 게임 클래스 생성
   */
  private generateGameClass(
    width: number,
    height: number,
    title: string,
    globalVars: VarDecl[],
    updateFn: FunctionDecl | null,
    drawFn: FunctionDecl | null,
    onKeyHandlers: OnKeyHandler[]
  ): string {
    const lines: string[] = [];

    // 패키지 및 import
    lines.push('package com.freelang.game;');
    lines.push('');
    lines.push('import com.badlogic.gdx.ApplicationAdapter;');
    lines.push('import com.badlogic.gdx.Gdx;');
    lines.push('import com.badlogic.gdx.Input;');
    lines.push('import com.badlogic.gdx.graphics.GL20;');
    lines.push('import com.badlogic.gdx.graphics.g2d.SpriteBatch;');
    lines.push('import com.badlogic.gdx.graphics.glutils.ShapeRenderer;');
    lines.push('import com.badlogic.gdx.graphics.Color;');
    lines.push('');

    // 클래스 선언
    lines.push('public class PongGame extends ApplicationAdapter {');
    this.indent = 1;

    // SpriteBatch와 ShapeRenderer
    lines.push(this.ind() + 'private SpriteBatch batch;');
    lines.push(this.ind() + 'private ShapeRenderer shapeRenderer;');
    lines.push('');

    // 글로벌 변수
    lines.push(this.ind() + '// Global variables');
    for (const varDecl of globalVars) {
      let varDef = `private float ${varDecl.name}`;
      if (varDecl.initializer) {
        varDef += ` = ${this.genExpression(varDecl.initializer)}f`;
      }
      lines.push(this.ind() + varDef + ';');
    }
    lines.push('');

    // create() 메서드
    lines.push(this.ind() + '@Override');
    lines.push(this.ind() + 'public void create() {');
    this.indent++;
    lines.push(this.ind() + 'batch = new SpriteBatch();');
    lines.push(this.ind() + 'shapeRenderer = new ShapeRenderer();');
    lines.push(this.ind() + 'shapeRenderer.setAutoShapeType(true);');
    this.indent--;
    lines.push(this.ind() + '}');
    lines.push('');

    // render() 메서드
    lines.push(this.ind() + '@Override');
    lines.push(this.ind() + 'public void render() {');
    this.indent++;

    // 배경 클리어
    lines.push(this.ind() + 'Gdx.gl.glClearColor(0, 0, 0, 1);');
    lines.push(this.ind() + 'Gdx.gl.glClear(GL20.GL_COLOR_BUFFER_BIT);');
    lines.push('');

    // 델타 타임
    lines.push(this.ind() + 'float deltaTime = Gdx.graphics.getDeltaTime();');
    lines.push('');

    // update 호출
    if (updateFn) {
      lines.push(this.ind() + 'fl_update(deltaTime);');
    }

    // 입력 처리
    lines.push('');
    lines.push(this.ind() + '// Input handling');
    for (const handler of onKeyHandlers) {
      const keyName = this.getKeyName(handler.key);
      const gdxKey = this.getGdxKeyConstant(keyName);
      lines.push(this.ind() + `if (Gdx.input.isKeyPressed(Input.Keys.${gdxKey})) {`);
      this.indent++;
      lines.push(this.ind() + this.genBlockStmt(handler.body as BlockStmt, this.indent).trim());
      this.indent--;
      lines.push(this.ind() + '}');
    }

    // 렌더링
    lines.push('');
    lines.push(this.ind() + '// Rendering');
    if (drawFn) {
      lines.push(this.ind() + 'batch.begin();');
      lines.push(this.ind() + 'fl_draw();');
      lines.push(this.ind() + 'batch.end();');
      lines.push('');
      lines.push(this.ind() + 'shapeRenderer.begin(ShapeRenderer.ShapeType.Filled);');
      lines.push(this.ind() + 'shapeRenderer.end();');
    }

    this.indent--;
    lines.push(this.ind() + '}');
    lines.push('');

    // dispose() 메서드
    lines.push(this.ind() + '@Override');
    lines.push(this.ind() + 'public void dispose() {');
    this.indent++;
    lines.push(this.ind() + 'batch.dispose();');
    lines.push(this.ind() + 'shapeRenderer.dispose();');
    this.indent--;
    lines.push(this.ind() + '}');
    lines.push('');

    // 사용자 정의 함수들
    for (const varDecl of globalVars) {
      // 변수는 필드로 이미 선언됨
    }

    // update 함수
    if (updateFn) {
      lines.push(this.ind() + 'private void fl_update(float dt) {');
      this.indent++;
      const bodyLines = this.genBlockStmt(updateFn.body, this.indent);
      lines.push(bodyLines);
      this.indent--;
      lines.push(this.ind() + '}');
      lines.push('');
    }

    // draw 함수
    if (drawFn) {
      lines.push(this.ind() + 'private void fl_draw() {');
      this.indent++;
      const bodyLines = this.genBlockStmt(drawFn.body, this.indent);
      lines.push(bodyLines);
      this.indent--;
      lines.push(this.ind() + '}');
      lines.push('');
    }

    // 헬퍼 메서드들
    lines.push(this.ind() + '// Helper methods');
    lines.push(this.ind() + 'private void clearBackground(int color) {');
    lines.push(this.ind() + '  Gdx.gl.glClearColor(((color >> 16) & 0xFF) / 255f, ((color >> 8) & 0xFF) / 255f, (color & 0xFF) / 255f, 1f);');
    lines.push(this.ind() + '}');
    lines.push('');

    lines.push(this.ind() + 'private void drawRect(float x, float y, float w, float h, int color) {');
    lines.push(this.ind() + '  shapeRenderer.setColor(new Color(color));');
    lines.push(this.ind() + '  shapeRenderer.rect(x, y, w, h);');
    lines.push(this.ind() + '}');
    lines.push('');

    lines.push(this.ind() + 'private void drawCircle(float x, float y, float radius, int color) {');
    lines.push(this.ind() + '  shapeRenderer.setColor(new Color(color));');
    lines.push(this.ind() + '  shapeRenderer.circle(x, y, radius);');
    lines.push(this.ind() + '}');
    lines.push('');

    lines.push(this.ind() + 'private void drawText(String text, float x, float y, float size, int color) {');
    lines.push(this.ind() + '  // Text rendering requires BitmapFont (simplified)');
    lines.push(this.ind() + '}');
    lines.push('');

    lines.push(this.ind() + 'private void drawLine(float x1, float y1, float x2, float y2, int color) {');
    lines.push(this.ind() + '  shapeRenderer.setColor(new Color(color));');
    lines.push(this.ind() + '  shapeRenderer.line(x1, y1, x2, y2);');
    lines.push(this.ind() + '}');
    lines.push('');

    lines.push(this.ind() + 'private boolean isKeyDown(String key) {');
    lines.push(this.ind() + '  int gdxKey = Input.Keys.' + 'W' + '; // TODO: map key');
    lines.push(this.ind() + '  return Gdx.input.isKeyPressed(gdxKey);');
    lines.push(this.ind() + '}');
    lines.push('');

    lines.push(this.ind() + 'private float getDeltaTime() {');
    lines.push(this.ind() + '  return Gdx.graphics.getDeltaTime();');
    lines.push(this.ind() + '}');
    lines.push('');

    lines.push(this.ind() + 'private int getScreenWidth() {');
    lines.push(this.ind() + '  return Gdx.graphics.getWidth();');
    lines.push(this.ind() + '}');
    lines.push('');

    lines.push(this.ind() + 'private int getScreenHeight() {');
    lines.push(this.ind() + '  return Gdx.graphics.getHeight();');
    lines.push(this.ind() + '}');
    lines.push('');

    lines.push(this.ind() + 'private int getMouseX() {');
    lines.push(this.ind() + '  return Gdx.input.getX();');
    lines.push(this.ind() + '}');
    lines.push('');

    lines.push(this.ind() + 'private int getMouseY() {');
    lines.push(this.ind() + '  return Gdx.graphics.getHeight() - Gdx.input.getY();');
    lines.push(this.ind() + '}');
    lines.push('');

    lines.push(this.ind() + 'private void closeWindow() {');
    lines.push(this.ind() + '  Gdx.app.exit();');
    lines.push(this.ind() + '}');

    this.indent--;
    lines.push('}');

    return lines.join('\n');
  }

  /**
   * build.gradle 파일 생성
   */
  private generateGradle(title: string): string {
    return `plugins {
    id 'com.android.application'
}

android {
    compileSdk 32

    defaultConfig {
        applicationId 'com.freelang.game'
        minSdk 21
        targetSdk 32
        versionCode 1
        versionName '1.0'
    }

    buildTypes {
        release {
            minifyEnabled false
        }
    }
}

dependencies {
    implementation 'com.badlogicgames.gdx:gdx:1.11.0'
    implementation 'com.badlogicgames.gdx:gdx-backend-android:1.11.0'
    implementation 'com.badlogicgames.gdx:gdx-platform:1.11.0:natives-armeabi-v7a'
    implementation 'com.badlogicgames.gdx:gdx-platform:1.11.0:natives-arm64-v8a'
}
`;
  }

  /**
   * KEY_W → W 변환
   */
  private getKeyName(keyStr: string): string {
    if (keyStr.startsWith('KEY_')) {
      return keyStr.substring(4);
    }
    return keyStr;
  }

  /**
   * W → Input.Keys.W 변환
   */
  private getGdxKeyConstant(keyName: string): string {
    const keyMap: Record<string, string> = {
      'W': 'W',
      'A': 'A',
      'S': 'S',
      'D': 'D',
      'UP': 'UP',
      'DOWN': 'DOWN',
      'LEFT': 'LEFT',
      'RIGHT': 'RIGHT',
      'SPACE': 'SPACE',
      'Q': 'Q',
      'E': 'E',
      'R': 'R',
      'Z': 'Z',
      'X': 'X'
    };
    return keyMap[keyName] || 'W';
  }

  /**
   * 블록 문장 생성
   */
  private genBlockStmt(block: BlockStmt, indent: number): string {
    const oldIndent = this.indent;
    this.indent = indent;
    const lines = block.statements.map(stmt => this.genStatement(stmt));
    this.indent = oldIndent;
    return lines.map(line => ' '.repeat(indent * 2) + line).join('\n');
  }

  /**
   * 문장 생성
   */
  private genStatement(stmt: Statement): string {
    if ('type' in stmt) {
      const type = stmt.type;

      if (type === 'VarDecl') {
        const varDecl = stmt as VarDecl;
        let line = `float ${varDecl.name}`;
        if (varDecl.initializer) {
          line += ` = ${this.genExpression(varDecl.initializer)}f`;
        }
        return line + ';';
      }

      if (type === 'ExprStmt') {
        const exprStmt = stmt as ExprStmt;
        return this.genExpression(exprStmt.expression) + ';';
      }

      if (type === 'IfStmt') {
        const ifStmt = stmt as IfStmt;
        let line = `if (${this.genExpression(ifStmt.condition)}) {\n`;
        line += this.genBlockStmt(ifStmt.thenStmt as BlockStmt, this.indent + 1) + '\n';
        if (ifStmt.elseStmt) {
          line += ' '.repeat(this.indent * 2) + '} else {\n';
          line += this.genBlockStmt(ifStmt.elseStmt as BlockStmt, this.indent + 1) + '\n';
        }
        line += ' '.repeat(this.indent * 2) + '}';
        return line;
      }

      if (type === 'WhileStmt') {
        const whileStmt = stmt as WhileStmt;
        let line = `while (${this.genExpression(whileStmt.condition)}) {\n`;
        line += this.genBlockStmt(whileStmt.body as BlockStmt, this.indent + 1) + '\n';
        line += ' '.repeat(this.indent * 2) + '}';
        return line;
      }

      if (type === 'LoopStmt') {
        const loopStmt = stmt as LoopStmt;
        let line = 'while (true) {\n';
        line += this.genBlockStmt(loopStmt.body as BlockStmt, this.indent + 1) + '\n';
        line += ' '.repeat(this.indent * 2) + '}';
        return line;
      }

      if (type === 'ReturnStmt') {
        const returnStmt = stmt as ReturnStmt;
        if (returnStmt.value) {
          return `return ${this.genExpression(returnStmt.value)};`;
        }
        return 'return;';
      }

      if (type === 'BlockStmt') {
        const blockStmt = stmt as BlockStmt;
        return blockStmt.statements.map(s => this.genStatement(s)).join('\n');
      }
    }

    return '';
  }

  /**
   * 표현식 생성
   */
  private genExpression(expr: Expression): string {
    if (!expr) {
      throw new Error('genExpression: expr is undefined');
    }

    if ('type' in expr) {
      const type = expr.type;

      if (type === 'NumberLiteral') {
        return String((expr as NumberLiteral).value);
      }

      if (type === 'StringLiteral') {
        return `"${(expr as StringLiteral).value}"`;
      }

      if (type === 'BooleanLiteral') {
        return (expr as BooleanLiteral).value ? 'true' : 'false';
      }

      if (type === 'Identifier') {
        const ident = expr as Identifier;
        return RAYLIB_CONSTANTS[ident.name] || ident.name;
      }

      if (type === 'BinaryExpr') {
        const binExpr = expr as BinaryExpr;
        const left = this.genExpression(binExpr.left);
        const right = this.genExpression(binExpr.right);
        return `${left} ${binExpr.operator} ${right}`;
      }

      if (type === 'UnaryExpr') {
        const unaryExpr = expr as UnaryExpr;
        return `${unaryExpr.operator}${this.genExpression(unaryExpr.argument)}`;
      }

      if (type === 'CallExpr') {
        const callExpr = expr as CallExpr;
        const callee = (callExpr.callee as Identifier).name;
        const mapped = BUILTIN_FUNCTIONS[callee] || callee;
        const args = callExpr.args.map(arg => this.genExpression(arg)).join(', ');
        return `${mapped}(${args})`;
      }
    }

    return '';
  }

  /**
   * 함수 찾기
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
   * 숫자 표현식 평가
   */
  private evalNumberExpr(expr: Expression): number {
    if ('value' in expr) {
      return (expr as NumberLiteral).value;
    }
    return 0;
  }

  /**
   * 문자열 표현식 평가
   */
  private evalStringExpr(expr: Expression): string {
    if ('value' in expr) {
      return (expr as StringLiteral).value;
    }
    return '';
  }

  /**
   * 들여쓰기 문자열
   */
  private ind(): string {
    return ' '.repeat(this.indent * 2);
  }
}
