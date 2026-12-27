"use strict";

(function () {
  const PRESETS = {
    macro: { bankroll: 1000, sharePrice: 42, trueProb: 55, feeBps: 0, maxCap: 10, kellyMult: 0.5 },
    longshot: { bankroll: 2500, sharePrice: 18, trueProb: 26, feeBps: 0, maxCap: 8, kellyMult: 0.25 },
    favorite: { bankroll: 5000, sharePrice: 78, trueProb: 85, feeBps: 25, maxCap: 15, kellyMult: 0.5 },
    negative: { bankroll: 1000, sharePrice: 60, trueProb: 55, feeBps: 50, maxCap: 10, kellyMult: 0.5 },
  };

  function computeMetrics(inputs) {
    const bankroll = Number(inputs.bankroll);
    const priceCents = Number(inputs.sharePrice);
    const trueProbPct = Number(inputs.trueProb);
    const feeBps = Number(inputs.feeBps);
    const maxCapPct = Number(inputs.maxCap);
    const kellyMult = Number(inputs.kellyMult);

    if (!Number.isFinite(bankroll) || bankroll <= 0) {
      return { error: "Bankroll must be a positive number." };
    }
    if (!Number.isFinite(priceCents) || priceCents < 1 || priceCents > 99) {
      return { error: "Share price must be between 1c and 99c." };
    }
    if (!Number.isFinite(trueProbPct) || trueProbPct < 1 || trueProbPct > 99) {
      return { error: "Estimated true probability must be between 1% and 99%." };
    }
    if (!Number.isFinite(feeBps) || feeBps < 0 || feeBps > 1500) {
      return { error: "Fee / slippage must be between 0 and 1500 bps." };
    }
    if (!Number.isFinite(maxCapPct) || maxCapPct <= 0 || maxCapPct > 100) {
      return { error: "Hard bankroll cap must be between 0.5% and 100%." };
    }

    const rawCost = priceCents / 100;
    const effCost = Math.min(0.9999, rawCost * (1 + feeBps / 10000));
    const p = trueProbPct / 100;
    const q = 1 - p;

    const payoutMultiplier = 1 / effCost;
    const netOdds = (1 - effCost) / effCost;
    const breakEvenProb = effCost;
    const edge = p - breakEvenProb;
    const evRatio = p * payoutMultiplier - 1;

    const fullKelly = edge > 0 ? Math.max(0, (p * netOdds - q) / netOdds) : 0;
    const halfKelly = fullKelly * 0.5;
    const quarterKelly = fullKelly * 0.25;

    const rawFraction = fullKelly * kellyMult;
    const capFraction = maxCapPct / 100;
    const appliedFraction = Math.min(rawFraction, capFraction);
    const capped = rawFraction > capFraction;

    const stakeUsd = bankroll * appliedFraction;
    const shares = stakeUsd > 0 ? stakeUsd / effCost : 0;
    const winProfitUsd = shares - stakeUsd;
    const maxLossUsd = stakeUsd;
    const expectedProfitUsd = stakeUsd * evRatio;
    const logGrowth = calcLogGrowth(p, netOdds, appliedFraction);

    const stressShifts = [-0.10, -0.05, 0, 0.05];
    const stressRows = stressShifts.map(function (delta) {
      const pActual = Math.min(0.99, Math.max(0.01, p + delta));
      const actualEdge = pActual - breakEvenProb;
      return {
        deltaPct: Math.round(delta * 100),
        pActual: pActual,
        actualEdge: actualEdge,
        gQuarter: calcLogGrowth(pActual, netOdds, Math.min(quarterKelly, capFraction)),
        gHalf: calcLogGrowth(pActual, netOdds, Math.min(halfKelly, capFraction)),
        gFull: calcLogGrowth(pActual, netOdds, Math.min(fullKelly, capFraction)),
      };
    });

    return {
      error: null,
      bankroll: bankroll,
      effCost: effCost,
      p: p,
      payoutMultiplier: payoutMultiplier,
      netOdds: netOdds,
      breakEvenProb: breakEvenProb,
      edge: edge,
      evRatio: evRatio,
      fullKelly: fullKelly,
      halfKelly: halfKelly,
      quarterKelly: quarterKelly,
      appliedFraction: appliedFraction,
      capped: capped,
      stakeUsd: stakeUsd,
      shares: shares,
      winProfitUsd: winProfitUsd,
      maxLossUsd: maxLossUsd,
      expectedProfitUsd: expectedProfitUsd,
      logGrowth: logGrowth,
      stressRows: stressRows,
    };
  }

  function calcLogGrowth(p, netOdds, fraction) {
    if (fraction <= 0) {
      return 0;
    }
    if (fraction >= 1) {
      return -Infinity;
    }
    return p * Math.log(1 + fraction * netOdds) + (1 - p) * Math.log(1 - fraction);
  }

  function fmtUsd(val) {
    return "$" + val.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function fmtSignedPct(ratio, decimals) {
    const d = typeof decimals === "number" ? decimals : 2;
    const pct = ratio * 100;
    const sign = pct > 0 ? "+" : "";
    return sign + pct.toFixed(d) + "%";
  }

  function getFormInputs() {
    const multEl = document.querySelector('input[name="kellyMult"]:checked');
    return {
      bankroll: document.getElementById("bankroll").value,
      sharePrice: document.getElementById("share-price").value,
      trueProb: document.getElementById("true-prob").value,
      feeBps: document.getElementById("fee-bps").value,
      maxCap: document.getElementById("max-cap").value,
      kellyMult: multEl ? multEl.value : "0.5",
    };
  }

  function setFormInputs(vals) {
    document.getElementById("bankroll").value = String(vals.bankroll);
    document.getElementById("share-price").value = String(vals.sharePrice);
    document.getElementById("true-prob").value = String(vals.trueProb);
    document.getElementById("fee-bps").value = String(vals.feeBps);
    document.getElementById("max-cap").value = String(vals.maxCap);
    const radios = document.querySelectorAll('input[name="kellyMult"]');
    radios.forEach(function (r) {
      r.checked = Number(r.value) === Number(vals.kellyMult);
    });
  }

  function hydrateFromQuery() {
    const params = new URLSearchParams(window.location.search);
    if (!params.toString()) {
      return;
    }
    const next = Object.assign({}, PRESETS.macro);
    if (params.has("bankroll")) next.bankroll = Number(params.get("bankroll")) || next.bankroll;
    if (params.has("price")) next.sharePrice = Number(params.get("price")) || next.sharePrice;
    if (params.has("prob")) next.trueProb = Number(params.get("prob")) || next.trueProb;
    if (params.has("fee")) next.feeBps = Number(params.get("fee")) || 0;
    if (params.has("cap")) next.maxCap = Number(params.get("cap")) || next.maxCap;
    if (params.has("mult")) next.kellyMult = Number(params.get("mult")) || next.kellyMult;
    setFormInputs(next);
  }

  function createTextCell(text, className) {
    const td = document.createElement("td");
    td.textContent = text;
    if (className) {
      td.className = className;
    }
    return td;
  }

  function growthClass(g) {
    if (g > 0.0005) return "mono val-pos";
    if (g < -0.0005) return "mono val-neg";
    return "mono val-warn";
  }

  let lastSummary = "";

  function render() {
    const res = computeMetrics(getFormInputs());
    const alertEl = document.getElementById("validation-alert");
    const pillEl = document.getElementById("signal-pill");

    if (res.error) {
      alertEl.hidden = false;
      alertEl.textContent = res.error;
      pillEl.className = "signal-pill signal-negative";
      pillEl.textContent = "Invalid Input";
      return;
    }
    alertEl.hidden = true;

    if (res.edge > 0.0001) {
      pillEl.className = "signal-pill signal-positive";
      pillEl.textContent = res.capped ? "+EV Edge (Capped)" : "+EV Edge";
    } else if (res.edge < -0.0001) {
      pillEl.className = "signal-pill signal-negative";
      pillEl.textContent = "Negative EV — Skip";
    } else {
      pillEl.className = "signal-pill signal-neutral";
      pillEl.textContent = "Break-Even — No Edge";
    }

    document.getElementById("out-stake").textContent = fmtUsd(res.stakeUsd);
    document.getElementById("out-stake-pct").textContent =
      (res.appliedFraction * 100).toFixed(2) + "% of bankroll" + (res.capped ? " (cap hit)" : "");
    document.getElementById("out-breakeven").textContent = (res.breakEvenProb * 100).toFixed(2) + "%";
    document.getElementById("out-edge").textContent = "Edge: " + fmtSignedPct(res.edge, 2);
    document.getElementById("out-multiplier").textContent = res.payoutMultiplier.toFixed(2) + "x";
    document.getElementById("out-net-odds").textContent = "Net odds b = " + res.netOdds.toFixed(2);
    document.getElementById("out-ev-pct").textContent = fmtSignedPct(res.evRatio, 2);
    const evSign = res.expectedProfitUsd >= 0 ? "+" : "-";
    document.getElementById("out-ev-usd").textContent =
      evSign + fmtUsd(Math.abs(res.expectedProfitUsd)) + " expected";

    document.getElementById("out-eff-cost").textContent = "$" + res.effCost.toFixed(4);
    document.getElementById("out-shares").textContent = res.shares.toFixed(2);
    document.getElementById("out-win-profit").textContent = "+" + fmtUsd(res.winProfitUsd);
    document.getElementById("out-max-loss").textContent = "-" + fmtUsd(res.maxLossUsd);
    document.getElementById("out-kelly-trio").textContent =
      (res.fullKelly * 100).toFixed(2) +
      "% / " +
      (res.halfKelly * 100).toFixed(2) +
      "% / " +
      (res.quarterKelly * 100).toFixed(2) +
      "%";
    document.getElementById("out-log-growth").textContent = fmtSignedPct(res.logGrowth, 3) + " / trade";

    const tbody = document.getElementById("stress-tbody");
    tbody.replaceChildren();
    res.stressRows.forEach(function (row) {
      const tr = document.createElement("tr");
      const label =
        row.deltaPct === 0
          ? "Base (" + (row.pActual * 100).toFixed(1) + "%)"
          : (row.deltaPct > 0 ? "+" : "") +
            row.deltaPct +
            "pp (" +
            (row.pActual * 100).toFixed(1) +
            "%)";
      tr.appendChild(createTextCell(label, "mono"));
      tr.appendChild(createTextCell(fmtSignedPct(row.actualEdge, 2), growthClass(row.actualEdge)));
      tr.appendChild(createTextCell(fmtSignedPct(row.gQuarter, 3), growthClass(row.gQuarter)));
      tr.appendChild(createTextCell(fmtSignedPct(row.gHalf, 3), growthClass(row.gHalf)));
      tr.appendChild(createTextCell(fmtSignedPct(row.gFull, 3), growthClass(row.gFull)));
      tbody.appendChild(tr);
    });

    lastSummary = [
      "Prediction Market Kelly Summary",
      "Bankroll: " + fmtUsd(res.bankroll),
      "Effective Cost: $" + res.effCost.toFixed(4) + " (Break-Even " + (res.breakEvenProb * 100).toFixed(2) + "%)",
      "Est. Prob: " + (res.p * 100).toFixed(2) + "% | Edge: " + fmtSignedPct(res.edge, 2) + " | EV: " + fmtSignedPct(res.evRatio, 2),
      "Full / Half / Quarter Kelly: " +
        (res.fullKelly * 100).toFixed(2) + "% / " +
        (res.halfKelly * 100).toFixed(2) + "% / " +
        (res.quarterKelly * 100).toFixed(2) + "%",
      "Recommended Stake: " + fmtUsd(res.stakeUsd) + " (" + (res.appliedFraction * 100).toFixed(2) + "%)",
    ].join("\n");
  }

  function init() {
    hydrateFromQuery();
    render();

    const form = document.getElementById("kelly-form");
    form.addEventListener("input", render);
    form.addEventListener("change", render);

    document.querySelectorAll(".preset-btn").forEach(function (btn) {
      btn.addEventListener("click", function () {
        const preset = PRESETS[btn.getAttribute("data-preset")];
        if (preset) {
          setFormInputs(preset);
          render();
        }
      });
    });

    document.getElementById("reset-btn").addEventListener("click", function () {
      setFormInputs(PRESETS.macro);
      render();
    });

    document.getElementById("copy-summary-btn").addEventListener("click", function () {
      const statusEl = document.getElementById("copy-status");
      if (!navigator.clipboard || !lastSummary) {
        statusEl.textContent = "Clipboard unavailable in this browser context.";
        return;
      }
      navigator.clipboard.writeText(lastSummary).then(
        function () {
          statusEl.textContent = "Copied summary.";
          setTimeout(function () {
            statusEl.textContent = "";
          }, 2500);
        },
        function () {
          statusEl.textContent = "Copy blocked by browser permissions.";
        }
      );
    });
  }

  if (typeof document !== "undefined") {
    document.addEventListener("DOMContentLoaded", init);
  }
})();
