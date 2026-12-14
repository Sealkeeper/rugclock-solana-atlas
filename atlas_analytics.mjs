/**
 * RugClock Atlas Analytics Engine
 * Live cross-sectional market-structure telemetry comparing newly launched vs. surviving
 * trending Solana DEX pools via CoinGecko Onchain API + Solana Mainnet-Beta JSON-RPC.
 * Zero runtime dependencies (Node.js 18+).
 */

const API_KEY = process.env.COINGECKO_API_KEY || "";
const API_BASE = API_KEY
  ? "https://pro-api.coingecko.com/api/v3/onchain"
  : "https://api.geckoterminal.com/api/v2";
const SOLANA_RPC =
  process.env.SOLANA_RPC_URL || "https://solana-rpc.publicnode.com";

const HEADERS = {
  accept: "application/json",
  "user-agent": "rugclock-solana-atlas/1.0",
  ...(API_KEY ? { "x-cg-pro-api-key": API_KEY } : {}),
};

async function fetchJson(path, retries = 3) {
  let lastErr;
  for (let attempt = 0; attempt < retries; attempt++) {
    const ctrl = new AbortController();
    const t = setTimeout(() => ctrl.abort(), 9000);
    try {
      const res = await fetch(`${API_BASE}${path}`, { headers: HEADERS, signal: ctrl.signal });
      if (res.status === 429 && attempt < retries - 1) {
        clearTimeout(t);
        await new Promise((r) => setTimeout(r, 2500 * (attempt + 1)));
        continue;
      }
      if (!res.ok) throw new Error(`CoinGecko HTTP ${res.status}`);
      return await res.json();
    } catch (err) {
      lastErr = err;
      if (attempt < retries - 1) {
        await new Promise((r) => setTimeout(r, 1500 * (attempt + 1)));
      }
    } finally {
      clearTimeout(t);
    }
  }
  throw lastErr || new Error("CoinGecko fetch failed");
}

async function solanaRpc(method, params = []) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 7500);
  try {
    const res = await fetch(SOLANA_RPC, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ jsonrpc: "2.0", id: 1, method, params }),
      signal: ctrl.signal,
    });
    if (!res.ok) throw new Error(`Solana RPC HTTP ${res.status}`);
    const j = await res.json();
    if (j.error) throw new Error(j.error.message || "RPC error");
    return j.result;
  } finally {
    clearTimeout(t);
  }
}

export function normalizePool(item, cohort = "trending") {
  const a = item?.attributes || item || {};
  const tx = a.transactions?.h24 || {};
  const liq = parseFloat(a.reserve_in_usd ?? a.liquidityUsd) || 0;
  const vol = parseFloat(a.volume_usd?.h24 ?? a.volume24hUsd) || 0;
  const buys = Number(tx.buys ?? a.buys24h) || 0;
  const sells = Number(tx.sells ?? a.sells24h) || 0;
  const ageHours = a.pool_created_at
    ? Math.max(0.05, (Date.now() - Date.parse(a.pool_created_at)) / 3_600_000)
    : Number(a.ageHours || (cohort === "new" ? 0.8 : 240));
  const baseMint = (item?.relationships?.base_token?.data?.id || a.baseMint || "").replace(/^solana_/, "");

  return {
    cohort,
    name: a.name || "UNKNOWN / SOL",
    dex: (item?.relationships?.dex?.data?.id || a.dex || "solana").toUpperCase(),
    address: a.address || item?.id || "",
    baseMint,
    priceUsd: parseFloat(a.base_token_price_usd ?? a.priceUsd) || 0,
    liquidityUsd: liq,
    volume24hUsd: vol,
    volToLiq: liq > 0 ? Number((vol / liq).toFixed(2)) : 0,
    change24h: parseFloat(a.price_change_percentage?.h24 ?? a.change24h) || 0,
    buys24h: buys,
    sells24h: sells,
    buySharePct: buys + sells > 0 ? Number(((buys / (buys + sells)) * 100).toFixed(1)) : 50,
    ageHours: Number(ageHours.toFixed(2)),
  };
}

