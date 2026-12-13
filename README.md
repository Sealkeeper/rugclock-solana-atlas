# RugClock Atlas — Live Solana Long-Tail Survival & Wash-Trading Research

[![Live API & Engine CI](https://github.com/Sealkeeper/rugclock-solana-atlas/actions/workflows/ci.yml/badge.svg)](https://github.com/Sealkeeper/rugclock-solana-atlas/actions/workflows/ci.yml)

> **Superteam × CoinGecko `Long Tail` Solana Hackathon — Analytics, Data & Media Track**
> **Live Interactive Editorial App**: **[https://sealkeeper.github.io/rugclock-solana-atlas/](https://sealkeeper.github.io/rugclock-solana-atlas/)**
> **Video Demo (28s Narrated Walkthrough)**: **[https://youtu.be/zMlQ7Ltby9Y](https://youtu.be/zMlQ7Ltby9Y)** ([Backup HD Web Player](https://sealkeeper.github.io/rugclock-solana-atlas/demo.html))
> **Data Attribution**: Live Solana DEX pool cohorts & turnover telemetry powered by **[CoinGecko API](https://www.coingecko.com/en/api)** & GeckoTerminal.

![RugClock Atlas Live Editorial View](docs/atlas-hero.png)

---

## The Original Insight

Every day, thousands of long-tail tokens launch on Solana. Crypto Twitter celebrates headline 24h volumes and "+500%" pumps—but almost nobody measures the **live cross-sectional chasm** between newly launched pools and surviving trending pools in real time.

**RugClock Atlas** is a self-updating, Financial-Times-style **Live Data Journalism & Quantitative Research Terminal** that samples both ends of the Solana long-tail lifecycle simultaneously to publish four original, immediately shareable metrics:
1. **Liquidity Survival Multiple** (`Median Trending Liquidity / Median New-Launch Liquidity` — live structural barrier to survival, typically `100×–300×`).
2. **The Wash-Trading Illusion (Log-Log Scatter)** — exposes live pools generating `>15×` daily volume relative to real pool reserves.
3. **Solana Liquidity Lorenz Curve & Gini Coefficient** — quantifies winner-take-all liquidity concentration across surviving pools.
4. **1-Click 1200×675 Editorial Twitter/X Infographic PNG + Live CSV Export** — turns live CoinGecko & Solana RPC data into publication-ready media in one click.

---

## System Architecture

```mermaid
flowchart LR
  CG1["CoinGecko /new_pools"] --> STAT["Cross-Sectional Stats Engine (Survival Multiple / Gini / Wash Rate)"]
  CG2["CoinGecko /trending_pools"] --> STAT
  SOL["Solana Mainnet RPC (TPS / Epoch / Parallel SPL Mint Audit)"] --> STAT
  STAT --> VIZ["FT-Style Interactive Atlas (Log-Log Scatter + Lorenz Curve)"]
  VIZ --> EXP["1-Click 1200x675 X Infographic PNG + Live CSV Export"]
```

---

## How CoinGecko API is Used

RugClock samples two live Solana cohorts concurrently from the **CoinGecko Onchain API** (`https://pro-api.coingecko.com/api/v3/onchain` via optional `COINGECKO_API_KEY`, with automatic zero-config fallback to public **GeckoTerminal v2 API** `https://api.geckoterminal.com/api/v2`):

| CoinGecko Endpoint | Analytical Computation |
| :--- | :--- |
| `GET /networks/solana/new_pools?page=1` | Measures newly launched pool median liquidity, sub-$10K mortality share, DEX origin share (PumpFun vs Meteora vs Raydium), and median launch age in hours. |
| `GET /networks/solana/trending_pools?page=1` | Measures surviving pool median depth, liquidity Gini coefficient & Lorenz curve, Top-20% concentration share, and `>15× Vol/Liq` wash-trading anomaly rate. |

All charts, exported 1200×675 PNG infographics, and page footers prominently attribute **[CoinGecko API](https://www.coingecko.com/en/api)**.

---

## How Solana is Used

RugClock pairs CoinGecko market microstructure with three live **Solana Mainnet-Beta JSON-RPC** (`https://solana-rpc.publicnode.com` / `https://api.mainnet-beta.solana.com`) endpoints:
1. **`getRecentPerformanceSamples` & `getEpochInfo`**: Computes real-time **Solana Mainnet TPS** and current Epoch directly in the masthead and exported infographic.
2. **Parallel `getAccountInfo` (`jsonParsed`)**: Audits up to 8 freshly launched SPL token mints concurrently to measure the live percentage of new Solana launches that have renounced vs. retained `mintAuthority` and `freezeAuthority`.

---

## Product Screenshots

### 1. Live Cross-Sectional Headlines, Log-Log Wash-Trading Scatter & Liquidity Lorenz Curve
![RugClock Atlas Hero](docs/atlas-hero.png)

### 2. DEX Venue Battlefield, Live Editorial Synthesis & Extreme Turnover Outliers
![RugClock Atlas Lower Analysis](docs/atlas-analysis.png)

### 3. Auto-Generated 1200×675 Publication-Ready X/Twitter Infographic PNG
![RugClock Exported Infographic](docs/atlas-infographic.png)

---

## Local Setup & Quick Start (Zero Dependencies, Node.js 18+)

```bash
git clone https://github.com/Sealkeeper/rugclock-solana-atlas.git
cd rugclock-solana-atlas
cp .env.example .env
npm test
# Open index.html directly in any browser (zero build step)
```

---

## Hackathon Build Scope
Built from scratch in December 2026 specifically for the **Superteam × CoinGecko Long Tail Solana Hackathon (Analytics, Data & Media Track)**.

## License
MIT
