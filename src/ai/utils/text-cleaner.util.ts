/**
 * Cleans raw PDF-extracted text so it is "AI-ready":
 *  - collapses duplicate spaces/tabs
 *  - removes excessive blank lines
 *  - normalizes Windows/Mac line breaks to \n
 *  - strips control/unwanted special characters that PDFs sometimes leak
 *
 * This runs BEFORE markdown conversion, since it's much easier to reason
 * about whitespace/noise on plain text than after markdown syntax is added.
 */
export function cleanExtractedText(rawText: string): string {
  let text = rawText;

  // 1. Normalize all line break styles to a single \n
  text = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');

  // 2. Remove non-printable / control characters (keep \n and \t)
  // eslint-disable-next-line no-control-regex
  text = text.replace(/[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/g, '');

  // 3. Remove common PDF artifacts: form-feed page breaks, stray bullet glyphs
  text = text.replace(/\f/g, '\n');

  // 4. Collapse duplicate spaces/tabs (but not newlines) into a single space
  text = text.replace(/[ \t]{2,}/g, ' ');

  // 5. Trim trailing whitespace on every line
  text = text
    .split('\n')
    .map((line) => line.trimEnd())
    .join('\n');

  // 6. Collapse 3+ consecutive blank lines down to a single blank line
  text = text.replace(/\n{3,}/g, '\n\n');

  // 7. Remove leading/trailing whitespace from the whole document
  text = text.trim();

  return text;
}
