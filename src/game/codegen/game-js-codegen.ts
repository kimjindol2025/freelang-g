/**
 * FreeLang-G 게임 JavaScript(Canvas) 코드 생성기
 *
 * AST → HTML5 Canvas JavaScript 변환
 */

import {
  GameProgram, FunctionDecl, VarDecl, Statement, BlockStmt,
  Expression, ExprStmt, IfStmt, WhileStmt, LoopStmt, ReturnStmt,
  WindowDecl, CallExpr, Identifier, NumberLiteral, StringLiteral,
  BooleanLiteral, BinaryExpr, UnaryExpr, OnKeyHandler,
  IndexExpr, MemberExpr, ArrayLiteral, StructDef
} from '../parser/ast';

export interface CodegenResult {
  js: string;
  html?: string;
}

// FreeLang 빌트인 함수 → Canvas API 매핑
const BUILTIN_FUNCTIONS: Record<string, (args: string[]) => string> = {
  // Canvas/Game API (함수 호출 방식)
  'clear_bg': (args) => `clearBackground(${args.join(', ')})`,
  'draw_rect': (args) => `drawRect(${args.join(', ')})`,
  'draw_circle': (args) => `drawCircle(${args.join(', ')})`,
  'draw_text': (args) => `drawText(${args.join(', ')})`,
  'draw_line': (args) => `drawLine(${args.join(', ')})`,
  'is_key_down': (args) => `isKeyDown(${args.join(', ')})`,
  'is_key_pressed': (args) => `isKeyPressed(${args.join(', ')})`,
  'get_delta': (args) => 'deltaTime',
  'get_width': (args) => 'canvasWidth',
  'get_height': (args) => 'canvasHeight',
  'mouse_x': (args) => 'mouseX',
  'mouse_y': (args) => 'mouseY',
  'close_window': (args) => 'closeWindow()',

  // 문자열 함수 (자가호스팅 필요)
  'char_at': (args) => `(${args[0]})[${args[1]}]`,
  'slice': (args) => `(${args[0]}).substring(${args[1]}, ${args[2]})`,
  'str_len': (args) => `(${args[0]}).length`,
  'to_str': (args) => `String(${args[0]})`,
  'to_num': (args) => `parseFloat(${args[0]})`,
  'str_eq': (args) => `(${args[0]} === ${args[1]})`,

  // 배열 함수
  'arr_push': (args) => `${args[0]}.push(${args[1]})`,
  'arr_len': (args) => `${args[0]}.length`,

  // 디버그
  'print': (args) => `console.log(${args[0]})`
};

// Raylib 색상 상수 → CSS 색상
const RAYLIB_CONSTANTS: Record<string, string> = {
  'RAYWHITE': '#f5f5f5',
  'DARKGRAY': '#808080',
  'BLACK': '#000000',
  'YELLOW': '#ffff00',
  'WHITE': '#ffffff',
  'RED': '#ff0000',
  'GREEN': '#00ff00',
  'BLUE': '#0000ff',
  'ORANGE': '#ffa500'
};

export class GameJSCodegen {
  private indent: number = 0;
  private jsCode: string[] = [];

  generateJS(program: GameProgram): CodegenResult {
    this.indent = 0;
    this.jsCode = [];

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

    // 글로벌 변수 및 함수 수집
    const globalVars: string[] = [];
    const onKeyHandlers: OnKeyHandler[] = [];

    for (const decl of program.declarations) {
      if ('type' in decl) {
        if (decl.type === 'VarDecl') {
          const varDecl = decl as VarDecl;
          let varDef = `let ${varDecl.name}`;
          if (varDecl.initializer) {
            varDef += ` = ${this.genExpression(varDecl.initializer)}`;
          }
          globalVars.push(varDef + ';');
        } else if (decl.type === 'FunctionDecl') {
          const fn = decl as FunctionDecl;
          this.jsCode.push(this.genFunctionDecl(fn));
        } else if (decl.type === 'OnKeyHandler') {
          onKeyHandlers.push(decl as OnKeyHandler);
        }
      }
    }

    // JavaScript 코드 조립
    const gameLoop = this.generateGameLoop(
      windowWidth,
      windowHeight,
      windowTitle,
      !!updateFn,
      !!drawFn,
      globalVars,
      onKeyHandlers
    );

    const js = gameLoop + '\n\n' + this.jsCode.join('\n\n');

    // HTML 생성
    const html = this.generateHTML(windowWidth, windowHeight, windowTitle, js);

    return { js, html };
  }

