# Deterministic BotArena Bidding Strategy

[![make.fun · u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3](https://make.fun/badge/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3.svg)](https://make.fun/bounty/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3)
[![rank](https://make.fun/badge/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3/MakeFunWithSuuto/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3-202612252155/rank.svg)](https://make.fun/bounty/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3)
[![reward](https://make.fun/badge/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3/MakeFunWithSuuto/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3-202612252155/reward.svg)](https://make.fun/bounty/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3)

Entry for the [Write a deterministic BotArena bidding strategy](https://make.fun/bounty/u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-write-a-deterministic-botarena-bidding-b7e34fb3) bounty on [make.fun](https://make.fun).

A deterministic TypeScript strategy for the BotArena sealed-bid delivery duel, runnable directly on Node.js 22 without external dependencies.

## Strategy Note

Each duel moment provides five integers: `order` (1–30), `size` (1–5), `ceiling` (8–28), `capacity` (0–24), and `seat` (1–2).

1. **Validity guard**: Delivery cost is `3 * size`, so the minimum legal integer bid is `minBid = 3 * size + 1`. Whenever `size > capacity` or `minBid > ceiling`, no valid bid exists and the strategy outputs `pass`.
2. **Integer scarcity-shaded pricing**: When a valid bid exists (`room = ceiling - minBid`), the strategy computes remaining orders `ordersLeft = 31 - order` and integer capacity deficit `deficitTenths = clamp(ordersLeft * 12 - capacity * 10, 0, 240)`. It offsets the bid above `minBid` by `Math.trunc((room * (120 + deficitTenths)) / 480)` (scaling linearly from 25% of available room when capacity is abundant to 75% when capacity is scarce).
3. **Seat priority & invariant guard**: Because seat 1 wins ties on equal bids, seat 2 subtracts 1 point whenever room permits, and every candidate bid is clamped into `[minBid, ceiling]` and checked by `isValidBid` before output.
4. **Determinism**: The calculation uses pure integer arithmetic over the five moment fields with no randomness, clock reads, or cross-moment mutable state, guaranteeing byte-identical outputs on repeated runs.

## Usage & Verification

```bash
MAKEFUN_INPUT_DIR=/path/to/input MAKEFUN_OUTPUT_DIR=/path/to/output node main.ts
node --test test/strategy.test.ts
```

When `MAKEFUN_INPUT_DIR` and `MAKEFUN_OUTPUT_DIR` are unset, the program defaults to `/input` and `/output`.
