import { getNodeTemplate } from '../types/nodes';

/** Whether a node's `number` input takes whole numbers only (its template says so: `wholeNumber`). */
export function isWholeNumberPin(nodeType: string, pinId: string): boolean {
  const template = getNodeTemplate(nodeType as Parameters<typeof getNodeTemplate>[0]);
  return Boolean(template?.inputs.find((pin) => pin.id === pinId)?.wholeNumber);
}

/**
 * The value a number field stores: undefined for an empty field, the number when it is one the
 * pin takes, else null (refused: a decimal on a whole-number pin, or not a number), so the field
 * keeps the stored value and never stores a value the runtime would refuse.
 */
export function numberFieldValue(text: string, wholeNumber: boolean): number | undefined | null {
  if (!text.trim()) return undefined;
  const n = Number(text);
  if (!Number.isFinite(n)) return null;
  if (wholeNumber && !Number.isInteger(n)) return null;
  return n;
}
