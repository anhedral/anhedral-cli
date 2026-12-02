// npm 11 returns an array. npm 12 indexes the same pack records by package name.
export function parseNpmPackJson(output) {
  const start = output.search(/^[{\[]/m);
  if (start < 0) throw new Error('Missing npm pack JSON output');
  const end = output.lastIndexOf(output[start] === '[' ? ']' : '}');
  const parsed = JSON.parse(output.slice(start, end + 1));
  return Array.isArray(parsed) ? parsed : Object.values(parsed);
}
