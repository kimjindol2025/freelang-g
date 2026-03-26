/**
 * FreeLang-G Parser
 *
 * 토큰 스트림을 받아 AST로 변환
 */

import { Token, TokenType } from '../lexer/token';
import { TokenBuffer } from '../lexer/lexer';
import {
  Expression, Statement, GameProgram, FunctionDecl, Parameter,
  VarDecl, BlockStmt, IfStmt, WhileStmt, LoopStmt, ReturnStmt,
  ExprStmt, Identifier, NumberLiteral, StringLiteral, BooleanLiteral,
  BinaryExpr, CallExpr, GameModeDecl, WindowDecl, OnKeyHandler
} from './ast';

export class GameParser {
  private buffer: TokenBuffer;

  constructor(buffer: TokenBuffer) {
    this.buffer = buffer;
  }

  /**
   * 현재 토큰 확인
   */
  private current(): Token {
    return this.buffer.current();
  }

  /**
   * 다음 토큰 확인 (offset=1 기본)
   */
  private peek(offset: number = 1): Token {
    return this.buffer.peek(offset);
  }

  /**
   * 토큰 타입 확인
   */
  private check(type: TokenType): boolean {
    return this.current().type === type;
  }

  /**
   * 토큰 타입 확인 및 진행
   */
  private match(type: TokenType): boolean {
    if (this.check(type)) {
      this.buffer.advance();
      return true;
    }
    return false;
  }

  /**
   * 특정 토큰 소비 (없으면 오류)
   */
  private consume(type: TokenType, message: string): Token {
    if (!this.check(type)) {
      throw new Error(`${message} at line ${this.current().line}, col ${this.current().column}. Got: ${this.current().type}`);
    }
    const token = this.current();
    this.buffer.advance();
    return token;
  }

  /**
   * 프로그램 파싱 (최상위)
   */
  public parseProgram(): GameProgram {
    const program: GameProgram = {
      type: 'GameProgram',
      declarations: []
    };

    while (!this.buffer.isAtEOF()) {
      // @mode(game) 또는 @asset("file.png") as name
      if (this.check(TokenType.AT)) {
        const atToken = this.current();
        this.buffer.advance();
        const directive = this.consume(TokenType.IDENT, 'Expected directive name');

        if (directive.value === 'mode') {
          this.consume(TokenType.LPAREN, 'Expected ( after @mode');
          const modeToken = this.consume(TokenType.IDENT, 'Expected mode name');
          this.consume(TokenType.RPAREN, 'Expected ) after mode');
          program.mode = {
            type: 'GameModeDecl',
            mode: 'game',
            line: modeToken.line,
            column: modeToken.column
          };
        } else if (directive.value === 'asset') {
          const assetDecl = this.parseAssetDecl();
          program.declarations.push(assetDecl);
        }
        continue;
      }

      // window(800, 600, "title")
      if (this.check(TokenType.IDENT) && this.current().value === 'window') {
        program.window = this.parseWindowDecl();
        continue;
      }

      // fn update(...) { } | fn draw() { }
      if (this.check(TokenType.FN)) {
        const fn = this.parseFunctionDecl();
        program.declarations.push(fn);
        continue;
      }

      // struct Token { type: string, value: string }
      if (this.check(TokenType.STRUCT)) {
        const structDef = this.parseStructDef();
        program.declarations.push(structDef);
        continue;
      }

      // let x = 10;
      if (this.check(TokenType.LET) || this.check(TokenType.CONST)) {
        const varDecl = this.parseVarDecl();
        program.declarations.push(varDecl);
        continue;
      }

      // loop { ... }
      if (this.check(TokenType.LOOP)) {
        program.loop = this.parseLoopStmt();
        continue;
      }

      // on_key(KEY_W) { ... }
      if (this.check(TokenType.IDENT) && this.current().value === 'on_key') {
        const handler = this.parseOnKeyHandler();
        program.declarations.push(handler);
        continue;
      }

      // 기타 문장
      const stmt = this.parseStatement();
      if (stmt) {
        program.declarations.push(stmt);
      }

      if (this.buffer.isAtEOF()) break;
    }

    return program;
  }

