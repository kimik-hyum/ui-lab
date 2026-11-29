// Line numbers refer to the source after comparison markers have been stripped.
export function codeExcerpt(code: string, highlightedLines: number[]) {
  const source = code.split('\n');
  const focus = new Set(highlightedLines.filter((n) => Number.isInteger(n) && n >= 1 && n <= source.length));
  const rows: { number: number | null; text: string; focused: boolean }[] = [];
  let previous = 0;
  for (let n = 1; n <= source.length; n++) {
    if (!focus.has(n) && !focus.has(n - 1) && !focus.has(n + 1)) continue;
    if (previous && n > previous + 1) rows.push({ number: null, text: '⋯', focused: false });
    rows.push({ number: n, text: source[n - 1], focused: focus.has(n) });
    previous = n;
  }

  // Reclaim the shared outer indentation in narrow viewports, keeping nested blocks aligned.
  const indents = rows.filter((row) => row.number && row.text.trim()).map((row) => row.text.search(/\S/));
  const indent = indents.length ? Math.min(...indents) : 0;
  const text = rows.map((row) => row.number ? row.text.slice(indent) : row.text).join('\n');
  return { rows, text };
}
