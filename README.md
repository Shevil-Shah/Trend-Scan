# Indian Stock Pattern Scanner

A highly polished, high-performance, full-stack **Technical Chart Pattern Scanner** designed specifically for Indian equity markets (NSE/BSE). Powered by classical geometric algorithms, real-time Yahoo Finance proxies, and intelligent **Gemini AI** tactical visual trade reviews.

---

## 🚀 Key Features

*   **Classical Chart Pattern Matching Engine**: Mathematically identifies 13+ classical geometric formations:
    *   *Reversals*: Double Top, Double Bottom, Head and Shoulders, Inverse Head & Shoulders
    *   *Consolidations*: Ascending, Descending, & Symmetrical Triangles, Rising and Falling Wedges
    *   *Continuations*: Bull/Bear Flags and Pennants
    *   *Breakouts*: Support Breakdowns and Resistance Breakouts
*   **Interactive Candlestick SVG charts**: Native custom responsive viewport overlays that plot support levels, necklines, entry targets, and stop losses. Includes toggleable technical indicators (SMA 20, EMA 50) and mouse-hover coordinates.
*   **Gemini AI Tactical Report**: Connects server-side to the modern `@google/genai` model `gemini-3.5-flash` to outline CMT trade assessments, volume patterns, and risk/reward multipliers.
*   **Advanced Dashboard Filtering**: Instantly filters NSE constituent scan indices by sector, market cap tier, confidence, timeframe, or personal watchlists.
*   **Dynamic Alerts System**: Emits audio chime signals and native OS push notifications when fresh breakout setups are detected.

---

## 🛠️ Architecture & Separation of Concerns

1.  `server.ts`: Node/Express server serving as a CORS-free proxy to query chart bars from Yahoo Finance. Features scheduled scans and cached analytical patterns.
2.  `src/utils/patternEngine.ts`: The core mathematical solver, calculating pivots (local peaks and troughs) and matching classical geometry thresholds with precision.
3.  `src/components/InteractiveChart.tsx`: Lightweight, high-performance SVG drawing canvas with interactive hover state controls.
4.  `src/components/AIPrediction.tsx`: Displays server-side AI evaluation.
5.  `src/components/StatsDashboard.tsx`: Interactive visual tables tracing historical pattern reliability and hit-rate scoring.

---

## 💻 Local Installation & Setup

Ensure you have **Node.js (v18 or higher)** and **npm** installed.

### 1. Clone & Install Dependencies
```bash
# Navigate to workspace directory and install packages
npm install
```

### 2. Configure Environment Variables
Create a `.env` file (or refer to `.env.example`) in the core folder to load private credentials:

```env
# Required to unlock intelligent Gemini Trade Reports
GEMINI_API_KEY="YOUR_GEMINI_API_KEY"

# Standard host URL for reference links
APP_URL="http://localhost:3000"
```

### 3. Run the Development Server
```bash
# Deploys tsx server.ts fullstack on http://localhost:3000
npm run dev
```

### 4. Compile Production Builds
```bash
# Bundles client script with Vite and server with esbuild cleanly under CJS
npm run build

# Start stand-alone production container
npm run start
```

---

## 📚 Technical Pattern Definitions & Calibration

*   **Pivots Profile**: Identified using a sliding bilateral scanning window (size 3-5). High values must exceed all neighbors within the interval.
*   **Tolerance Offset**: Standard double tops and bottoms use an error margin of `< 2.5%` separation to qualify.
*   **Trend Slope Lines**: Calculated via linear regression fits over consecutive swing extremes.
