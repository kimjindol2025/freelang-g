/**
 * FreeLang-G Game AST (Abstract Syntax Tree)
 *
 * 게임 개발을 위한 최소 AST 노드들
 */

// ============================================================================
// Expressions
// ============================================================================

export interface Expression {
  type: string;
  line: number;
  column: number;
  [key: string]: any; // 구체적인 타입들이 추가 필드를 가질 수 있음
}

export interface NumberLiteral extends Expression {
  type: 'NumberLiteral';
  value: number;
}

export interface StringLiteral extends Expression {
  type: 'StringLiteral';
  value: string;
}

export interface BooleanLiteral extends Expression {
  type: 'BooleanLiteral';
  value: boolean;
}

export interface Identifier extends Expression {
  type: 'Identifier';
  name: string;
}

export interface BinaryExpr extends Expression {
  type: 'BinaryExpr';
  left: Expression;
  operator: string;
  right: Expression;
}

export interface UnaryExpr extends Expression {
  type: 'UnaryExpr';
  operator: string;
  operand: Expression;
}

export interface CallExpr extends Expression {
  type: 'CallExpr';
  callee: Expression;
  args: Expression[];
}

export interface ArrayLiteral extends Expression {
  type: 'ArrayLiteral';
  elements: Expression[];
}

export interface MemberExpr extends Expression {
  type: 'MemberExpr';
  object: Expression;
  property: string;
}

// ============================================================================
// Statements
// ============================================================================

export interface Statement {
  type: string;
  line: number;
  column: number;
  [key: string]: any; // 구체적인 타입들이 추가 필드를 가질 수 있음
}

export interface BlockStmt extends Statement {
  type: 'BlockStmt';
  statements: Statement[];
}

export interface ExprStmt extends Statement {
  type: 'ExprStmt';
  expression: Expression;
}

export interface VarDecl extends Statement {
  type: 'VarDecl';
  name: string;
  typeAnnotation?: string;
  initializer?: Expression;
  mutable: boolean; // let vs const
}

export interface FunctionDecl extends Statement {
  type: 'FunctionDecl';
  name: string;
  params: Parameter[];
  returnType?: string;
  body: BlockStmt;
}

export interface Parameter {
  name: string;
  typeAnnotation: string;
}

export interface IfStmt extends Statement {
  type: 'IfStmt';
  condition: Expression;
  thenStmt: Statement;
  elseStmt?: Statement;
}

export interface WhileStmt extends Statement {
  type: 'WhileStmt';
  condition: Expression;
  body: Statement;
}

export interface ForStmt extends Statement {
  type: 'ForStmt';
  init?: VarDecl | ExprStmt;
  condition?: Expression;
  update?: Expression;
  body: Statement;
}

export interface LoopStmt extends Statement {
  type: 'LoopStmt';
  body: BlockStmt;
}

export interface ReturnStmt extends Statement {
  type: 'ReturnStmt';
  value?: Expression;
}

export interface BreakStmt extends Statement {
  type: 'BreakStmt';
}

export interface ContinueStmt extends Statement {
  type: 'ContinueStmt';
}

// ============================================================================
// Game-Specific Nodes
// ============================================================================

export interface GameModeDecl extends Statement {
  type: 'GameModeDecl';
  mode: 'game';
}

export interface AssetDecl extends Statement {
  type: 'AssetDecl';
  path: string;
  name: string;
}

export interface WindowDecl extends Statement {
  type: 'WindowDecl';
  width: Expression;
  height: Expression;
  title: Expression;
}

export interface OnKeyHandler extends Statement {
  type: 'OnKeyHandler';
  key: string;
  body: BlockStmt;
}

export interface OnMouseHandler extends Statement {
  type: 'OnMouseHandler';
  button: string;
  body: BlockStmt;
}

// ============================================================================
// Program
// ============================================================================

export interface GameProgram {
  type: 'GameProgram';
  mode?: GameModeDecl;
  window?: WindowDecl;
  declarations: (FunctionDecl | VarDecl | Statement)[];
  loop?: LoopStmt;
}