export function median(values) {
  const sorted = values.filter(Number.isFinite).slice().sort((a, b) => a - b);
  if (!sorted.length) return 0;
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

/**
 * Computes Gini Coefficient (0 = uniform liquidity, 1 = winner-take-all monopoly).
 */
export function computeGini(values) {
  const arr = values.filter((v) => Number.isFinite(v) && v >= 0).slice().sort((a, b) => a - b);
  const n = arr.length;
  if (n < 2) return 0;
  const total = arr.reduce((s, v) => s + v, 0);
  if (total <= 0) return 0;
  let weightedSum = 0;
  for (let i = 0; i < n; i++) weightedSum += (i + 1) * arr[i];
  const gini = (2 * weightedSum) / (n * total) - (n + 1) / n;
  return Number(Math.max(0, Math.min(1, gini)).toFixed(3));
}

export function computeAtlasStats(trendingPools, newPools, rpcTelemetry = {}) {
  const all = [...trendingPools, ...newPools];
  const dexCounts = {};
  for (const p of all) {
    const k = p.dex || "OTHER";
    if (!dexCounts[k]) dexCounts[k] = { dex: k, newCount: 0, trendingCount: 0, totalLiqUsd: 0 };
    if (p.cohort === "new") dexCounts[k].newCount += 1;
    else dexCounts[k].trendingCount += 1;
    dexCounts[k].totalLiqUsd += p.liquidityUsd;
  }

  const thinNewPct = newPools.length
    ? Math.round((newPools.filter((p) => p.liquidityUsd < 10_000).length / newPools.length) * 100)
    : 0;
  const washTrendingPct = trendingPools.length
    ? Math.round((trendingPools.filter((p) => p.volToLiq >= 15).length / trendingPools.length) * 100)
    : 0;

  return {
    sampledAt: new Date().toISOString(),
    sampleSizes: { trending: trendingPools.length, newLaunches: newPools.length },
    headlineMetrics: {
      medianNewLiquidityUsd: Math.round(median(newPools.map((p) => p.liquidityUsd))),
      medianTrendingLiquidityUsd: Math.round(median(trendingPools.map((p) => p.liquidityUsd))),
      liquiditySurvivalMultiple:
        median(newPools.map((p) => p.liquidityUsd)) > 0
          ? Number(
              (
                median(trendingPools.map((p) => p.liquidityUsd)) /
                median(newPools.map((p) => p.liquidityUsd))
              ).toFixed(1)
            )
          : 0,
      thinNewLaunchPct: thinNewPct,
      washTradingTrendingPct: washTrendingPct,
      trendingLiquidityGini: computeGini(trendingPools.map((p) => p.liquidityUsd)),
      medianNewAgeHours: Number(median(newPools.map((p) => p.ageHours)).toFixed(2)),
      medianTrendingAgeDays: Number((median(trendingPools.map((p) => p.ageHours)) / 24).toFixed(1)),
    },
    dexBreakdown: Object.values(dexCounts).sort(
      (a, b) => b.newCount + b.trendingCount - (a.newCount + a.trendingCount)
    ),
    solanaNetwork: rpcTelemetry,
  };
}

export async function fetchLiveSolanaAtlas() {
  const [trendJson, epochInfo, perfSamples] = await Promise.all([
    fetchJson("/networks/solana/trending_pools?page=1"),
    solanaRpc("getEpochInfo").catch(() => null),
    solanaRpc("getRecentPerformanceSamples", [3]).catch(() => []),
  ]);
  await new Promise((r) => setTimeout(r, 1200));
  const newJson = await fetchJson("/networks/solana/new_pools?page=1");

  const trending = (trendJson?.data || []).map((x) => normalizePool(x, "trending"));
  const fresh = (newJson?.data || []).map((x) => normalizePool(x, "new"));

  let liveTps = null;
  if (Array.isArray(perfSamples) && perfSamples.length) {
    const valid = perfSamples.filter((s) => s.samplePeriodSecs > 0);
    if (valid.length) {
      const avg = valid.reduce((sum, s) => sum + s.numTransactions / s.samplePeriodSecs, 0) / valid.length;
      liveTps = Math.round(avg);
    }
  }

  // Batch-audit up to 8 unique base SPL mints from new launches via getMultipleAccounts (jsonParsed)
  const newMints = [...new Set(fresh.map((p) => p.baseMint).filter((m) => m && m.length >= 32))].slice(0, 8);
  let mintAudit = { auditedMints: 0, activeMintAuthCount: 0, activeFreezeAuthCount: 0 };
  if (newMints.length) {
    const batch = await solanaRpc("getMultipleAccounts", [newMints, { encoding: "jsonParsed" }]).catch(() => null);
    const list = Array.isArray(batch?.value) ? batch.value : [];
    let activeM = 0, activeF = 0, ok = 0;
    for (const acct of list) {
      const info = acct?.data?.parsed?.info;
      if (!info) continue;
      ok++;
      if (info.mintAuthority) activeM++;
      if (info.freezeAuthority) activeF++;
    }
    mintAudit = { auditedMints: ok, activeMintAuthCount: activeM, activeFreezeAuthCount: activeF };
  }

  return computeAtlasStats(trending, fresh, {
    epoch: epochInfo?.epoch ?? null,
    absoluteSlot: epochInfo?.absoluteSlot ?? null,
    liveTps,
    ...mintAudit,
  });
}

export default {
  normalizePool,
  median,
  computeGini,
  computeAtlasStats,
  fetchLiveSolanaAtlas,
};
