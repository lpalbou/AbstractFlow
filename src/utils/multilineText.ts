/**
 * Text of several lines in a one-line field. An `<input type="text">` strips line breaks from the
 * value it is given, so typing in it would write the text back joined into one line (lyrics lose
 * the lines under their section tags). Such text is shown read-only on the node, its breaks as
 * visible marks, and edited in the Properties drawer, which has a multi-line field.
 */
export const MULTILINE_PIN_TITLE = 'Several lines: edit them in Properties (a one-line field would join them).';

export function isMultilineText(value: unknown): value is string {
  return typeof value === 'string' && /[\r\n]/.test(value);
}

export function oneLinePreview(value: string): string {
  return value.replace(/\r\n|\r|\n/g, ' ⏎ ');
}
