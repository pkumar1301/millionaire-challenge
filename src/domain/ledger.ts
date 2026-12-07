// Double-entry ledger. Every transaction must balance (debits = credits).
import type { Cents } from './money.ts';

export type Account =
  | 'cash' | 'ar' | 'inv'                       // assets
  | 'equity'                                    // contributed equity
  | 'revenue' | 'cogs' | 'payroll' | 'rent';    // income statement, closed into retained earnings

export const ASSETS: readonly Account[] = ['cash', 'ar', 'inv'];
const DEBIT_NORMAL: readonly Account[] = ['cash', 'ar', 'inv', 'cogs', 'payroll', 'rent'];

export const ACCOUNT_LABEL: Record<Account, string> = {
  cash: 'Cash', ar: 'Accounts receivable', inv: 'Inventory', equity: 'Contributed equity',
  revenue: 'Sales', cogs: 'Cost of crates sold', payroll: 'Payroll', rent: 'Rent',
};

export interface Line { a: Account; dr?: Cents; cr?: Cents }
export interface Txn { id: string; day: number; memo: string; lines: Line[] }
export type Balances = Record<Account, Cents>;

export const emptyBalances = (): Balances => ({
  cash: 0, ar: 0, inv: 0, equity: 0, revenue: 0, cogs: 0, payroll: 0, rent: 0,
});

export class UnbalancedTxnError extends Error {}

/** Posts a transaction in place. Rejects unbalanced or duplicate IDs. */
export function post(bal: Balances, journal: Txn[], t: Txn): void {
  if (journal.some(x => x.id === t.id)) throw new Error(`Duplicate transaction ${t.id}`);
  let dr = 0, cr = 0;
  for (const l of t.lines) { dr += l.dr ?? 0; cr += l.cr ?? 0; }
  if (dr !== cr) throw new UnbalancedTxnError(`Unbalanced transaction ${t.id}: Dr ${dr} ≠ Cr ${cr}`);
  for (const l of t.lines) {
    const d = (l.dr ?? 0) - (l.cr ?? 0);
    bal[l.a] += DEBIT_NORMAL.includes(l.a) ? d : -d;
  }
  journal.push(t);
}

export const profit = (b: Balances): Cents => b.revenue - b.cogs - b.payroll - b.rent;
export const totalAssets = (b: Balances): Cents => b.cash + b.ar + b.inv;
export const totalClaims = (b: Balances): Cents => b.equity + profit(b);
export const isBalanced = (b: Balances): boolean => totalAssets(b) === totalClaims(b);
