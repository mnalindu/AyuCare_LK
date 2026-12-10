import { en, type StringKey } from './en';

export type { StringKey };

export type TParams = Record<string, string | number>;

/** Simple key lookup with {placeholder} interpolation. Unknown placeholders are left as-is. */
export function t(key: StringKey, params?: TParams): string {
  const template: string = en[key];
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (match, name: string) => {
    const value = params[name];
    return value === undefined ? match : String(value);
  });
}
