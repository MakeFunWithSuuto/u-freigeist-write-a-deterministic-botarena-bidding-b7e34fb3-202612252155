import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import test from 'node:test';
import { chooseBid, COST_PER_UNIT, isValidBid, solveInput, type Moment } from '../main.ts';

const BID_RE = /^[1-9][0-9]{0,8}$/;
const MAIN_PATH = join(import.meta.dirname, '..', 'main.ts');

test('exhaustive sweep of all size x ceiling x capacity x seat combinations', () => {
  for (const order of [1, 10, 20, 30]) {
    let validCount = 0;
    let invalidCount = 0;
    let bidCount = 0;

    for (let size = 1; size <= 5; size++) {
      for (let ceiling = 8; ceiling <= 28; ceiling++) {
        for (let capacity = 0; capacity <= 24; capacity++) {
          for (const seat of [1, 2]) {
            const m: Moment = { order, size, ceiling, capacity, seat };
            const ans = chooseBid(m);
            const hasValidBid = size <= capacity && ceiling > COST_PER_UNIT * size;

            if (!hasValidBid) {
              invalidCount++;
              assert.equal(ans, 'pass', `expected pass for ${JSON.stringify(m)}, got ${ans}`);
            } else {
              validCount++;
              assert.match(ans, BID_RE, `expected plain integer bid for ${JSON.stringify(m)}, got ${ans}`);
              const bid = Number(ans);
              assert.ok(isValidBid(bid, m), `invalid bid ${bid} for ${JSON.stringify(m)}`);
              if (ceiling === COST_PER_UNIT * size + 1) {
                assert.equal(bid, ceiling, `single-valid-bid boundary mismatch for ${JSON.stringify(m)}`);
              }
              bidCount++;
            }
          }
        }
      }
    }

    assert.equal(validCount, 2001 * 2);
    assert.equal(invalidCount, 624 * 2);
    assert.equal(bidCount, 2001 * 2);
  }
});

test('scarcity monotonicity and seat 2 undercutting', () => {
  for (let order = 1; order <= 30; order += 5) {
    for (let size = 1; size <= 5; size++) {
      const ceiling = 28;
      let prevBid = Infinity;
      for (let capacity = size; capacity <= 24; capacity++) {
        const b1 = Number(chooseBid({ order, size, ceiling, capacity, seat: 1 }));
        const b2 = Number(chooseBid({ order, size, ceiling, capacity, seat: 2 }));
        assert.ok(b2 <= b1, `seat 2 (${b2}) exceeded seat 1 (${b1})`);
        assert.ok(b1 <= prevBid, `bid increased as capacity grew: ${b1} > ${prevBid}`);
        prevBid = b1;
      }
    }
  }
});

test('single-moment and all-invalid inputs', () => {
  assert.equal(solveInput('1\n10 5 16 5 1\n'), '16\n');

  const lines: string[] = ['1200'];
  for (let i = 0; i < 400; i++) lines.push(`${(i % 30) + 1} 5 15 24 ${(i % 2) + 1}`);
  for (let i = 0; i < 400; i++) lines.push(`${(i % 30) + 1} 4 28 3 ${(i % 2) + 1}`);
  for (let i = 0; i < 400; i++) lines.push(`${(i % 30) + 1} 5 12 2 ${(i % 2) + 1}`);
  const out = solveInput(`${lines.join('\n')}\n`).trimEnd().split('\n');
  assert.equal(out.length, 1200);
  assert.ok(out.every((line) => line === 'pass'));
});

test('CLI produces byte-identical output across two runs on 6,000 moments well within 3s cap', () => {
  const work = mkdtempSync(join(tmpdir(), 'botarena-test-'));
  try {
    const inDir = join(work, 'in');
    const outDir1 = join(work, 'out1');
    const outDir2 = join(work, 'out2');
    const lines = ['6000'];
    for (let i = 0; i < 6000; i++) {
      const order = (i % 30) + 1;
      const size = (i % 5) + 1;
      const ceiling = 8 + ((i * 7) % 21);
      const capacity = order === 1 ? 24 : (i * 11) % 25;
      const seat = (Math.floor(i / 30) % 2) + 1;
      lines.push(`${order} ${size} ${ceiling} ${capacity} ${seat}`);
    }
    const inFile = join(inDir, 'stress6000.in');
    execFileSync('mkdir', ['-p', inDir]);
    writeFileSync(inFile, `${lines.join('\n')}\n`, 'utf8');

    const t0 = performance.now();
    execFileSync(process.execPath, [MAIN_PATH], {
      env: { ...process.env, MAKEFUN_INPUT_DIR: inDir, MAKEFUN_OUTPUT_DIR: outDir1 },
    });
    const elapsedMs = performance.now() - t0;

    execFileSync(process.execPath, [MAIN_PATH], {
      env: { ...process.env, MAKEFUN_INPUT_DIR: inDir, MAKEFUN_OUTPUT_DIR: outDir2 },
    });

    const bytes1 = readFileSync(join(outDir1, 'stress6000.out'));
    const bytes2 = readFileSync(join(outDir2, 'stress6000.out'));
    assert.ok(bytes1.equals(bytes2), 'outputs differed between two runs');
    assert.ok(bytes1.byteLength <= 262144, `output too large: ${bytes1.byteLength}`);
    assert.ok(elapsedMs < 1500, `elapsed ${elapsedMs.toFixed(1)} ms too close to 3000 ms cap`);
    assert.equal(bytes1.toString('utf8').trimEnd().split('\n').length, 6000);
  } finally {
    rmSync(work, { recursive: true, force: true });
  }
});
