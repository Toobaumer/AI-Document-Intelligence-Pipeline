/**
 * Converts cleaned plain text (extracted from a PDF) into simple, readable
 * Markdown.
 *
 * PDFs have no real structure once text is extracted, so this uses a few
 * lightweight heuristics rather than trying to perfectly reconstruct the
 * original layout:
 *
 *  - Short, standalone, title-like lines (no ending punctuation, not too
 *    long) are promoted to Markdown headings ("## Heading").
 *  - Lines that look like bullet markers (-, *, •, digits followed by ".")
 *    are normalized into proper Markdown list syntax.
 *  - Everything else is kept as normal paragraph text, with paragraphs
 *    separated by a blank line.
 */
export function convertTextToMarkdown(cleanedText: string): string {
  const lines = cleanedText.split('\n');
  const markdownLines: string[] = [];

  const bulletPattern = /^\s*([-*•]|\d+[.)])\s+(.*)$/;

  for (const rawLine of lines) {
    const line = rawLine.trim();

    if (line.length === 0) {
      markdownLines.push('');
      continue;
    }

    const bulletMatch = line.match(bulletPattern);
    if (bulletMatch) {
      markdownLines.push(`- ${bulletMatch[2]}`);
      continue;
    }

    if (looksLikeHeading(line)) {
      markdownLines.push(`## ${line}`);
      continue;
    }

    markdownLines.push(line);
  }

  return markdownLines
    .join('\n')
    .replace(/\n{3,}/g, '\n\n') // keep spacing tidy after conversion
    .trim();
}

/**
 * Heuristic: a line is treated as a heading if it's short, doesn't end in
 * sentence punctuation, and isn't just a bullet/number fragment.
 */
function looksLikeHeading(line: string): boolean {
  const wordCount = line.split(/\s+/).length;
  const endsLikeSentence = /[.,;:]$/.test(line);
  const isAllCapsOrTitle = line === line.toUpperCase() || /^[A-Z0-9][^a-z]*$/.test(line);

  return wordCount <= 8 && !endsLikeSentence && (isAllCapsOrTitle || wordCount <= 5);
}
