/**
 * FreeLang-G Self-Hosting Compiler
 *
 * 목표: FreeLang-G로 작성된 .fl 파일을 컴파일할 수 있는 컴파일러
 * 현재: TypeScript로 구현된 reference 컴파일러
 * 다음: 이 로직을 FreeLang-G로 재작성 (자가호스팅)
 *
 * 3단계 파이프라인:
 * 1. Lexer: 문자열 → Token[]
 * 2. Parser: Token[] → AST
 * 3. Codegen: AST → C/JavaScript
 */

// ============================================================================
// Token 정의
// ============================================================================

export enum TokenType {
  // Keywords
  LET = 'LET',
  FN = 'FN',
  IF = 'IF',
  WHILE = 'WHILE',
  LOOP = 'LOOP',
  MATCH = 'MATCH',
  STRUCT = 'STRUCT',
  RETURN = 'RETURN',

  // Literals
  NUMBER = 'NUMBER',
  STRING = 'STRING',
  IDENT = 'IDENT',

  // Operators
  PLUS = 'PLUS',
  MINUS = 'MINUS',
  STAR = 'STAR',
  SLASH = 'SLASH',
  ASSIGN = 'ASSIGN',
  EQ = 'EQ',
  NE = 'NE',
  LT = 'LT',
  GT = 'GT',
  LE = 'LE',
  GE = 'GE',
  AND = 'AND',
  OR = 'OR',

  // Delimiters
  LPAREN = 'LPAREN',
  RPAREN = 'RPAREN',
  LBRACE = 'LBRACE',
  RBRACE = 'RBRACE',
  LBRACKET = 'LBRACKET',
  RBRACKET = 'RBRACKET',
  COMMA = 'COMMA',
  SEMICOLON = 'SEMICOLON',
  COLON = 'COLON',
  DOT = 'DOT',
  ARROW = 'ARROW',
  FAT_ARROW = 'FAT_ARROW',

  // Special
  EOF = 'EOF'
}

export interface Token {
  type: TokenType;
  value: string;
  line: number;
  column: number;
}

// ============================================================================
// Lexer (렉서)
// ============================================================================

export class FreeLangLexer {
  private input: string;
  private pos: number = 0;
  private line: number = 1;
  private column: number = 1;

  constructor(input: string) {
    this.input = input;
  }

  private current(): string {
    if (this.pos >= this.input.length) {
      return '\0';
    }
    return this.input[this.pos];
  }

  private peek(offset: number = 1): string {
    if (this.pos + offset >= this.input.length) {
      return '\0';
    }
    return this.input[this.pos + offset];
  }

  private advance(): void {
    if (this.current() === '\n') {
      this.line++;
      this.column = 1;
    } else {
      this.column++;
    }
    this.pos++;
  }

  private skipWhitespace(): void {
    while (this.current() === ' ' || this.current() === '\t' || this.current() === '\n' || this.current() === '\r') {
      this.advance();
    }
  }

  private skipComment(): void {
    // // 주석
    if (this.current() === '/' && this.peek() === '/') {
      this.advance();
      this.advance();
      while (this.current() !== '\n' && this.current() !== '\0') {
        this.advance();
      }
    }
  }

  private readNumber(): Token {
    const startPos = this.pos;
    const startLine = this.line;
    const startCol = this.column;

    while (this.current() >= '0' && this.current() <= '9') {
      this.advance();
    }

    if (this.current() === '.') {
      this.advance();
      while (this.current() >= '0' && this.current() <= '9') {
        this.advance();
      }
    }

    const value = this.input.substring(startPos, this.pos);
    return { type: TokenType.NUMBER, value, line: startLine, column: startCol };
  }

  private readString(): Token {
    const startLine = this.line;
    const startCol = this.column;
    const quote = this.current();
    this.advance(); // skip opening quote

    let value = '';
    while (this.current() !== quote && this.current() !== '\0') {
      if (this.current() === '\\') {
        this.advance();
        switch (this.current()) {
          case 'n':
            value += '\n';
            break;
          case 't':
            value += '\t';
            break;
          case 'r':
            value += '\r';
            break;
          case '\\':
            value += '\\';
            break;
          default:
            value += this.current();
        }
      } else {
        value += this.current();
      }
      this.advance();
    }

    if (this.current() === quote) {
      this.advance(); // skip closing quote
    }

    return { type: TokenType.STRING, value, line: startLine, column: startCol };
  }

  private readIdent(): Token {
    const startPos = this.pos;
    const startLine = this.line;
    const startCol = this.column;

    while (
      (this.current() >= 'a' && this.current() <= 'z') ||
      (this.current() >= 'A' && this.current() <= 'Z') ||
      (this.current() >= '0' && this.current() <= '9') ||
      this.current() === '_'
    ) {
      this.advance();
    }

    const value = this.input.substring(startPos, this.pos);

    // 키워드 확인
    const keywords: Record<string, TokenType> = {
      'let': TokenType.LET,
      'fn': TokenType.FN,
      'if': TokenType.IF,
      'while': TokenType.WHILE,
      'loop': TokenType.LOOP,
      'match': TokenType.MATCH,
      'struct': TokenType.STRUCT,
      'return': TokenType.RETURN,
    };

    const type = keywords[value] || TokenType.IDENT;
    return { type, value, line: startLine, column: startCol };
  }

