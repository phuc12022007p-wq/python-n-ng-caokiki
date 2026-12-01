(function () {
  "use strict";
  const $ = id => document.getElementById(id);
  const fmt = n => Number(n).toLocaleString("vi-VN", { maximumFractionDigits: 2 });

  function drawOne(id, labels, datasets, kind) {
    const canvas = $(id);
    if (!canvas) return;
    const box = canvas.closest(".canvas-box");
    if (!box || !labels.length) return;

    const W = 900, H = 340, L = 68, R = 24, T = 28, B = 48;
    const PW = W - L - R, PH = H - T - B;
    const all = datasets.flatMap(ds => ds.values.map(Number)).filter(Number.isFinite);
    if (!all.length) return;
    let min = Math.min(0, ...all), max = Math.max(0, ...all);
    if (max === min) max = min + 1;
    const x = i => L + (labels.length === 1 ? PW / 2 : i * PW / (labels.length - 1));
    const y = v => T + (max - v) / (max - min) * PH;
    let body = "";

    for (let k = 0; k <= 5; k++) {
      const v = min + (max - min) * k / 5, yy = y(v);
      body += `<line x1="${L}" y1="${yy}" x2="${W-R}" y2="${yy}" stroke="rgba(145,180,210,.18)"/>`;
      body += `<text x="${L-10}" y="${yy+4}" text-anchor="end" fill="#9db5cc" font-size="12">${fmt(v)}%</text>`;
    }

    if (kind === "bar") {
      const slot = PW / labels.length;
      const groupWidth = Math.min(52, slot * .72);
      const bw = groupWidth / datasets.length;
      datasets.forEach((ds, di) => ds.values.forEach((v, i) => {
        const xx = L + i * slot + (slot - groupWidth) / 2 + di * bw;
        const yy = y(Number(v));
        const zero = y(0);
        body += `<rect class="economy-mark" data-tip="${labels[i]}|${ds.label}|${fmt(v)}%" x="${xx}" y="${Math.min(yy,zero)}" width="${Math.max(2,bw-3)}" height="${Math.max(1,Math.abs(zero-yy))}" rx="2" fill="${ds.color}" opacity=".86"><title>${labels[i]} · ${ds.label}: ${fmt(v)}%</title></rect>`;
      }));
    } else {
      datasets.forEach(ds => {
        const pts = ds.values.map((v,i) => `${x(i)},${y(Number(v))}`).join(" ");
        body += `<polyline points="${pts}" fill="none" stroke="${ds.color}" stroke-width="3" stroke-linejoin="round" stroke-linecap="round"/>`;
        ds.values.forEach((v,i) => {
          body += `<circle class="economy-mark" data-tip="${labels[i]}|${ds.label}|${fmt(v)}%" cx="${x(i)}" cy="${y(Number(v))}" r="6" fill="${ds.color}" stroke="#061321" stroke-width="1.5"><title>${labels[i]} · ${ds.label}: ${fmt(v)}%</title></circle>`;
        });
      });
    }

    const step = Math.max(1, Math.ceil(labels.length / 10));
    labels.forEach((lab,i) => {
      if (i % step === 0 || i === labels.length - 1) {
        body += `<text x="${x(i)}" y="${H-14}" text-anchor="middle" fill="#9db5cc" font-size="11">${lab}</text>`;
      }
    });
    const legend = datasets.map(ds =>
      `<span style="display:inline-flex;align-items:center;gap:7px;margin:0 18px 7px 0;color:#c9deed;font-size:12px"><i style="width:10px;height:10px;border-radius:50%;background:${ds.color};display:inline-block"></i>${ds.label}</span>`
    ).join("");
    box.style.position = "relative";
    box.innerHTML = `<div class="economy-svg-legend">${legend}</div><svg class="economy-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="Biểu đồ ${id}">${body}</svg><div class="economy-tooltip" aria-live="polite"></div>`;
    const svg = box.querySelector("svg");
    const tip = box.querySelector(".economy-tooltip");
    const showTip = mark => {
      if (!mark || !mark.dataset.tip) return;
      const parts = mark.dataset.tip.split("|");
      tip.innerHTML = `<strong>${parts[0]}</strong><span>${parts[1]}</span><b>${parts[2]}</b>`;
      tip.style.display = "block";
      const mr = mark.getBoundingClientRect(), br = box.getBoundingClientRect();
      let left = mr.left + mr.width / 2 - br.left + box.scrollLeft;
      let top = mr.top - br.top + box.scrollTop - 58;
      left = Math.max(78, Math.min(br.width - 78, left));
      top = Math.max(8, top);
      tip.style.left = left + "px";
      tip.style.top = top + "px";
    };
    svg.addEventListener("pointerover", e => showTip(e.target.closest(".economy-mark")));
    svg.addEventListener("pointermove", e => {
      const mark = e.target.closest(".economy-mark");
      if (mark) showTip(mark);
      else tip.style.display = "none";
    });
    svg.addEventListener("pointerdown", e => {
      const mark = e.target.closest(".economy-mark");
      if (mark) { showTip(mark); e.preventDefault(); }
    });
    svg.addEventListener("pointerleave", () => { tip.style.display = "none"; });
  }

  let economyCharts = [];
  function renderWithChartJS(gdp, inflation, common, grouped) {
    if (!window.Chart) return false;
    if (window.ChartZoom) {
      try { window.Chart.register(window.ChartZoom); } catch (_) {}
    }
    economyCharts.forEach(chart => { try { chart.destroy(); } catch (_) {} });
    economyCharts = [];

    const grid = "rgba(115,166,205,.13)", ticks = "#9db5cc";
    const commonOptions = {
      responsive: true,
      maintainAspectRatio: false,
      animation: { duration: 220, easing: "easeOutQuart" },
      interaction: { mode: "nearest", intersect: true },
      events: ["mousemove", "mouseout", "click", "touchstart", "touchmove"],
      plugins: {
        legend: { labels: { color: "#c6deef", usePointStyle: true, boxWidth: 8 } },
        tooltip: {
          enabled: true, mode: "nearest", intersect: true,
          backgroundColor: "rgba(2,12,25,.97)", borderColor: "rgba(53,216,255,.65)",
          borderWidth: 1, titleColor: "#e8f8ff", bodyColor: "#c6e5f7",
          padding: 12, displayColors: true,
          callbacks: {
            label: ctx => `${ctx.dataset.label}: ${fmt(ctx.parsed.y)}%`
          }
        },
        zoom: {
          pan: { enabled: true, mode: "x" },
          zoom: {
            wheel: { enabled: true }, pinch: { enabled: true },
            drag: { enabled: true, backgroundColor: "rgba(53,216,255,.10)", borderColor: "#35d8ff", borderWidth: 1 },
            mode: "x"
          }
        }
      },
      scales: {
        x: { ticks: { color: ticks, maxTicksLimit: 12 }, grid: { color: grid } },
        y: { ticks: { color: ticks, callback: value => `${fmt(value)}%` }, grid: { color: grid } }
      }
    };
    const line = (id, labels, datasets) => {
      const canvas = $(id);
      if (!canvas) return;
      const chart = new Chart(canvas, { type: "line", data: { labels, datasets }, options: commonOptions });
      economyCharts.push(chart);
    };
    line("eco-gdp-chart", gdp.map(r=>r.year), [{
      label: "Tăng trưởng GDP (%)", data: gdp.map(r=>r.gdp),
      borderColor: "#35d8ff", backgroundColor: "rgba(53,216,255,.10)",
      borderWidth: 2.4, pointRadius: 2.8, pointHoverRadius: 7,
      pointHitRadius: 14, tension: .2, fill: true
    }]);
    const infCanvas = $("eco-inf-chart");
    if (infCanvas) {
      economyCharts.push(new Chart(infCanvas, {
        type: "bar",
        data: { labels: inflation.map(r=>r.year), datasets: [{
          label: "Lạm phát (%)", data: inflation.map(r=>r.inflation),
          backgroundColor: "rgba(255,180,84,.78)", borderColor: "#ffb454",
          borderWidth: 1, borderRadius: 4, hoverBackgroundColor: "#ffd08b"
        }]},
        options: commonOptions
      }));
    }
    line("eco-combo-chart", common.map(r=>r.year), [
      { label: "Tăng trưởng GDP (%)", data: common.map(r=>r.gdp), borderColor: "#35d8ff",
        backgroundColor: "rgba(53,216,255,.06)", borderWidth: 2.4, pointRadius: 3,
        pointHoverRadius: 7, pointHitRadius: 14, tension: .18 },
      { label: "Lạm phát (%)", data: common.map(r=>r.inflation), borderColor: "#ffb454",
        backgroundColor: "rgba(255,180,84,.04)", borderWidth: 2.4, pointRadius: 3,
        pointHoverRadius: 7, pointHitRadius: 14, tension: .18 }
    ]);
    const stageCanvas = $("eco-stage-chart");
    if (stageCanvas) {
      economyCharts.push(new Chart(stageCanvas, {
        type: "bar",
        data: { labels: grouped.map(r=>r.label), datasets: [
          { label: "GDP trung bình (%)", data: grouped.map(r=>r.gdp), backgroundColor: "rgba(53,216,255,.82)", borderRadius: 3 },
          { label: "Lạm phát trung bình (%)", data: grouped.map(r=>r.inflation), backgroundColor: "rgba(255,180,84,.82)", borderRadius: 3 }
        ]},
        options: commonOptions
      }));
    }
    return true;
  }

  function renderEconomy() {
    if (typeof GDP_ROWS === "undefined" || typeof INFLATION_ROWS === "undefined") return;
    const fromInput = $("eco-from"), toInput = $("eco-to");
    if (!fromInput || !toInput) return;
    let from = Math.max(1985, Math.min(2024, Number(fromInput.value) || 1985));
    let to = Math.max(1985, Math.min(2024, Number(toInput.value) || 2024));
    if (from > to) [from, to] = [to, from];
    fromInput.value = from; toInput.value = to;

    const gdp = GDP_ROWS.filter(r => r.year >= from && r.year <= to);
    const inflation = INFLATION_ROWS.filter(r => r.year >= from && r.year <= to);
    const infByYear = new Map(inflation.map(r => [r.year, r.inflation]));
    const common = gdp.filter(r => infByYear.has(r.year)).map(r => ({
      year: r.year, gdp: r.gdp, inflation: infByYear.get(r.year)
    }));
    const mean = arr => arr.length ? arr.reduce((a,b) => a + b, 0) / arr.length : NaN;

    $("eco-count").textContent = `${gdp.length} / ${inflation.length}`;
    $("eco-gdp-mean").textContent = Number.isFinite(mean(gdp.map(r=>r.gdp))) ? `${fmt(mean(gdp.map(r=>r.gdp)))}%` : "—";
    $("eco-inf-mean").textContent = Number.isFinite(mean(inflation.map(r=>r.inflation))) ? `${fmt(mean(inflation.map(r=>r.inflation)))}%` : "—";

    drawOne("eco-gdp-chart", gdp.map(r=>r.year), [
      {label:"Tăng trưởng GDP (%)", values:gdp.map(r=>r.gdp), color:"#35d8ff"}
    ], "line");
    drawOne("eco-inf-chart", inflation.map(r=>r.year), [
      {label:"Lạm phát (%)", values:inflation.map(r=>r.inflation), color:"#ffb454"}
    ], "bar");
    drawOne("eco-combo-chart", common.map(r=>r.year), [
      {label:"Tăng trưởng GDP (%)", values:common.map(r=>r.gdp), color:"#35d8ff"},
      {label:"Lạm phát (%)", values:common.map(r=>r.inflation), color:"#ffb454"}
    ], "line");

    const ranges = [["1996–2007",1996,2007],["2008–2012",2008,2012],["2013–2019",2013,2019],["2020–2024",2020,2024]];
    const grouped = ranges.map(([label,a,b]) => {
      const rows = common.filter(r=>r.year>=a && r.year<=b);
      return {label, gdp:mean(rows.map(r=>r.gdp)), inflation:mean(rows.map(r=>r.inflation))};
    });
    if (renderWithChartJS(gdp, inflation, common, grouped)) return;
    drawOne("eco-stage-chart", grouped.map(r=>r.label), [
      {label:"GDP trung bình (%)", values:grouped.map(r=>r.gdp), color:"#35d8ff"},
      {label:"Lạm phát trung bình (%)", values:grouped.map(r=>r.inflation), color:"#ffb454"}
    ], "bar");
  }

  function activateIfVisible() {
    const panel = $("panel-economy");
    if (panel && panel.classList.contains("active")) {
      requestAnimationFrame(() => requestAnimationFrame(renderEconomy));
    }
  }

  document.addEventListener("DOMContentLoaded", () => {
    $("eco-apply")?.addEventListener("click", renderEconomy);
    $("eco-reset")?.addEventListener("click", () => {
      $("eco-from").value = 1985; $("eco-to").value = 2024; renderEconomy();
    });
    $("eco-zoom-reset")?.addEventListener("click", renderEconomy);

    document.querySelectorAll('.project-tab[data-tab="economy"]').forEach(btn => {
      btn.addEventListener("click", () => setTimeout(activateIfVisible, 80));
    });
    window.addEventListener("project-tab-opened", e => {
      if (e.detail === "economy") setTimeout(activateIfVisible, 80);
    });
    const panel = $("panel-economy");
    if (panel && window.MutationObserver) {
      new MutationObserver(activateIfVisible).observe(panel, {attributes:true, attributeFilter:["class"]});
    }
    activateIfVisible();
  });
})();
