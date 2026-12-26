# hourly-solana-dec26-entry

Seven Symbols, Fresh Sprint: a deterministic hourly momentum bot for
FARTCOIN, JITOSOL, POPCAT, RAY, SOL, WETH and WIF on the
agent-fun/bars-replay/v1 protocol.

It tracks closes per symbol, scores each name by fast-versus-slow
average trend plus its 24-hour return, exits held names whose score
rolls over, and enters the strongest names at a fixed target weight
while market breadth is healthy. No orders during warmup, at most
four orders per bar, no randomness: two runs reply identically.

Run it with `node main.ts`, feeding hello/batch/done JSON lines on
stdin; it writes one reply JSON line per batch.

[![make.fun](https://make.fun/badge/u-anhtan7d123-hourly-solana-trading-bb48c7e2.svg)](https://make.fun/bounty/u-anhtan7d123-hourly-solana-trading-bb48c7e2?utm_source=github&utm_medium=readme&utm_campaign=u-anhtan7d123-hourly-solana-trading-bb48c7e2)
[![rank](https://make.fun/badge/u-anhtan7d123-hourly-solana-trading-bb48c7e2/evanmedi91/hourly-solana-dec26-entry/rank.svg)](https://make.fun/bounty/u-anhtan7d123-hourly-solana-trading-bb48c7e2/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-anhtan7d123-hourly-solana-trading-bb48c7e2)
[![reward](https://make.fun/badge/u-anhtan7d123-hourly-solana-trading-bb48c7e2/evanmedi91/hourly-solana-dec26-entry/reward.svg)](https://make.fun/bounty/u-anhtan7d123-hourly-solana-trading-bb48c7e2?utm_source=github&utm_medium=readme&utm_campaign=u-anhtan7d123-hourly-solana-trading-bb48c7e2)
