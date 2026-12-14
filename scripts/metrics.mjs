// Sifat metrikalari (3-topshiriq, 6-band): LOC va siklomatik murakkablik V(G).
// TypeScript kompilyatorining o'z AST'i ishlatiladi — tashqi vosita kerak emas.
// Ishga tushirish (loyiha ildizida): node scripts/metrics.mjs [--json natija.json]
import { readdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import ts from 'typescript';

const ROOT = process.cwd();
const PARTS = { 'apps/api/src': 'Backend (API)', 'apps/web/src': 'Frontend (UI)', 'packages/shared/src': 'Umumiy (shared)' };
// Avtomatik yaratilgan yoki faqat ma'lumotdan iborat fayllar hisobga olinmaydi
const SKIP = [/vite-env\.d\.ts$/, /react-query\.d\.ts$/];

function walk(dir) {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    if (statSync(p).isDirectory()) return walk(p);
    return /\.(ts|tsx)$/.test(n) && !SKIP.some((r) => r.test(p)) ? [p] : [];
  });
}

/** Izoh va bo'sh qatorlarsiz kod qatorlari: kamida bitta (izoh bo'lmagan) token bor qatorlar */
function countLoc(sf) {
  const scanner = ts.createScanner(ts.ScriptTarget.Latest, false, sf.languageVariant, sf.text);
  const lines = new Set();
  for (let t = scanner.scan(); t !== ts.SyntaxKind.EndOfFileToken; t = scanner.scan()) {
    if (t === ts.SyntaxKind.SingleLineCommentTrivia || t === ts.SyntaxKind.MultiLineCommentTrivia) continue;
    const start = sf.getLineAndCharacterOfPosition(scanner.getTokenStart()).line;
    const end = sf.getLineAndCharacterOfPosition(scanner.getTokenEnd()).line;
    for (let l = start; l <= end; l++) lines.add(l);
  }
  return lines.size;
}

const isFunction = (n) =>
  ts.isFunctionDeclaration(n) || ts.isMethodDeclaration(n) || ts.isArrowFunction(n) || ts.isFunctionExpression(n) ||
  ts.isConstructorDeclaration(n) || ts.isGetAccessorDeclaration(n) || ts.isSetAccessorDeclaration(n);

const LOGICAL = new Set([
  ts.SyntaxKind.AmpersandAmpersandToken, ts.SyntaxKind.BarBarToken, ts.SyntaxKind.QuestionQuestionToken,
  ts.SyntaxKind.AmpersandAmpersandEqualsToken, ts.SyntaxKind.BarBarEqualsToken, ts.SyntaxKind.QuestionQuestionEqualsToken,
]);

/** Qaror nuqtasi: if, ?:, for/for-in/for-of, while, do, case, catch, &&, ||, ?? */
function isDecision(n) {
  switch (n.kind) {
    case ts.SyntaxKind.IfStatement: case ts.SyntaxKind.ConditionalExpression:
    case ts.SyntaxKind.ForStatement: case ts.SyntaxKind.ForInStatement: case ts.SyntaxKind.ForOfStatement:
    case ts.SyntaxKind.WhileStatement: case ts.SyntaxKind.DoStatement:
    case ts.SyntaxKind.CaseClause: case ts.SyntaxKind.CatchClause:
      return true;
    case ts.SyntaxKind.BinaryExpression:
      return LOGICAL.has(n.operatorToken.kind);
    default:
      return false;
  }
}

/** V(G) = qaror nuqtalari + 1; ichki funksiyalar alohida hisoblanadi */
function complexity(fn) {
  let d = 0;
  const visit = (n) => {
    if (n !== fn && isFunction(n)) return;
    if (isDecision(n)) d++;
    ts.forEachChild(n, visit);
  };
  ts.forEachChild(fn, visit);
  return d + 1;
}

function fnName(n, sf) {
  if (n.name && ts.isIdentifier(n.name)) return n.name.text;
  if (ts.isConstructorDeclaration(n)) return 'constructor';
  const p = n.parent;
  if (p && ts.isVariableDeclaration(p) && ts.isIdentifier(p.name)) return p.name.text;
  if (p && ts.isPropertyAssignment(p) && ts.isIdentifier(p.name)) return p.name.text;
  if (p && ts.isCallExpression(p)) {
    const callee = p.expression.getText(sf).replace(/\s+/g, '').split('.').slice(-2).join('.');
    return `(${callee} callback)`;
  }
  return '(anonim)';
}

const parts = {};
const functions = [];
for (const [dir, title] of Object.entries(PARTS)) {
  const files = walk(join(ROOT, dir));
  let loc = 0;
  let fnCount = 0;
  for (const file of files) {
    const sf = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
    loc += countLoc(sf);
    const visit = (n) => {
      if (isFunction(n)) {
        fnCount++;
        const line = sf.getLineAndCharacterOfPosition(n.getStart(sf)).line + 1;
        functions.push({ part: title, file: relative(ROOT, file).replace(/\\/g, '/'), line, name: fnName(n, sf), cc: complexity(n) });
      }
      ts.forEachChild(n, visit);
    };
    visit(sf);
  }
  parts[title] = { files: files.length, loc, functions: fnCount };
}

const ccs = functions.map((f) => f.cc);
const bands = { '1–5': 0, '6–10': 0, '11–20': 0, '>20': 0 };
for (const c of ccs) bands[c <= 5 ? '1–5' : c <= 10 ? '6–10' : c <= 20 ? '11–20' : '>20']++;
const totalLoc = Object.values(parts).reduce((s, p) => s + p.loc, 0);
const result = {
  parts,
  totalLoc,
  functions: functions.length,
  avgCc: Math.round((ccs.reduce((a, b) => a + b, 0) / ccs.length) * 100) / 100,
  medianCc: [...ccs].sort((a, b) => a - b)[Math.floor(ccs.length / 2)],
  maxCc: Math.max(...ccs),
  over10: functions.filter((f) => f.cc > 10).length,
  bands,
  top: [...functions].sort((a, b) => b.cc - a.cc).slice(0, 12),
  over10List: functions.filter((f) => f.cc > 10).sort((a, b) => b.cc - a.cc),
  byName: Object.fromEntries(functions.filter((f) => ['detectConflicts', 'findConflicts', 'classConflicts', 'membershipStatus', 'findOverlap', 'sell', 'publish', 'weekStreak'].includes(f.name)).map((f) => [`${f.name} (${f.file}:${f.line})`, f.cc])),
};

const out = process.argv.indexOf('--json');
if (out > 0) writeFileSync(process.argv[out + 1], JSON.stringify(result, null, 2));
console.log(JSON.stringify(result, null, 2));
