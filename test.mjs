import assert from "node:assert/strict";
import { computeGini, median, fetchLiveSolanaAtlas } from "./atlas_analytics.mjs";

async function main() {
  console.log("1) Unit test: Gini coefficient & median accuracy...");
  assert.equal(computeGini([100, 100, 100, 100]), 0);
  assert.ok(computeGini([1, 1, 1, 1, 1000]) > 0.75);
  assert.equal(median([10, 2, 6]), 6);
  console.log("   PASS (Gini & median verified)");

  console.log("2) Live CoinGecko Dual-Cohort + Solana Mainnet-Beta TPS & Batch Mint Audit...");
  const report = await fetchLiveSolanaAtlas();
  console.log("   Samples:", report.sampleSizes);
  console.log("   Headlines:", report.headlineMetrics);
  console.log("   Solana Network:", report.solanaNetwork);
  assert.ok(report.sampleSizes.trending >= 10, "Expected >=10 live trending pools");
  assert.ok(report.sampleSizes.newLaunches >= 10, "Expected >=10 live new pools");
  assert.ok(report.solanaNetwork.liveTps > 100, "Expected live Solana TPS > 100");
  assert.ok(report.solanaNetwork.auditedMints >= 5, "Expected >=5 Solana SPL mints batch-audited");
  console.log("\nALL RUGCLOCK ATLAS TESTS PASSED.");
}

main().catch((err) => {
  console.error("RUGCLOCK TEST FAILED:", err);
  process.exit(1);
});
