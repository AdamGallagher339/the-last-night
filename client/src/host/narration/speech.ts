/**
 * Display text → what is said. A leading "..." is dropped, an inner one becomes a comma pause, a closing one a full stop.
 * SHOUTING headlines become sentence case; mixed-case lines (which carry names as written) are left alone.
 */
export function toSpeech(line: string): string {
  const text = line
    .replace(/^\s*\.{3}\s*/, '')
    .replace(/\.{3}\s*$/, '.')
    .replace(/\s*\.{3}\s*/g, ', ');
  if (text !== text.toUpperCase()) return text;
  const lower = text.toLowerCase();
  return lower.charAt(0).toUpperCase() + lower.slice(1);
}
