/**
 * A true/false setting that may be left unset: unset sends nothing and the model's own default
 * applies (which may be on), so it is shown as its own choice, never as "False".
 */
export const OPTIONAL_FLAG_UNSET_LABEL = "The model's default";

export const OPTIONAL_FLAG_OPTIONS = [
  { value: 'true', label: 'True' },
  { value: 'false', label: 'False' },
];

/** '' (unset), 'true' or 'false' for a stored value. */
export function optionalFlagValue(raw: unknown): '' | 'true' | 'false' {
  return raw === true ? 'true' : raw === false ? 'false' : '';
}

/** The value to store: true, false, or undefined (unset: the pin default is removed). */
export function optionalFlagFromValue(value: string): boolean | undefined {
  return value === 'true' ? true : value === 'false' ? false : undefined;
}
