// Seven Symbols, Fresh Sprint, revised
// Deterministic hourly momentum bot for the bars-replay/v1 protocol.
// Reads hello/batch/done JSON lines on stdin, writes one reply per batch.

type Bar = { symbol: string; c: string };
type Position = { symbol: string; qty: string; cost_quote_units: string };
type Order = Record<string, unknown>;

const WARMUP_FALLBACK = 24;
const FAST = 6;
const SLOW = 24;
const MAX_ORDERS = 4;
const TARGET_WEIGHT = 0.18;
const MIN_NOTIONAL = 1000000n;

let warmup = WARMUP_FALLBACK;
let orderSeq = 0;
const closes = new Map<string, number[]>();

function mean(values: number[]): number {
  let total = 0;
  for (const v of values) total += v;
  return values.length ? total / values.length : 0;
}

function momentum(history: number[]): number {
  if (history.length < SLOW + 1) return 0;
  const last = history[history.length - 1];
  const fastAvg = mean(history.slice(-FAST));
  const slowAvg = mean(history.slice(-SLOW));
  const dayAgo = history[history.length - 1 - SLOW];
  const trend = slowAvg > 0 ? fastAvg / slowAvg - 1 : 0;
  const dayReturn = dayAgo > 0 ? last / dayAgo - 1 : 0;
  return trend * 2 + dayReturn;
}

function nextId(symbol: string, side: string): string {
  orderSeq += 1;
  return `sprint-${side}-${symbol.toLowerCase()}-${orderSeq}`;
}

function handleBatch(msg: any): void {
  const bars: Bar[] = Array.isArray(msg.bars) ? msg.bars : [];
  const priceNow = new Map<string, number>();
  for (const bar of bars) {
    const close = Number(bar.c) / 1e6;
    if (!closes.has(bar.symbol)) closes.set(bar.symbol, []);
    closes.get(bar.symbol)!.push(close);
    priceNow.set(bar.symbol, close);
  }
  const orders: Order[] = [];
  const seq = Number(msg.seq ?? 0);
  if (seq >= warmup) {
    const account = msg.account ?? {};
    const cash = BigInt(account.cash_quote_units ?? "0");
    const equity = BigInt(account.equity_quote_units ?? account.cash_quote_units ?? "0");
    const positions: Position[] = Array.isArray(account.positions) ? account.positions : [];
    const held = new Map<string, Position>();
    for (const pos of positions) held.set(pos.symbol, pos);
    const scored = bars
      .map((bar) => ({ symbol: bar.symbol, score: momentum(closes.get(bar.symbol) ?? []) }))
      .sort((a, b) => b.score - a.score || a.symbol.localeCompare(b.symbol));
    const breadth = scored.filter((s) => s.score > 0).length;
    // Exit held symbols whose momentum has rolled over.
    for (const item of scored) {
      if (orders.length >= MAX_ORDERS) break;
      const pos = held.get(item.symbol);
      if (pos && item.score < -0.004 && BigInt(pos.qty) > 0n) {
        orders.push({
          client_id: nextId(item.symbol, "sell"),
          symbol: item.symbol,
          side: "sell",
          qty: String(pos.qty),
          max_slippage_bps: 100,
        });
        held.delete(item.symbol);
      }
    }
    // Enter the strongest names while breadth is healthy.
    if (breadth >= 3) {
      let budget = cash;
      for (const item of scored) {
        if (orders.length >= MAX_ORDERS) break;
        if (item.score <= 0.002 || held.has(item.symbol)) continue;
        const wanted = BigInt(Math.floor(Number(equity) * TARGET_WEIGHT));
        const notional = wanted < budget ? wanted : budget;
        if (notional < MIN_NOTIONAL) continue;
        orders.push({
          client_id: nextId(item.symbol, "buy"),
          symbol: item.symbol,
          side: "buy",
          notional_quote_units: notional.toString(),
          max_slippage_bps: 100,
        });
        budget -= notional;
        held.set(item.symbol, { symbol: item.symbol, qty: "0", cost_quote_units: "0" });
      }
    }
  }
  process.stdout.write(JSON.stringify({ type: "reply", seq, orders }) + "\n");
}

let buffer = "";
process.stdin.setEncoding("utf8");
process.stdin.on("data", (chunk: string) => {
  buffer += chunk;
  let idx = buffer.indexOf("\n");
  while (idx >= 0) {
    const line = buffer.slice(0, idx).trim();
    buffer = buffer.slice(idx + 1);
    idx = buffer.indexOf("\n");
    if (!line) continue;
    let msg: any;
    try {
      msg = JSON.parse(line);
    } catch {
      continue;
    }
    if (msg.type === "hello") {
      if (Number.isFinite(msg.warmup_bars)) warmup = Number(msg.warmup_bars);
    } else if (msg.type === "batch") {
      handleBatch(msg);
    }
  }
});
// Revision: breadth gate stays at three rising symbols before entries open.
