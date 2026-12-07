(function () {
  "use strict";
  const V = window.VIZ;
  if (!V) return;
  const N = V.n_steps, R = V.nf / 2, LO = -4, HI = 2, C = Math.log10(V.delta);
  const FAC = V.sigmas.slice(0, N).map(s => 2 * Math.log10(Math.max(1 - s, 1e-9) / s));
  const INK = "#222", MUTED = "#6b6b6b", RULE = "#d0d0d0", FONT = "12px 'Noto Sans', 'Helvetica Neue', Arial, sans-serif";

  const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
  function color(v) {
    v = clamp(v, LO, HI);
    const t = v < C ? 0.5 * (v - LO) / (C - LO) : 0.5 + 0.5 * (v - C) / (HI - C);
    return V.lut[Math.round(t * 255)];
  }
  const LUTRGB = V.lut.map(h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)));
  function rgb(v) {
    v = clamp(v, LO, HI);
    const t = v < C ? 0.5 * (v - LO) / (C - LO) : 0.5 + 0.5 * (v - C) / (HI - C);
    return LUTRGB[Math.round(t * 255)];
  }
  const CY = V.compute_y.y, CS = V.compute_y.step;
  function cy(w) {
    const i = clamp(w / CS, 0, CY.length - 1), a = Math.floor(i), b = Math.min(a + 1, CY.length - 1);
    return CY[a] + (CY[b] - CY[a]) * (i - a);
  }
  const Y0 = cy(0.5), Y1 = cy(R + 0.5);
  const Y = w => (cy(w) - Y0) / (Y1 - Y0);
  function wOfY(y) {
    let a = 0.5, b = R + 0.5;
    for (let i = 0; i < 30; i++) { const m = (a + b) / 2; if (Y(m) < y) a = m; else b = m; }
    return (a + b) / 2;
  }
  const lsnr = (P, k, w) => Math.log10(Math.max(P[w], 1e-30)) + FAC[k];
  function frontier(P, k) {
    let w = 0;
    while (w < R && lsnr(P, k, w + 1) >= C) w++;
    return w;
  }
  const meanCompute = ws => ws.reduce((s, w) => s + cy(w), 0) / ws.length;

  function setup(cv, aspect, minH, fixedH) {
    const dpr = window.devicePixelRatio || 1, w = cv.clientWidth;
    const h = fixedH ? Math.round(fixedH) : Math.max(minH || 0, Math.round(w * aspect));
    cv.style.height = h + "px";
    cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr);
    const ctx = cv.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.font = FONT; ctx.textBaseline = "middle";
    return { ctx, w, h, dpr };
  }

  function specImage(P) {
    const H = 512, cv = document.createElement("canvas");
    cv.width = N; cv.height = H;
    const ctx = cv.getContext("2d"), im = ctx.createImageData(N, H);
    for (let row = 0; row < H; row++) {
      const w = clamp(Math.round(wOfY(1 - (row + 0.5) / H)), 1, R);
      for (let k = 0; k < N; k++) {
        const c = rgb(lsnr(P, k, w)), o = 4 * (row * N + k);
        im.data[o] = c[0]; im.data[o + 1] = c[1]; im.data[o + 2] = c[2]; im.data[o + 3] = 255;
      }
    }
    ctx.putImageData(im, 0, 0);
    return cv;
  }

  function axes(ctx, x, y, w, h, opts) {
    ctx.strokeStyle = INK; ctx.lineWidth = 1; ctx.strokeRect(x + 0.5, y + 0.5, w, h);
    ctx.fillStyle = INK; ctx.textAlign = "center";
    for (const k of [1, 25, 50]) {
      const xx = x + (k - 0.5) / N * w;
      ctx.fillRect(xx, y + h, 1, 4); ctx.fillText(k, xx, y + h + 12);
    }
    ctx.fillStyle = MUTED; ctx.fillText("denoising step k", x + w / 2, y + h + 27);
    ctx.textAlign = "right"; ctx.fillStyle = INK;
    for (const f of opts.yt || [32, 64, 96, 128]) {
      const yy = y + h * (1 - Y(f));
      ctx.fillRect(x - 4, yy, 4, 1); ctx.fillText(f, x - 6, yy);
    }
    if (opts.ylabel) {
      ctx.save(); ctx.translate(x - 34, y + h / 2); ctx.rotate(-Math.PI / 2); ctx.textAlign = "center";
      ctx.fillStyle = MUTED; ctx.fillText(opts.ylabel, 0, 0); ctx.restore();
    }
  }

  function trace(ctx, x, y, w, h, ws, style) {
    ctx.save(); ctx.strokeStyle = style.color; ctx.lineWidth = style.lw || 2; ctx.setLineDash(style.dash || []);
    ctx.beginPath();
    ws.forEach((wk, k) => {
      const yy = y + h * (1 - Y(wk + 0.5)), x0 = x + k / N * w, x1 = x + (k + 1) / N * w;
      if (k === 0) ctx.moveTo(x0, yy); else ctx.lineTo(x0, yy);
      ctx.lineTo(x1, yy);
    });
    ctx.stroke(); ctx.restore();
  }

  function colorbar(ctx, x, y, w, h) {
    for (let i = 0; i < h; i++) { ctx.fillStyle = color(HI - (HI - LO) * i / h); ctx.fillRect(x, y + i, w, 1.5); }
    ctx.strokeStyle = INK; ctx.strokeRect(x + 0.5, y + 0.5, w, h);
    ctx.fillStyle = INK; ctx.textAlign = "left";
    for (const v of [2, 0, -2, -4]) ctx.fillText(v, x + w + 4, y + h * (HI - v) / (HI - LO));
    ctx.save(); ctx.translate(x + w + 26, y + h / 2); ctx.rotate(Math.PI / 2); ctx.textAlign = "center";
    ctx.fillStyle = MUTED; ctx.fillText("log₁₀ SNR", 0, 0); ctx.restore();
  }

  window.SPECVIZ = { V, N, R, LO, HI, C, FAC, INK, MUTED, RULE, FONT, clamp, color, rgb, cy, Y, wOfY, lsnr, frontier,
    meanCompute, setup, specImage, axes, trace, colorbar };

  (function () {
    const S = V.samples, B = V.baselines, CL = V.cloud;
    const thumbs = document.getElementById("w2-thumbs"), chips = document.getElementById("w2-chips");
    const img = document.getElementById("w2-img"), prm = document.getElementById("w2-prompt");
    const imgB = document.getElementById("w2-img-b"), capB = document.getElementById("w2-cap-b");
    const capO = document.getElementById("w2-cap-o");
    const ARM = { "Full res": "fullres", "SPEED-2": "speed2", "Bottleneck": "bottleneck", "RALU": "ralu" };
    const cvSpec = document.getElementById("w2-spec"), cvBars = document.getElementById("w2-bars");
    const cvSc = document.getElementById("w2-scatter"), read = document.getElementById("w2-read");
    const cnt = document.getElementById("w2-count");
    if (!cvSpec || !S.length) return;
    let si = Math.max(0, S.findIndex(s => s.id === "cin-50")), bi = 0;
    const specs = {};
    const sp = s => s.t_full / s.t_ours;
    const x1 = v => v.toFixed(1) + "×";
    if (cnt) cnt.textContent = `Gray: ours on ${CL.band.length.toLocaleString("en-US")} random prompts. Rings: the ${S.length} ` +
      "example images. Lines: each baseline's mean.";

    S.forEach((s, i) => {
      const b = document.createElement("button");
      b.title = `${x1(sp(s))} faster than full res`;
      b.setAttribute("aria-label", `example image ${i + 1} of ${S.length}`);
      b.innerHTML = `<img src="static/viz/samples/${s.id}.jpg" alt="" loading="lazy">`;
      b.addEventListener("click", () => { si = i; draw(); });
      thumbs.appendChild(b);
    });
    B.forEach((b, i) => {
      const c = document.createElement("button");
      c.textContent = b.name === "Full res" ? b.name : b.name + " (default)"; c.style.setProperty("--c", b.color);
      c.addEventListener("click", () => { bi = i; draw(); });
      chips.appendChild(c);
    });

    let LS, LB, LC;
    const SY = 7, SB = 36;
    function layout() {
      const two = getComputedStyle(cvSpec.closest(".w2-main")).gridTemplateColumns.split(" ").length > 1;
      LS = setup(cvSpec, two ? 0.34 : 0.6, 190);
      LS.sx = 40; LS.sy = SY; LS.sw = LS.w - LS.sx - 6; LS.sh = LS.h - LS.sy - SB;
      if (!two) { LB = setup(cvBars, 0.42, 130); LC = setup(cvSc, 0.62, 170); return; }
      const right = cvBars.parentElement, top = chips.getBoundingClientRect().top;
      const target = cvSpec.getBoundingClientRect().bottom - top;
      const fixed = right.getBoundingClientRect().height - cvBars.offsetHeight - cvSc.offsetHeight;
      const free = Math.max(160, target - fixed);
      LB = setup(cvBars, 0, 0, free * 0.38); LC = setup(cvSc, 0, 0, free * 0.62);
    }
    function hatchPattern(ctx) {
      const p = document.createElement("canvas"); p.width = p.height = 8;
      const c = p.getContext("2d");
      c.fillStyle = "rgba(138,138,138,0.55)"; c.fillRect(0, 0, 8, 8);
      c.strokeStyle = "rgba(40,40,40,0.8)"; c.lineWidth = 1;
      c.beginPath(); c.moveTo(0, 8); c.lineTo(8, 0); c.moveTo(-2, 2); c.lineTo(2, -2); c.moveTo(6, 10); c.lineTo(10, 6); c.stroke();
      return ctx.createPattern(p, "repeat");
    }

    function drawSpec(s) {
      const ctx = LS.ctx, { sx, sy, sw, sh } = LS, b = B[bi];
      ctx.clearRect(0, 0, LS.w, LS.h);
      specs[s.id] = specs[s.id] || specImage(s.P);
      ctx.imageSmoothingEnabled = false; ctx.drawImage(specs[s.id], sx, sy, sw, sh);
      if (b.n_own === N) {
        ctx.fillStyle = hatchPattern(ctx);
        for (let k = 0; k < N; k++) {
          if (b.w[k] <= s.ours[k]) continue;
          const yt = sy + sh * (1 - Y(b.w[k] + 0.5)), yb = sy + sh * (1 - Y(s.ours[k] + 0.5));
          ctx.fillRect(sx + k / N * sw, yt, sw / N + 0.5, yb - yt);
        }
      }
      trace(ctx, sx, sy, sw, sh, b.w, { color: b.color, lw: 2.2, dash: [5, 3] });
      trace(ctx, sx, sy, sw, sh, s.ours, { color: "#000", lw: 2.4 });
      axes(ctx, sx, sy, sw, sh, { yt: [32, 64, 128] });
      if (b.n_own !== N) {
        ctx.fillStyle = "rgba(255,255,255,0.85)"; ctx.fillRect(sx + 6, sy + 6, 178, 20);
        ctx.fillStyle = INK; ctx.textAlign = "left";
        ctx.fillText(`${b.name}: ${b.n_own} steps, drawn over 50`, sx + 11, sy + 16);
      }
    }

    function drawBars(s) {
      const ctx = LB.ctx, rows = [...B.map((b, i) => ({ name: b.name, c: b.color, v: b.compute, on: i === bi })),
        { name: "Ours", c: "#000", v: meanCompute(s.ours), on: true }];
      ctx.clearRect(0, 0, LB.w, LB.h);
      const lx = 78, rw = LB.w - lx - 112, rh = LB.h / rows.length;
      const ours = rows[rows.length - 1].v;
      rows.forEach((r, i) => {
        const y = i * rh + rh * 0.2, h = rh * 0.6;
        ctx.globalAlpha = r.on ? 1 : 0.35;
        ctx.fillStyle = r.c; ctx.fillRect(lx, y, rw * r.v, h);
        ctx.fillStyle = INK; ctx.textAlign = "right"; ctx.fillText(r.name, lx - 6, y + h / 2);
        ctx.textAlign = "left";
        const extra = r.name === "Ours" ? "" : ` · ${x1(r.v / ours)} ours`;
        ctx.fillText(`${Math.round(r.v * 100)}%${extra}`, lx + rw * r.v + 5, y + h / 2);
        ctx.globalAlpha = 1;
      });
    }

    const pct = (a, q) => { const b = [...a].sort((u, v) => u - v); return b[Math.min(b.length - 1, Math.floor(q * b.length))]; };
    function drawScatter(s) {
      const ctx = LC.ctx, l = 44, r = 108, t = 8, bt = 34, w = LC.w - l - r, h = LC.h - t - bt;
      ctx.clearRect(0, 0, LC.w, LC.h);
      const allX = CL.band.concat(S.map(q => q.band)), allY = CL.speedup.concat(S.map(sp));
      const x0 = pct(allX, 0.005) - 0.05, xm = pct(allX, 0.995) + 0.05;
      const bv = Object.values(CL.base);
      const y0 = Math.floor(Math.min(pct(allY, 0.005), ...bv) - 0.4), y1 = Math.ceil(Math.max(pct(allY, 0.995), ...S.map(sp)) + 0.35);
      const X = v => l + (clamp(v, x0, xm) - x0) / (xm - x0) * w, Yv = v => t + h * (1 - (clamp(v, y0, y1) - y0) / (y1 - y0));
      ctx.strokeStyle = RULE; ctx.lineWidth = 1; ctx.fillStyle = INK; ctx.textAlign = "right";
      for (let v = y0; v <= y1; v += 1) {
        ctx.beginPath(); ctx.moveTo(l, Yv(v)); ctx.lineTo(l + w, Yv(v)); ctx.stroke(); ctx.fillText(v + "×", l - 5, Yv(v));
      }
      ctx.fillStyle = "rgba(120,120,120,0.28)";
      CL.band.forEach((b, i) => { ctx.beginPath(); ctx.arc(X(b), Yv(CL.speedup[i]), 1.8, 0, 2 * Math.PI); ctx.fill(); });
      ctx.textAlign = "left";
      const labs = [];
      B.forEach(b => {
        const v = CL.base[b.name];
        if (v === undefined) return;
        ctx.strokeStyle = b.color; ctx.lineWidth = 1.6; ctx.setLineDash([5, 3]);
        ctx.beginPath(); ctx.moveTo(l, Yv(v)); ctx.lineTo(l + w, Yv(v)); ctx.stroke(); ctx.setLineDash([]);
        labs.push({ y: Yv(v), t: `${b.name} ${x1(v)}`, c: b.color });
      });
      labs.sort((a, b) => a.y - b.y);
      for (let i = 1; i < labs.length; i++) labs[i].y = Math.max(labs[i].y, labs[i - 1].y + 12);
      labs.forEach(q => { ctx.fillStyle = q.c; ctx.fillText(q.t, l + w + 5, q.y); });
      ctx.strokeStyle = INK; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(l, t); ctx.lineTo(l, t + h); ctx.lineTo(l + w, t + h); ctx.stroke();
      ctx.fillStyle = MUTED; ctx.textAlign = "center";
      ctx.fillText("more detail (band power) →", l + w / 2, t + h + 14);
      S.forEach((q, i) => {
        if (i === si) return;
        ctx.fillStyle = "#fff"; ctx.strokeStyle = "#111"; ctx.lineWidth = 1.5;
        ctx.beginPath(); ctx.arc(X(q.band), Yv(sp(q)), 4.5, 0, 2 * Math.PI); ctx.fill(); ctx.stroke();
      });
      ctx.fillStyle = "#000"; ctx.beginPath(); ctx.arc(X(s.band), Yv(sp(s)), 6.5, 0, 2 * Math.PI); ctx.fill();
      LC.pts = S.map(q => [X(q.band), Yv(sp(q))]);
    }

    function draw() {
      const s = S[si];
      [...thumbs.children].forEach((b, i) => b.classList.toggle("on", i === si));
      [...chips.children].forEach((c, i) => c.classList.toggle("on", i === bi));
      const b0 = B[bi];
      img.src = `static/viz/compare/${s.id}_ours.jpg`;
      imgB.src = `static/viz/compare/${s.id}_${ARM[b0.name]}.jpg`;
      imgB.alt = `the same prompt and seed, generated with ${b0.name}`;
      imgB.parentElement.style.setProperty("--c", b0.color);
      const bs = CL.base[b0.name];
      capB.innerHTML = b0.name === "Full res" ? "<b>Full res</b> (reference)" :
        `<b>${b0.name}</b> (default) · ${x1(bs)} faster`;
      capO.innerHTML = `<b>Spectral Tracing (ours)</b> · ${x1(sp(s))} faster`;
      prm.textContent = `“${s.prompt}”`;
      drawSpec(s); drawBars(s); drawScatter(s);
      const ours = meanCompute(s.ours), b = B[bi], ratio = b.compute / ours;
      const grow = s.ours.findIndex(w => w > 32);
      let txt = `<b>Ours on this image:</b> ${s.t_full.toFixed(1)} s → ${s.t_ours.toFixed(1)} s measured ` +
        `(<b>${x1(sp(s))} faster</b> than full res). It first grows the latent at step ${grow + 1}. `;
      if (b.n_own === N) txt += `${b.name}${b.name === "Full res" ? "" : " at its default setting"} runs the same 50 steps and spends <b>${x1(ratio)}</b> the estimated compute of ours here.`;
      else txt += `${b.name} at its default setting runs ${b.n_own} steps on the same schedule for every image. ` +
        `Here its estimated compute is <b>${x1(ratio)}</b> ours` +
        (ratio < 1 ? ": this image has more detail than average, so ours spends more on it." : ".");
      read.innerHTML = txt;
    }

    cvSc.addEventListener("click", e => {
      const r = cvSc.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
      let best = -1, bd = 1e9;
      (LC.pts || []).forEach((p, i) => { const d = Math.hypot(p[0] - x, p[1] - y); if (d < bd) { bd = d; best = i; } });
      if (best >= 0 && bd < 24) { si = best; draw(); thumbs.children[si].scrollIntoView({ block: "nearest", inline: "nearest" }); }
    });

    layout(); draw();
    new ResizeObserver(() => { layout(); draw(); }).observe(cvSpec.parentElement);
    img.addEventListener("load", () => { layout(); draw(); }, { once: true });
    if (document.fonts) document.fonts.ready.then(() => { layout(); draw(); });
  })();
})();