  /**
   * @asset("file.png") as name 파싱
   */
  private parseAssetDecl(): any {
    const token = this.current();
    this.consume(TokenType.LPAREN, 'Expected ( after @asset');
    const pathToken = this.consume(TokenType.STRING, 'Expected file path');
    const path = pathToken.value;
    this.consume(TokenType.RPAREN, 'Expected ) after path');

    this.consume(TokenType.AS, 'Expected as after path');
    const nameToken = this.consume(TokenType.IDENT, 'Expected asset name');
    const name = nameToken.value;

    return {
      type: 'AssetDecl',
      path,
      name,
      line: token.line,
      column: token.column
    };
  }

  /**
   * window(800, 600, "title") 파싱
   */
  private parseWindowDecl(): WindowDecl {
    const token = this.current();
    this.consume(TokenType.IDENT, 'Expected window');
    this.consume(TokenType.LPAREN, 'Expected (');

    const width = this.parseExpression();
    this.consume(TokenType.COMMA, 'Expected ,');

    const height = this.parseExpression();
    this.consume(TokenType.COMMA, 'Expected ,');

    const title = this.parseExpression();
    this.consume(TokenType.RPAREN, 'Expected )');

    return {
      type: 'WindowDecl',
      width,
      height,
      title,
      line: token.line,
      column: token.column
    };
  }

  /**
   * fn name(params) -> RetType { body }
   */
  private parseFunctionDecl(): FunctionDecl {
    const token = this.consume(TokenType.FN, 'Expected fn');
    const nameToken = this.consume(TokenType.IDENT, 'Expected function name');
    const name = nameToken.value;

    this.consume(TokenType.LPAREN, 'Expected (');
    const params = this.parseParameters();
    this.consume(TokenType.RPAREN, 'Expected )');

    let returnType: string | undefined;
    if (this.match(TokenType.ARROW)) {
      const typeToken = this.consume(TokenType.IDENT, 'Expected return type');
      returnType = typeToken.value;
    }

    const body = this.parseBlock();

    return {
      type: 'FunctionDecl',
      name,
      params,
      returnType,
      body,
      line: token.line,
      column: token.column
    };
  }

  /**
   * struct Name { field1: type, field2: type }
   */
  private parseStructDef(): any {
    const token = this.consume(TokenType.STRUCT, 'Expected struct');
    const nameToken = this.consume(TokenType.IDENT, 'Expected struct name');
    const name = nameToken.value;

    this.consume(TokenType.LBRACE, 'Expected {');

    const fields: any[] = [];
    while (!this.check(TokenType.RBRACE) && !this.buffer.isAtEOF()) {
      const fieldName = this.consume(TokenType.IDENT, 'Expected field name');
      this.consume(TokenType.COLON, 'Expected : after field name');
      const fieldType = this.consume(TokenType.IDENT, 'Expected field type');

      fields.push({
        name: fieldName.value,
        typeAnnotation: fieldType.value
      });

      if (!this.match(TokenType.COMMA)) break;
    }

    this.consume(TokenType.RBRACE, 'Expected }');

    return {
      type: 'StructDef',
      name,
      fields,
      line: token.line,
      column: token.column
    };
  }

  /**
   * (dt: f32, x: i32) 형태 파싱
   */
  private parseParameters(): Parameter[] {
    const params: Parameter[] = [];

    if (this.check(TokenType.RPAREN)) {
      return params; // 빈 파라미터
    }

    while (true) {
      const nameToken = this.consume(TokenType.IDENT, 'Expected parameter name');
      this.consume(TokenType.COLON, 'Expected : after parameter name');
      const typeToken = this.consume(TokenType.IDENT, 'Expected parameter type');

      params.push({
        name: nameToken.value,
        typeAnnotation: typeToken.value
      });

      if (!this.match(TokenType.COMMA)) break;
    }

    return params;
  }