  public tokenize(): Token[] {
    const tokens: Token[] = [];

    while (this.pos < this.input.length) {
      this.skipWhitespace();
      if (this.current() === '\0') break;

      // 주석
      if (this.current() === '/' && this.peek() === '/') {
        this.skipComment();
        continue;
      }

      const line = this.line;
      const col = this.column;
      const ch = this.current();

      // 숫자
      if (ch >= '0' && ch <= '9') {
        tokens.push(this.readNumber());
        continue;
      }

      // 문자열
      if (ch === '"' || ch === "'") {
        tokens.push(this.readString());
        continue;
      }

      // 식별자 / 키워드
      if (
        (ch >= 'a' && ch <= 'z') ||
        (ch >= 'A' && ch <= 'Z') ||
        ch === '_'
      ) {
        tokens.push(this.readIdent());
        continue;
      }

      // 연산자 & 구분자
      this.advance();

      const tokenMap: Record<string, TokenType> = {
        '+': TokenType.PLUS,
        '-': TokenType.MINUS,
        '*': TokenType.STAR,
        '/': TokenType.SLASH,
        '(': TokenType.LPAREN,
        ')': TokenType.RPAREN,
        '{': TokenType.LBRACE,
        '}': TokenType.RBRACE,
        '[': TokenType.LBRACKET,
        ']': TokenType.RBRACKET,
        ',': TokenType.COMMA,
        ';': TokenType.SEMICOLON,
        ':': TokenType.COLON,
        '.': TokenType.DOT,
      };

      if (tokenMap[ch]) {
        tokens.push({ type: tokenMap[ch], value: ch, line, column: col });
      }

      // 2글자 연산자
      if (ch === '=' && this.current() === '=') {
        this.advance();
        tokens.push({ type: TokenType.EQ, value: '==', line, column: col });
        continue;
      }

      if (ch === '=' && this.current() !== '=') {
        tokens.push({ type: TokenType.ASSIGN, value: '=', line, column: col });
        continue;
      }

      if (ch === '!' && this.current() === '=') {
        this.advance();
        tokens.push({ type: TokenType.NE, value: '!=', line, column: col });
        continue;
      }

      if (ch === '<') {
        if (this.current() === '=') {
          this.advance();
          tokens.push({ type: TokenType.LE, value: '<=', line, column: col });
        } else {
          tokens.push({ type: TokenType.LT, value: '<', line, column: col });
        }
        continue;
      }

      if (ch === '>') {
        if (this.current() === '=') {
          this.advance();
          tokens.push({ type: TokenType.GE, value: '>=', line, column: col });
        } else {
          tokens.push({ type: TokenType.GT, value: '>', line, column: col });
        }
        continue;
      }

      if (ch === '&' && this.current() === '&') {
        this.advance();
        tokens.push({ type: TokenType.AND, value: '&&', line, column: col });
        continue;
      }

      if (ch === '|' && this.current() === '|') {
        this.advance();
        tokens.push({ type: TokenType.OR, value: '||', line, column: col });
        continue;
      }

      if (ch === '-' && this.current() === '>') {
        this.advance();
        tokens.push({ type: TokenType.ARROW, value: '->', line, column: col });
        continue;
      }

      if (ch === '=' && this.current() === '>') {
        this.advance();
        tokens.push({ type: TokenType.FAT_ARROW, value: '=>', line, column: col });
        continue;
      }
    }

    tokens.push({ type: TokenType.EOF, value: '', line: this.line, column: this.column });
    return tokens;
  }
}

// ============================================================================
// Parser (파서)
// ============================================================================

export interface ASTNode {
  type: string;
}

export interface Program extends ASTNode {
  type: 'Program';
  statements: Statement[];
}

export interface Statement extends ASTNode {}
export interface Expression extends ASTNode {}

// Dummy AST for now
export class FreeLangParser {
  private tokens: Token[];
  private pos: number = 0;

  constructor(tokens: Token[]) {
    this.tokens = tokens;
  }

  private current(): Token {
    if (this.pos >= this.tokens.length) {
      return this.tokens[this.tokens.length - 1]; // EOF
    }
    return this.tokens[this.pos];
  }

  private advance(): void {
    if (this.pos < this.tokens.length) {
      this.pos++;
    }
  }

  public parse(): Program {
    // Stub implementation - just count statements for now
    return {
      type: 'Program',
      statements: []
    };
  }
}

// ============================================================================
// Codegen (코드생성기)
// ============================================================================

export class FreeLangCodegen {
  public generate(ast: Program): string {
    // Stub implementation
    return '// Generated code\n';
  }
}

// ============================================================================
// Main Compiler
// ============================================================================

export class FreeLangCompiler {
  public compile(source: string): string {
    // Stage 1: Lexing
    const lexer = new FreeLangLexer(source);
    const tokens = lexer.tokenize();

    // Stage 2: Parsing
    const parser = new FreeLangParser(tokens);
    const ast = parser.parse();

    // Stage 3: Codegen
    const codegen = new FreeLangCodegen();
    const code = codegen.generate(ast);

    return code;
  }
}
