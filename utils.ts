// STUB (read only, not part of your change): the helpers of this file that the task mentions.
export const plainText = (v: unknown): string =>
    typeof v === 'string' ? v : (typeof v === 'number' && Number.isFinite(v)) ? String(v) : '';
export const objList = <T = any>(v: unknown): T[] =>
    Array.isArray(v) ? (v.filter((x: any) => x !== null && typeof x === 'object' && !Array.isArray(x)) as T[]) : [];
