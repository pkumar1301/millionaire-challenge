// Chapter 1 · Open for Business — canonical fixture (spec §3). Original fictional data.
import { cents } from '../domain/money.ts';

export const CH1 = {
  id: 'ch1-open-for-business',
  title: 'Open for Business',
  founderDeposit: cents(25_000),   // each founder
  sharesEach: 50_000,
  coFounder: 'Dana',
  customer: 'Harbor Greens Co-op',
  kits: 200,
  kitCost: cents(30),
  price: cents(65),
  shipDay: 7,
  terms: 30,                       // calendar days after shipment
  invoiceId: 'INV-001',
  payroll: { day: 14, amount: cents(2_000) },
  rent: { day: 21, amount: cents(1_000) },
  checks: {
    where: { id: 'ch1-where-receivable', answer: 'office' },
    late: { id: 'ch1-late-payment', transfer: { day: 40, collectDay: 47, answer: cents(41_000) } },
  },
} as const;

/** Expected state after each tutorial beat. Used by tests and by the in-game debrief. */
export const CH1_EXPECTED = {
  afterCapital: { cash: cents(50_000), equity: cents(50_000) },
  afterKits: { cash: cents(44_000), inv: cents(6_000), profit: 0 },
  afterShip: { cash: cents(44_000), ar: cents(13_000), inv: 0, profit: cents(7_000) },
  afterPayroll: { cash: cents(42_000), ar: cents(13_000), profit: cents(5_000) },
  afterRent: { cash: cents(41_000), ar: cents(13_000), profit: cents(4_000) },
  afterCollect: { cash: cents(54_000), ar: 0, profit: cents(4_000) },
} as const;

export const CHAPTERS = [
  'Open for Business', 'The Order That Is Too Big', 'The First Backer', 'The Workshop Is Full',
  'Rent by the Trip', 'The Bad Quarter', 'The Board Wants Its Money', 'Buy the Missing Piece',
  'The Growth Trap', 'The Millionaire Decision',
] as const;
