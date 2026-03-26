/**
 * FreeLang-G Game AST (Abstract Syntax Tree)
 *
 * 게임 개발을 위한 최소 AST 노드들
 * + 자가호스팅을 위한 언어 확장 (Struct, Array<T>, Match, String)
 */

// ============================================================================
// Type System
// ============================================================================

export interface TypeInfo {
  name: string;          // 'f32', 'string', 'array', 'struct', 등
  elementType?: TypeInfo; // array<T>의 T, 또는 null
  genericArgs?: TypeInfo[]; // map<K,V>, struct<> 등
  isArray?: boolean;
  isMap?: boolean;
  isStruct?: boolean;
}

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

export interface IndexExpr extends Expression {
  type: 'IndexExpr';
  object: Expression;
  index: Expression;
}

export interface StructLiteral extends Expression {
  type: 'StructLiteral';
  fields: Map<string, Expression>;
}

export interface MatchExpr extends Expression {
  type: 'MatchExpr';
  scrutinee: Expression;
  cases: MatchCase[];
}

export interface MatchCase {
  pattern: Expression | string; // pattern matching (literal or identifier)
  body: Expression | Statement;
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
  typeInfo?: TypeInfo;  // 파싱된 타입 정보
  initializer?: Expression;
  mutable: boolean; // let vs const
}

export interface FunctionDecl extends Statement {
  type: 'FunctionDecl';
  name: string;
  params: Parameter[];
  returnType?: string;
  returnTypeInfo?: TypeInfo; // 파싱된 반환 타입 정보
  body: BlockStmt;
}

export interface Parameter {
  name: string;
  typeAnnotation: string;
  typeInfo?: TypeInfo; // 파싱된 타입 정보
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

export interface StructDef extends Statement {
  type: 'StructDef';
  name: string;
  fields: StructField[];
}

export interface StructField {
  name: string;
  typeAnnotation: string;
}

export interface MatchStmt extends Statement {
  type: 'MatchStmt';
  scrutinee: Expression;
  cases: MatchCaseStmt[];
}

export interface MatchCaseStmt {
  pattern: Expression | string;
  body: BlockStmt | Statement;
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
