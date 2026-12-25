/**
 * Deterministic BotArena sealed-bid delivery duel bidding strategy.
 *
 * Strategy note:
 * Each moment supplies (order, size, ceiling, capacity, seat).
 * The delivery cost is 3 points per capacity unit (cost = 3 * size), so a valid
 * integer bid must satisfy (cost + 1) <= bid <= ceiling and size <= capacity.
 * Whenever no valid bid exists, the strategy outputs "pass".
 * Otherwise it computes a deterministic scarcity-shaded bid inside [minBid, ceiling]:
 * as remaining capacity tightens against remaining orders (31 - order), the bid
 * shades higher toward the ceiling to reserve scarce capacity for higher-margin
 * orders. Because seat 1 wins equal bids, seat 2 shades 1 point lower when room
 * permits, and the result is clamped strictly into [minBid, ceiling].
 */

import { mkdirSync, readdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

export const COST_PER_UNIT = 3;
export const TOTAL_ORDERS = 30;
export const INITIAL_CAPACITY = 24;

export interface Moment {
  order: number;
  size: number;
  ceiling: number;
  capacity: number;
  seat: number;
}

export function isValidBid(bid: number, m: Moment): boolean {
  return (
    Number.isInteger(bid) &&
    m.size <= m.capacity &&
    bid > COST_PER_UNIT * m.size &&
    bid <= m.ceiling
  );
}

export function chooseBid(m: Moment): string {
  const cost = COST_PER_UNIT * m.size;
  const minBid = cost + 1;

  if (m.size > m.capacity || minBid > m.ceiling) {
    return 'pass';
  }

  const room = m.ceiling - minBid;
  if (room === 0) {
    return isValidBid(minBid, m) ? String(minBid) : 'pass';
  }

  const ordersLeft = Math.max(1, Math.min(TOTAL_ORDERS, TOTAL_ORDERS - m.order + 1));
  const expectedNeedTenths = ordersLeft * 12;
  const capacityTenths = m.capacity * 10;
  const deficitTenths = Math.max(
    0,
    Math.min(INITIAL_CAPACITY * 10, expectedNeedTenths - capacityTenths),
  );

  // Integer shading factor in [120/480, 360/480] = [0.25, 0.75].
  const numerator = 120 + deficitTenths;
  const marginOffset = Math.trunc((room * numerator) / 480);
  const seatAdjust = m.seat === 2 ? -1 : 0;
  const bid = Math.max(minBid, Math.min(m.ceiling, minBid + marginOffset + seatAdjust));

  return isValidBid(bid, m) ? String(bid) : 'pass';
}

export function solveInput(inputText: string): string {
  const clean = inputText.charCodeAt(0) === 0xfeff ? inputText.slice(1) : inputText;
  const lines = clean.split(/\r\n|\n|\r/);
  const count = Number(lines[0].trim());
  if (!Number.isInteger(count) || count < 0) {
    throw new Error(`Invalid moment count: ${lines[0]}`);
  }

  const out: string[] = new Array(count);
  for (let i = 0; i < count; i++) {
    const rawLine = lines[i + 1];
    if (rawLine === undefined) {
      throw new Error(`Missing moment line ${i + 1} of ${count}`);
    }
    const parts = rawLine.trim().split(/\s+/);
    const moment: Moment = {
      order: Number(parts[0]),
      size: Number(parts[1]),
      ceiling: Number(parts[2]),
      capacity: Number(parts[3]),
      seat: Number(parts[4]),
    };
    out[i] = chooseBid(moment);
  }

  return `${out.join('\n')}\n`;
}

export function runCli(): void {
  const inputDir = process.env.MAKEFUN_INPUT_DIR ?? '/input';
  const outputDir = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

  const entries = readdirSync(inputDir).filter((name) => name.endsWith('.in')).sort();
  if (entries.length === 0) {
    throw new Error(`No .in file found in ${inputDir}`);
  }

  mkdirSync(outputDir, { recursive: true });

  for (const filename of entries) {
    const id = filename.slice(0, -3);
    const inputText = readFileSync(join(inputDir, filename), 'utf8');
    const outputText = solveInput(inputText);
    writeFileSync(join(outputDir, `${id}.out`), outputText, 'utf8');
  }
}

function isExecutedAsMain(): boolean {
  if (typeof process.argv[1] !== 'string' || process.argv[1] === '') {
    return false;
  }
  try {
    return realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1]);
  } catch {
    return false;
  }
}

if (isExecutedAsMain()) {
  runCli();
}
