import ts from 'typescript';

function section(statement: ts.Statement) {
  if (ts.isImportDeclaration(statement) || ts.isImportEqualsDeclaration(statement)) {
    return 'imports';
  }
  if (ts.isFunctionDeclaration(statement) && statement.body) return statement;
  if (ts.isExpressionStatement(statement) && ts.isCallExpression(statement.expression)) {
    const callee = statement.expression.expression;
    if (ts.isPropertyAccessExpression(callee)) return callee.name.text;
  }
  return statement.kind;
}

export function spaceGeneratedSource(filename: string, text: string): string {
  if (!/\.(?:[cm]?[jt]s|[jt]sx)$/.test(filename)) return text;

  const file = ts.createSourceFile(filename, text, ts.ScriptTarget.Latest);
  if (
    (file as ts.SourceFile & { parseDiagnostics: readonly ts.Diagnostic[] }).parseDiagnostics.length
  )
    return text;

  const chunks = [];
  let cursor = 0;
  for (let index = 1; index < file.statements.length; index++) {
    const previous = file.statements[index - 1];
    const next = file.statements[index];

    if (section(previous) === section(next)) continue;

    const boundary = ts.getTrailingCommentRanges(text, previous.end)?.at(-1)?.end ?? previous.end;
    const gap = text.slice(boundary, next.getStart(file));
    const newline = /\r?\n/.exec(gap);
    if (!newline || /\r?\n[ \t]*\r?\n/.test(gap)) continue;

    const offset = boundary + newline.index + newline[0].length;
    chunks.push(text.slice(cursor, offset), newline[0]);
    cursor = offset;
  }
  return chunks.join('') + text.slice(cursor);
}