  /**
   * let x: i32 = 10;
   */
  private parseVarDecl(): VarDecl {
    const token = this.current();
    const isMutable = this.match(TokenType.LET) || this.match(TokenType.CONST);

    const nameToken = this.consume(TokenType.IDENT, 'Expected variable name');
    const name = nameToken.value;

    let typeAnnotation: string | undefined;
    if (this.match(TokenType.COLON)) {
      const typeToken = this.consume(TokenType.IDENT, 'Expected type');
      typeAnnotation = typeToken.value;
    }

    let initializer: Expression | undefined;
    if (this.match(TokenType.ASSIGN)) {
      initializer = this.parseExpression();
    }

    // 선택적 세미콜론
    this.match(TokenType.SEMICOLON);

    return {
      type: 'VarDecl',
      name,
      typeAnnotation,
      initializer,
      mutable: token.type === TokenType.LET,
      line: token.line,
      column: token.column
    };
  }

  /**
   * { ... } 블록 파싱
   */
  private parseBlock(): BlockStmt {
    const token = this.consume(TokenType.LBRACE, 'Expected {');
    const statements: Statement[] = [];

    while (!this.check(TokenType.RBRACE) && !this.buffer.isAtEOF()) {
      const stmt = this.parseStatement();
      if (stmt) {
        statements.push(stmt);
      }
    }

    this.consume(TokenType.RBRACE, 'Expected }');

    return {
      type: 'BlockStmt',
      statements,
      line: token.line,
      column: token.column
    };
  }

  /**
   * 문장 파싱 (Statement)
   */
  private parseStatement(): Statement | null {
    // if (condition) { ... }
    if (this.check(TokenType.IF)) {
      return this.parseIfStmt();
    }

    // while (condition) { ... }
    if (this.check(TokenType.WHILE)) {
      return this.parseWhileStmt();
    }

    // loop { ... }
    if (this.check(TokenType.LOOP)) {
      return this.parseLoopStmt();
    }

    // return [value];
    if (this.check(TokenType.RETURN)) {
      return this.parseReturnStmt();
    }

    // break;
    if (this.match(TokenType.BREAK)) {
      return {
        type: 'BreakStmt',
        line: this.current().line,
        column: this.current().column
      };
    }

    // continue;
    if (this.match(TokenType.CONTINUE)) {
      return {
        type: 'ContinueStmt',
        line: this.current().line,
        column: this.current().column
      };
    }

    // let/const
    if (this.check(TokenType.LET) || this.check(TokenType.CONST)) {
      return this.parseVarDecl();
    }

    // 표현식 문장
    const expr = this.parseExpression();
    this.match(TokenType.SEMICOLON);

    return {
      type: 'ExprStmt',
      expression: expr,
      line: expr.line,
      column: expr.column
    };
  }

  /**
   * if condition { ... } [else { ... }] 또는 if (condition) { ... }
   */
  private parseIfStmt(): IfStmt {
    const token = this.consume(TokenType.IF, 'Expected if');

    // 괄호가 있으면 소비
    const hasParens = this.match(TokenType.LPAREN);
    const condition = this.parseExpression();
    if (hasParens) {
      this.consume(TokenType.RPAREN, 'Expected )');
    }

    const thenStmt = this.parseBlock();

    let elseStmt: Statement | undefined;
    if (this.match(TokenType.ELSE)) {
      elseStmt = this.check(TokenType.IF) ? this.parseIfStmt() : this.parseBlock();
    }

    return {
      type: 'IfStmt',
      condition,
      thenStmt,
      elseStmt,
      line: token.line,
      column: token.column
    };
  }

  /**
   * while condition { ... } 또는 while (condition) { ... }
   */
  private parseWhileStmt(): WhileStmt {
    const token = this.consume(TokenType.WHILE, 'Expected while');

    // 괄호가 있으면 소비
    const hasParens = this.match(TokenType.LPAREN);
    const condition = this.parseExpression();
    if (hasParens) {
      this.consume(TokenType.RPAREN, 'Expected )');
    }

    const body = this.parseBlock();

    return {
      type: 'WhileStmt',
      condition,
      body,
      line: token.line,
      column: token.column
    };
  }

  /**
   * loop { ... }
   */
  private parseLoopStmt(): LoopStmt {
    const token = this.consume(TokenType.LOOP, 'Expected loop');
    const body = this.parseBlock();

    return {
      type: 'LoopStmt',
      body,
      line: token.line,
      column: token.column
    };
  }

