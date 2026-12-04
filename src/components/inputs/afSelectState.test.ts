import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

// An option's state ("Not downloaded · 9.6 GB") is a line of its own under the label, wrapped and never
// cut by the check mark of a selected row; the label above it may shorten.
describe('AfSelect option state line', () => {
  it('renders the state under the label, and the stylesheet lets it wrap', () => {
    const source = readFileSync(new URL('./AfSelect.tsx', import.meta.url), 'utf8');
    expect(source).toMatch(/o\.state \? <span className="af-select-option-state">\{o\.state\}<\/span>/);
    const css = readFileSync(new URL('../../styles/index.css', import.meta.url), 'utf8');
    const rule = css.slice(css.indexOf('.af-select-option-label > .af-select-option-state {'));
    expect(rule.slice(0, rule.indexOf('}'))).toMatch(/white-space: normal;[\s\S]*text-overflow: clip;/);
  });
});