  /**
   * 게임 루프 생성
   */
  private generateGameLoop(
    width: number,
    height: number,
    title: string,
    hasUpdate: boolean,
    hasDraw: boolean,
    globalVars: string[],
    onKeyHandlers: OnKeyHandler[]
  ): string {
    const lines: string[] = [];

    lines.push('// Canvas 초기화');
    lines.push('const canvas = document.getElementById("gameCanvas");');
    lines.push('const ctx = canvas.getContext("2d");');
    lines.push(`const canvasWidth = ${width};`);
    lines.push(`const canvasHeight = ${height};`);
    lines.push('');

    lines.push('// 게임 상태');
    lines.push('const keys = {};');
    lines.push('let deltaTime = 0;');
    lines.push('let lastTime = 0;');
    lines.push('let mouseX = 0;');
    lines.push('let mouseY = 0;');
    lines.push('let gameRunning = true;');
    lines.push('');

    lines.push('// 글로벌 변수');
    lines.push(globalVars.join('\n'));
    lines.push('');

    lines.push('// 키보드 입력');
    lines.push('document.addEventListener("keydown", (e) => {');
    lines.push('  keys[e.key.toLowerCase()] = true;');
    lines.push('});');
    lines.push('document.addEventListener("keyup", (e) => {');
    lines.push('  keys[e.key.toLowerCase()] = false;');
    lines.push('});');
    lines.push('');

    lines.push('// 마우스 입력');
    lines.push('canvas.addEventListener("mousemove", (e) => {');
    lines.push('  const rect = canvas.getBoundingClientRect();');
    lines.push('  mouseX = e.clientX - rect.left;');
    lines.push('  mouseY = e.clientY - rect.top;');
    lines.push('});');
    lines.push('');

    lines.push('// Canvas 그리기 헬퍼 함수들');
    lines.push(this.generateCanvasHelpers());
    lines.push('');

    lines.push('// 게임 루프');
    lines.push('function gameLoop(timestamp) {');
    lines.push('  // 델타 타임 계산');
    lines.push('  if (lastTime === 0) lastTime = timestamp;');
    lines.push('  deltaTime = (timestamp - lastTime) / 1000;');
    lines.push('  lastTime = timestamp;');
    lines.push('');

    if (hasUpdate) {
      lines.push('  // 업데이트');
      lines.push('  fl_update(deltaTime);');
    }

    lines.push('');
    lines.push('  // 입력 처리');
    for (const handler of onKeyHandlers) {
      const keyName = this.getKeyName(handler.key);
      lines.push(`  if (isKeyDown('${keyName}')) {`);
      lines.push(`    ${this.genBlockStmt(handler.body, 2).trim()}`);
      lines.push('  }');
    }

    lines.push('');
    lines.push('  // 렌더링');
    if (hasDraw) {
      lines.push('  fl_draw();');
    }

    lines.push('');
    lines.push('  if (gameRunning) {');
    lines.push('    requestAnimationFrame(gameLoop);');
    lines.push('  }');
    lines.push('}');
    lines.push('');

    lines.push('// 게임 시작');
    lines.push('requestAnimationFrame(gameLoop);');

    return lines.join('\n');
  }

  /**
   * Canvas 헬퍼 함수들
   */
  private generateCanvasHelpers(): string {
    return `function clearBackground(color) {
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, canvasWidth, canvasHeight);
}

function drawRect(x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

function drawCircle(x, y, radius, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}

function drawText(text, x, y, size, color) {
  ctx.fillStyle = color;
  ctx.font = size + 'px Arial';
  ctx.fillText(String(text), x, y);
}

function drawLine(x1, y1, x2, y2, color) {
  ctx.strokeStyle = color;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}

function isKeyDown(key) {
  return keys[key.toLowerCase()] === true;
}

function isKeyPressed(key) {
  // Canvas에서는 keydown만 사용 가능
  return isKeyDown(key);
}

function closeWindow() {
  gameRunning = false;
}`;
  }

  /**
   * KEY_W → 'w' 변환
   */
  private getKeyName(keyStr: string): string {
    if (keyStr.startsWith('KEY_')) {
      return keyStr.substring(4).toLowerCase();
    }
    return keyStr.toLowerCase();
  }