  /**
   * return [expr];
   */
  private parseReturnStmt(): ReturnStmt {
    const token = this.consume(TokenType.RETURN, 'Expected return');

    let value: Expression | undefined;
    if (!this.check(TokenType.SEMICOLON) && !this.check(TokenType.RBRACE)) {
      value = this.parseExpression();
    }

    this.match(TokenType.SEMICOLON);

    return {
      type: 'ReturnStmt',
      value,
      line: token.line,
      column: token.column
    };
  }

  /**
   * on_key(KEY_W) { ... }
   */
  private parseOnKeyHandler(): OnKeyHandler {
    const token = this.current();
    this.consume(TokenType.IDENT, 'Expected on_key');
    this.consume(TokenType.LPAREN, 'Expected (');

    const keyToken = this.consume(TokenType.IDENT, 'Expected key name');
    const key = keyToken.value;

    this.consume(TokenType.RPAREN, 'Expected )');
    const body = this.parseBlock();

    return {
      type: 'OnKeyHandler',
      key,
      body,
      line: token.line,
      column: token.column
    };
  }

  /**
   * 표현식 파싱 (최상위 레벨)
   */
  private parseExpression(): Expression {
    return this.parseAssignment();
  }

  /**
   * 할당식 (=, +=, -=, *=, /=, %=)
   */
  private parseAssignment(): Expression {
    let left = this.parseLogicalOr();

    if (this.check(TokenType.ASSIGN) ||
        this.check(TokenType.PLUS_ASSIGN) ||
        this.check(TokenType.MINUS_ASSIGN) ||
        this.check(TokenType.STAR_ASSIGN) ||
        this.check(TokenType.SLASH_ASSIGN) ||
        this.check(TokenType.PERCENT_ASSIGN)) {

      const op = this.current().value;
      this.buffer.advance();
      const right = this.parseAssignment();

      return {
        type: 'BinaryExpr',
        operator: op,
        left,
        right,
        line: left.line,
        column: left.column
      } as any;
    }

    return left as Expression;
  }

  /**
   * ||
   */
  private parseLogicalOr(): Expression {
    let left = this.parseLogicalAnd();

    while (this.check(TokenType.OR)) {
      const op = this.current().value;
      this.buffer.advance();
      const right = this.parseLogicalAnd();
      left = {
        type: 'BinaryExpr',
        operator: op,
        left,
        right,
        line: left.line,
        column: left.column
      } as any;
    }

    return left;
  }

  /**
   * &&
   */
  private parseLogicalAnd(): Expression {
    let left = this.parseEquality();

    while (this.check(TokenType.AND)) {
      const op = this.current().value;
      this.buffer.advance();
      const right = this.parseEquality();
      left = {
        type: 'BinaryExpr',
        operator: op,
        left,
        right,
        line: left.line,
        column: left.column
      } as any;
    }

    return left;
  }

  /**
   * == !=
   */
  private parseEquality(): Expression {
    let left = this.parseComparison();

    while (this.check(TokenType.EQ) || this.check(TokenType.NE)) {
      const op = this.current().value;
      this.buffer.advance();
      const right = this.parseComparison();
      left = {
        type: 'BinaryExpr',
        operator: op,
        left,
        right,
        line: left.line,
        column: left.column
      } as any;
    }

    return left;
  }

  /**
   * < > <= >=
   */
  private parseComparison(): Expression {
    let left = this.parseAddition();

    while (this.check(TokenType.LT) || this.check(TokenType.GT) ||
           this.check(TokenType.LE) || this.check(TokenType.GE)) {
      const op = this.current().value;
      this.buffer.advance();
      const right = this.parseAddition();
      left = {
        type: 'BinaryExpr',
        operator: op,
        left,
        right,
        line: left.line,
        column: left.column
      } as any;
    }

    return left;
  }

  /**
   * + -
   */
  private parseAddition(): Expression {
    let left = this.parseMultiplication();

    while (this.check(TokenType.PLUS) || this.check(TokenType.MINUS)) {
      const op = this.current().value;
      this.buffer.advance();
      const right = this.parseMultiplication();
      left = {
        type: 'BinaryExpr',
        operator: op,
        left,
        right,
        line: left.line,
        column: left.column
      } as any;
    }

    return left;
  }

