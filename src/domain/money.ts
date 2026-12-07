// Money is stored as integer US cents. Convert only at the edges.

export type Cents = number;

export const cents = (dollars: number): Cents => Math.round(dollars * 100);

export const dollars = (c: Cents): number => c / 100;

/** "$44,000" or "−$2,000" (true minus sign, whole dollars). */
export function fmt(c: Cents): string {
  const v = Math.round(c / 100);
  return (v < 0 ? '−$' : '$') + Math.abs(v).toLocaleString('en-US');
}

/** Signed change, e.g. "+$13,000" / "−$1,000" / "$0". */
export function fmtSigned(c: Cents): string {
  const sign = c > 0 ? '+' : c < 0 ? '−' : '';
  return sign + '$' + Math.abs(Math.round(c / 100)).toLocaleString('en-US');
}