  /**
   * 함수 선언 생성
   */
  private genFunctionDecl(fn: FunctionDecl): string {
    const params = fn.params.map(p => p.name).join(', ');
    const body = this.genBlockStmt(fn.body, 1);
    return `function fl_${fn.name}(${params}) {\n${body}\n}`;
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
        let line = `let ${varDecl.name}`;
        if (varDecl.initializer) {
          line += ` = ${this.genExpression(varDecl.initializer)}`;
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

      if (type === 'StructDef') {
        const structDef = stmt as StructDef;
        const params = structDef.fields.map(f => f.name).join(', ');
        const body = structDef.fields.map(f => f.name).join(', ');
        return `const ${structDef.name} = (${params}) => ({ ${body} });`;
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
      throw new Error('genExpression: expr is undefined (missing expression in AST)');
    }
    if ('type' in expr) {
      const type = expr.type;

      if (type === 'NumberLiteral') {
        return String((expr as NumberLiteral).value);
      }

      if (type === 'StringLiteral') {
        const str = (expr as StringLiteral).value;
        // 문자열 이스케이프: 큰따옴표, 역슬래시, 특수문자 처리
        const escaped = str
          .replace(/\\/g, '\\\\')
          .replace(/"/g, '\\"')
          .replace(/\n/g, '\\n')
          .replace(/\t/g, '\\t')
          .replace(/\r/g, '\\r');
        return `"${escaped}"`;
      }

      if (type === 'BooleanLiteral') {
        return (expr as BooleanLiteral).value ? 'true' : 'false';
      }

      if (type === 'Identifier') {
        const ident = expr as Identifier;
        // 색상 상수: CSS 값으로 변환
        const colorVal = RAYLIB_CONSTANTS[ident.name];
        if (colorVal) {
          return `'${colorVal}'`;  // 색상 상수 (문자열)
        }
        // 일반 변수 참조
        return ident.name;
      }

      if (type === 'BinaryExpr') {
        const binExpr = expr as BinaryExpr;
        const left = this.genExpression(binExpr.left);
        const right = this.genExpression(binExpr.right);
        return `${left} ${binExpr.operator} ${right}`;
      }

      if (type === 'UnaryExpr') {
        const unaryExpr = expr as UnaryExpr;
        return `${unaryExpr.operator}${this.genExpression(unaryExpr.operand)}`;
      }

      if (type === 'CallExpr') {
        const callExpr = expr as CallExpr;
        const callee = (callExpr.callee as Identifier).name;
        const args = callExpr.args.map(arg => this.genExpression(arg));

        const builtinFn = BUILTIN_FUNCTIONS[callee];
        if (builtinFn) {
          // 빌트인 함수: 제공된 변환 함수 사용
          return builtinFn(args);
        } else {
          // 사용자 정의 함수 (존재하지 않으면 런타임 오류 발생)
          if (!callee.startsWith('_')) {
            console.warn(`⚠️ [codegen] Unknown function: ${callee} (will be called as fl_${callee})`);
          }
          return `fl_${callee}(${args.join(', ')})`;
        }
      }

      if (type === 'IndexExpr') {
        const indexExpr = expr as IndexExpr;
        const obj = this.genExpression(indexExpr.object);
        const idx = this.genExpression(indexExpr.index);
        return `${obj}[${idx}]`;
      }

      if (type === 'MemberExpr') {
        const memberExpr = expr as MemberExpr;
        const obj = this.genExpression(memberExpr.object);
        return `${obj}.${memberExpr.property}`;
      }

      if (type === 'ArrayLiteral') {
        const arrayLiteral = expr as ArrayLiteral;
        const elements = arrayLiteral.elements.map(e => this.genExpression(e)).join(', ');
        return `[${elements}]`;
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
   * 숫자 표현식 평가 (상수 전파용)
   */
  private evalNumberExpr(expr: Expression): number {
    if ('value' in expr) {
      return (expr as NumberLiteral).value;
    }
    return 0;
  }

  /**
   * 문자열 표현식 평가 (상수 전파용)
   */
  private evalStringExpr(expr: Expression): string {
    if ('value' in expr) {
      return (expr as StringLiteral).value;
    }
    return '';
  }

  /**
   * HTML 생성
   */
  private generateHTML(width: number, height: number, title: string, js: string): string {
    return `<!DOCTYPE html>
<html lang="ko">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${title}</title>
  <style>
    * { margin: 0; padding: 0; box-sizing: border-box; }
    body {
      display: flex;
      justify-content: center;
      align-items: center;
      min-height: 100vh;
      background: #222;
      font-family: Arial, sans-serif;
    }
    canvas {
      border: 2px solid #00ff00;
      background: #000;
      box-shadow: 0 0 20px rgba(0, 255, 0, 0.5);
    }
  </style>
</head>
<body>
  <canvas id="gameCanvas" width="${width}" height="${height}"></canvas>
  <script>
${js.split('\n').map(line => '    ' + line).join('\n')}
  </script>
</body>
</html>`;
  }
}