  /**
   * * / %
   */
  private parseMultiplication(): Expression {
    let left = this.parseUnary();

    while (this.check(TokenType.STAR) || this.check(TokenType.SLASH) ||
           this.check(TokenType.PERCENT)) {
      const op = this.current().value;
      this.buffer.advance();
      const right = this.parseUnary();
      left = {
        type: 'BinaryExpr',
        operator: op,
        left,
        right,
        line: left.line,
        column: left.column
      } as any;
    }

    return left;
  }

  /**
   * ! - ~ (단항 연산)
   */
  private parseUnary(): Expression {
    if (this.check(TokenType.NOT) || this.check(TokenType.MINUS) ||
        this.check(TokenType.BIT_NOT)) {
      const token = this.current();
      const op = token.value;
      this.buffer.advance();
      const operand = this.parseUnary();
      return {
        type: 'UnaryExpr',
        operator: op,
        operand,
        line: token.line,
        column: token.column
      };
    }

    return this.parsePostfix();
  }

  /**
   * Postfix: 함수 호출, 멤버 접근
   */
  private parsePostfix(): Expression {
    let expr = this.parsePrimary();

    while (true) {
      if (this.check(TokenType.LPAREN)) {
        // 함수 호출
        this.buffer.advance();
        const args: Expression[] = [];

        if (!this.check(TokenType.RPAREN)) {
          while (true) {
            args.push(this.parseExpression());
            if (!this.match(TokenType.COMMA)) break;
          }
        }

        this.consume(TokenType.RPAREN, 'Expected )');
        expr = {
          type: 'CallExpr',
          callee: expr,
          args,
          line: expr.line,
          column: expr.column
        };
      } else if (this.check(TokenType.DOT)) {
        // 멤버 접근
        this.buffer.advance();
        const propToken = this.consume(TokenType.IDENT, 'Expected property name');
        expr = {
          type: 'MemberExpr',
          object: expr,
          property: propToken.value,
          line: expr.line,
          column: expr.column
        };
      } else if (this.check(TokenType.LBRACKET)) {
        // 배열 접근 (MemberExpr로 처리)
        this.buffer.advance();
        const index = this.parseExpression();
        this.consume(TokenType.RBRACKET, 'Expected ]');
        expr = {
          type: 'CallExpr',
          callee: {
            type: 'Identifier',
            name: '[]',
            line: expr.line,
            column: expr.column
          },
          args: [expr, index],
          line: expr.line,
          column: expr.column
        };
      } else {
        break;
      }
    }

    return expr;
  }

  /**
   * Primary: 숫자, 문자열, 식별자, 괄호식
   */
  private parsePrimary(): Expression {
    const token = this.current();

    // 숫자
    if (this.check(TokenType.NUMBER)) {
      this.buffer.advance();
      return {
        type: 'NumberLiteral',
        value: parseFloat(token.value),
        line: token.line,
        column: token.column
      };
    }

    // 문자열
    if (this.check(TokenType.STRING)) {
      this.buffer.advance();
      return {
        type: 'StringLiteral',
        value: token.value,
        line: token.line,
        column: token.column
      };
    }

    // true / false
    if (this.check(TokenType.TRUE) || this.check(TokenType.FALSE)) {
      this.buffer.advance();
      return {
        type: 'BooleanLiteral',
        value: token.type === TokenType.TRUE,
        line: token.line,
        column: token.column
      };
    }

    // 식별자
    if (this.check(TokenType.IDENT)) {
      this.buffer.advance();
      return {
        type: 'Identifier',
        name: token.value,
        line: token.line,
        column: token.column
      };
    }

    // (expression)
    if (this.match(TokenType.LPAREN)) {
      const expr = this.parseExpression();
      this.consume(TokenType.RPAREN, 'Expected )');
      return expr;
    }

    // [element, element, ...]
    if (this.match(TokenType.LBRACKET)) {
      const elements: Expression[] = [];

      if (!this.check(TokenType.RBRACKET)) {
        while (true) {
          elements.push(this.parseExpression());
          if (!this.match(TokenType.COMMA)) break;
        }
      }

      this.consume(TokenType.RBRACKET, 'Expected ]');
      return {
        type: 'ArrayLiteral',
        elements,
        line: token.line,
        column: token.column
      };
    }

    throw new Error(`Unexpected token: ${token.type} at line ${token.line}`);
  }
}
