# Prediction Market Kelly & Expected-Value Calculator

A zero-dependency, 100% client-side web utility for sizing binary event contracts (Polymarket, Kalshi, and similar $0.01–$0.99 prediction market order books) using Fractional Kelly Criterion and fee-adjusted expected value.

Maintained as an open-source reference companion to [Poly Day (`p.day`)](https://p.day/). For live 180+ order-book snapshots, cross-venue Kalshi consensus, and automated calculators, visit [`https://p.day/calculator/`](https://p.day/calculator/) and the [P.DAY OpenAPI spec](https://p.day/openapi.json).

## Why Fractional Kelly Matters in Binary Markets

In a binary prediction market paying `$1.00` on resolution, a contract priced at $c$ (in dollars, e.g. `$0.42`) with execution friction $f_{\text{bps}}$ has an effective entry cost of:

$$
c_{\text{eff}} = c \cdot \left(1 + \frac{f_{\text{bps}}}{10{,}000}\right)
$$

The net profit odds on a winning dollar are:

$$
b = \frac{1 - c_{\text{eff}}}{c_{\text{eff}}}
$$

Given your calibrated true win probability $p$ (and $q = 1 - p$), the fee-adjusted expected return and Full-Kelly bankroll fraction are:

$$
\text{EV} = \frac{p}{c_{\text{eff}}} - 1, \qquad
f^* = \max\!\left(0,\; \frac{p \cdot b - q}{b}\right)
$$

Under Full Kelly, over-estimating $p$ by even 5–8 percentage points pushes the realized expected log-growth rate

$$
g(f) = p \ln(1 + f b) + (1 - p) \ln(1 - f)
$$

into negative territory. **Half-Kelly ($0.5 f^*$)** retains 75% of theoretical compound growth while cutting variance by 75% and remaining positive across realistic probability-estimation error bands. This calculator renders a live **Estimation-Error Stress Table** (`-10pp`, `-5pp`, `Base`, `+5pp`) on every keystroke.

## Features

- **Zero external dependencies**: Pure HTML5, CSS3, and vanilla ES6 JavaScript.
- **100% offline & privacy-preserving**: No cookies, no analytics beacons, no third-party CDNs, no secrets.
- **Shareable URL state**: Pass `?bankroll=1000&price=42&prob=55&fee=0&cap=10&mult=0.5`.
- **WCAG AA accessible**: High-contrast dark theme, keyboard navigation, semantic landmarks, and `aria-live` status updates.

## Local Preview

```bash
python3 -m http.server 8080
# Open http://127.0.0.1:8080/
```

## Deploy to GitHub Pages

This repository includes `.github/workflows/pages.yml` using GitHub's official `actions/deploy-pages@v4` action.

1. Run a dry-run preflight first (default safe mode):
   ```bash
   ./publish-gh-pages.sh --repo <your-github-user>/prediction-market-kelly-calculator
   ```
2. When ready to create the public repository and push:
   ```bash
   gh auth login
   ./publish-gh-pages.sh --repo <your-github-user>/prediction-market-kelly-calculator --execute
   ```
3. In GitHub repository **Settings → Pages**, verify **Source** is set to **GitHub Actions**.

## Related Resources

- [Poly Day Live Prediction Market Analytics](https://p.day/)
- [Interactive Polymarket Kelly Calculator](https://p.day/calculator/)
- [P.DAY Quant Telemetry & Risk Methodology](https://p.day/methodology/)
- [P.DAY Read-Only OpenAPI 3.1 Specification](https://p.day/openapi.json)

## License

MIT License — see [LICENSE](./LICENSE).
