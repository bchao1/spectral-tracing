(function () {
  "use strict";
  const D = window.METHOD_CLIMBER;
  if (!D || !window.SPECVIZ || !window.VIZ_W1) return;
  const { N, R, INK, MUTED, clamp, rgb, lsnr, setup } = window.SPECVIZ;
  const P = window.VIZ_W1.P, S = D.steps, NF = D.nf;
  const root = document.getElementById("mt");
  if (!root) return;
  const cv = document.getElementById("mt-canvas"), img = document.getElementById("mt-xt"), frame = root.querySelector(".mt-frame");
  const cap = document.getElementById("mt-cap"), read = document.getElementById("mt-read");
  const btn = root.querySelector(".anim-play"), seek = root.querySelector(".anim-seek"), tlab = root.querySelector(".anim-time");
  const AMBER = "#d98e04", TEAL = "#1b8fa6", BLUE = "#2166ac", ORANGE = "#e8590c", GRAY = "#e6e6e6";
  const FONT = s => `${s}px 'Noto Sans', 'Helvetica Neue', Arial, sans-serif`;
  const uXT = i => `static/viz/method_climber/xt_${String(S[i].i).padStart(2, "0")}.jpg`, uFINAL = "static/viz/method_climber/final.jpg";
  let warmed = false;
  function warm() {
    if (warmed) return; warmed = true;
    S.forEach((s, i) => { new Image().src = uXT(i); }); new Image().src = uFINAL;
  }

  const kind = s => (s.n >= NF ? "full" : !("line" in s) ? "early" : s.fire ? "grow" : "keep");
  const firstGrow = S.findIndex(s => s.fire);
  const DUR = S.map((s, k) => ({ early: 80, keep: 220, full: 120, grow: k === firstGrow ? 2800 : 1000 })[kind(s)]);
  const T0 = []; let acc = 0; DUR.forEach(d => { T0.push(acc); acc += d; });
  const T_END = acc, T = acc + 2500;
  function stateAt(t) {
    if (t >= T_END) return { k: N - 1, g: 1, hold: true };
    let k = 0; while (k < N - 1 && t >= T0[k + 1]) k++;
    return { k, g: clamp((t - T0[k]) / DUR[k], 0, 1), hold: false };
  }

  const spec = document.createElement("canvas"); spec.width = N; spec.height = R;
  (function () {
    const c = spec.getContext("2d"), im = c.createImageData(N, R);
    for (let r = 0; r < R; r++) for (let k = 0; k < N; k++) {
      const col = rgb(lsnr(P, k, R - r)), o = 4 * (r * N + k);
      im.data[o] = col[0]; im.data[o + 1] = col[1]; im.data[o + 2] = col[2]; im.data[o + 3] = 255;
    }
    c.putImageData(im, 0, 0);
  })();

  let L = null, t = 0, playing = true, visible = false, last = null;
  const TOP = 26, BOT = 36, YL = -4, YH = 7.5;
  function layout() {
    const W = cv.clientWidth, wide = getComputedStyle(root.querySelector(".mt-row")).gridTemplateColumns.split(" ").length > 1;
    const H = wide && frame.clientWidth > 50 ? frame.clientWidth : Math.round(W * 0.55);
    L = setup(cv, 0, 0, TOP + H + BOT);
    const small = W < 520, zx = small ? 20 : 24, zw = Math.round((W - zx) * (small ? 0.4 : 0.36)), gap = small ? 30 : 40;
    Object.assign(L, { small, zx, zw, sy: TOP, sh: H, sx: zx + zw + gap, sw: W - zx - zw - gap - 8 });
  }
  const yW = w => L.sy + L.sh * (1 - w / R);
  const xK = k => L.sx + k / N * L.sw;
  const xF = w => L.zx + w / R * L.zw;
  const yP = v => L.sy + L.sh * (1 - (clamp(v, YL, YH) - YL) / (YH - YL)); // ln power -> y on the test panel
  const ease = u => u < 0.5 ? 2 * u * u : 1 - 2 * (1 - u) * (1 - u);
  function lineAt(s, w) { const j = s.tt.indexOf(w); return j >= 0 ? s.line[j] : null; }
  function halo(ctx, s, x, y) { ctx.save(); ctx.strokeStyle = "rgba(255,255,255,0.92)"; ctx.lineWidth = 3; ctx.strokeText(s, x, y); ctx.restore(); ctx.fillText(s, x, y); }
  function badge(ctx, n, x, y) {
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(x + 8, y, 8, 0, 2 * Math.PI); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.font = "600 " + FONT(11); ctx.textAlign = "center"; ctx.fillText(n, x + 8, y + 0.5);
    return x + 22;
  }
  function dot(ctx, x, y, r, fill, stroke) {
    ctx.beginPath(); ctx.arc(x, y, r, 0, 2 * Math.PI);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1.6; ctx.stroke(); }
  }

  function edgeAt(k, g) {
    const s = S[k], a = s.n / 2;
    if (kind(s) !== "grow" || g < 0.7) return a;
    return a + (s.next / 2 - a) * ease((g - 0.7) / 0.3);
  }

  function draw(st) {
    const ctx = L.ctx, { zx, zw, sy, sh, sx, sw, small } = L, k = st.k, g = st.g, s = S[k], kd = kind(s);
    ctx.clearRect(0, 0, L.w, L.h); ctx.textBaseline = "middle";
    const edge = st.hold ? NF / 2 : edgeAt(k, g);

    ctx.fillStyle = "#f2f2f2"; ctx.fillRect(sx, sy, sw, sh);
    const filled = k + 1;
    ctx.imageSmoothingEnabled = false; ctx.drawImage(spec, 0, 0, filled, R, sx, sy, filled / N * sw, sh);
    ctx.fillStyle = GRAY; ctx.beginPath(); ctx.moveTo(xK(0), sy);
    for (let kk = 0; kk < filled; kk++) { const yy = yW(kk === k ? edge : S[kk].n / 2); ctx.lineTo(xK(kk), yy); ctx.lineTo(xK(kk + 1), yy); }
    ctx.lineTo(xK(filled), sy); ctx.closePath(); ctx.fill();
    ctx.save(); ctx.strokeStyle = AMBER; ctx.lineWidth = 2.5; ctx.beginPath();
    for (let kk = 0; kk < filled; kk++) { const yy = yW(kk === k ? edge : S[kk].n / 2); if (kk === 0) ctx.moveTo(xK(0), yy); else ctx.lineTo(xK(kk), yy); ctx.lineTo(xK(kk + 1), yy); }
    ctx.stroke(); ctx.restore();
    if (!st.hold) { ctx.strokeStyle = "#666"; ctx.lineWidth = 1; ctx.strokeRect(xK(k) + 0.5, sy + 0.5, sw / N, sh); }
    ctx.strokeStyle = INK; ctx.lineWidth = 1; ctx.strokeRect(sx + 0.5, sy + 0.5, sw, sh);
    ctx.fillStyle = INK; ctx.font = FONT(11); ctx.textAlign = "center";
    for (const kk of [1, 25, 50]) { const xx = xK(kk - 0.5); ctx.fillRect(xx, sy + sh, 1, 4); ctx.fillText(kk, xx, sy + sh + 12); }
    ctx.fillStyle = MUTED; ctx.font = FONT(12); ctx.fillText("denoising step", sx + sw / 2, sy + sh + 27);
    ctx.fillStyle = INK; ctx.font = FONT(11); ctx.textAlign = "right";
    for (const w of [0, 64, 128]) { const yy = yW(w); ctx.fillRect(sx - 4, yy, 4, 1); ctx.fillText(w, sx - 6, yy); }

    ctx.fillStyle = "#fafafa"; ctx.fillRect(zx, sy, zw, sh);
    const xe = xF(Math.min(edge, R));
    if (xe < zx + zw) { ctx.fillStyle = GRAY; ctx.fillRect(xe, sy, zx + zw - xe, sh); }
    let verdict = "", vcol = INK;
    if (kd === "early") verdict = small ? "too noisy yet" : "too noisy to read yet";
    else if (kd === "full" || st.hold) verdict = "full size";
    else {
      const pr = k > 0 && "line" in S[k - 1] ? S[k - 1] : null;
      const u0 = pr ? ease(clamp(g / (kd === "grow" ? 0.16 : 0.45), 0, 1)) : 1, mix = (a, b) => a + (b - a) * u0;
      const yf = yP(pr ? mix(pr.floor, s.floor) : s.floor);
      ctx.strokeStyle = BLUE; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(zx, yf); ctx.lineTo(zx + zw, yf); ctx.stroke();
      ctx.fillStyle = BLUE; ctx.font = FONT(11); ctx.textAlign = "left"; halo(ctx, small ? "floor" : "noise floor", zx + 5, yf + 10);
      ctx.save(); ctx.strokeStyle = TEAL; ctx.lineWidth = 1.8; ctx.setLineDash([4, 3]); ctx.beginPath();
      s.tt.forEach((w, j) => {
        const pv = pr ? lineAt(pr, w) : null, x = xF(w), y = yP(pv === null ? s.line[j] : mix(pv, s.line[j]));
        if (j === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
      });
      ctx.stroke(); ctx.restore();
      s.used.forEach((w, j) => {
        const pj = pr ? pr.used.indexOf(w) : -1;
        ctx.save(); if (pj < 0 && pr) ctx.globalAlpha = u0;
        dot(ctx, xF(w), yP(pj < 0 ? s.mapped[j] : mix(pr.mapped[pj], s.mapped[j])), 2.6, INK); ctx.restore();
      });
      const wc = s.n / 2, up = s.P >= s.floor;
      const showTest = u0 >= 1 && (kd === "keep" || g > 0.18);
      if (showTest) dot(ctx, xF(wc), yP(s.P), 4.5, up ? AMBER : "#fff", INK);
      if (kd === "grow" && g > 0.35) {
        const w1 = s.next / 2, u = ease(clamp((g - 0.35) / 0.35, 0, 1)), w = Math.round(wc + (w1 - wc) * u);
        const v = lineAt(s, w);
        if (v !== null) dot(ctx, xF(w), yP(v), 4.5, ORANGE, INK);
        if (u >= 1 && !small && v !== null) {
          const xn = xF(w1), right = xn > zx + zw * 0.62;
          ctx.fillStyle = ORANGE; ctx.font = "600 " + FONT(11); ctx.textAlign = right ? "right" : "left";
          halo(ctx, `new edge ${w1}`, right ? xn - 8 : xn + 8, yP(v) - 11);
        }
      }
      verdict = kd === "keep" ? (small ? "keep" : "below the floor: keep") : g > 0.18 ? (small ? `grow to ${s.next}²` : `above the floor: grow to ${s.next}²`) : "";
      vcol = kd === "keep" ? INK : AMBER;
    }
    if (!st.hold && edge < R) {
      ctx.strokeStyle = AMBER; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(xe, sy); ctx.lineTo(xe, sy + sh); ctx.stroke();
      const lab = small ? `${Math.round(edge)}` : `latent edge ${Math.round(edge)}`, left = xe > zx + zw * 0.55;
      ctx.fillStyle = AMBER; ctx.font = "600 " + FONT(11); ctx.textAlign = left ? "right" : "left";
      halo(ctx, lab, left ? xe - 5 : xe + 5, sy + sh - 10);
    }
    ctx.strokeStyle = INK; ctx.lineWidth = 1; ctx.strokeRect(zx + 0.5, sy + 0.5, zw, sh);
    ctx.fillStyle = INK; ctx.font = FONT(11); ctx.textAlign = "center";
    for (const w of [0, 64, 128]) { const xx = xF(w); ctx.fillRect(xx, sy + sh, 1, 4); ctx.fillText(w, xx, sy + sh + 12); }
    ctx.fillStyle = MUTED; ctx.font = FONT(12); ctx.fillText("frequency ω", zx + zw / 2, sy + sh + 27);
    ctx.save(); ctx.translate(zx - 10, sy + sh / 2); ctx.rotate(-Math.PI / 2); ctx.fillText("log power", 0, 0); ctx.restore();
    if (verdict) {
      ctx.fillStyle = vcol; ctx.font = "600 " + FONT(small ? 11 : 13); ctx.textAlign = "right";
      halo(ctx, verdict, zx + zw - 6, sy + 13);
    }

    let x = badge(ctx, 2, zx - 6, 11); ctx.font = "600 " + FONT(13); ctx.textAlign = "left"; ctx.fillStyle = INK;
    ctx.fillText(small ? "test" : "the test at this step", x, 11);
    x = badge(ctx, 3, sx, 11); ctx.font = "600 " + FONT(13); ctx.textAlign = "left"; ctx.fillStyle = INK;
    ctx.fillText(small ? "spectrogram" : "traced latent size", x, 11);
    if (!small) {
      ctx.font = FONT(11); ctx.textAlign = "right";
      let rx = sx + sw;
      ctx.fillStyle = INK; ctx.fillText("not in the latent", rx, 11); rx -= ctx.measureText("not in the latent").width + 5;
      ctx.fillStyle = GRAY; ctx.fillRect(rx - 12, 5, 12, 12); ctx.strokeStyle = "#bbb"; ctx.strokeRect(rx - 11.5, 5.5, 11, 11); rx -= 24;
      ctx.fillStyle = AMBER; ctx.fillText("latent edge n/2", rx, 11); rx -= ctx.measureText("latent edge n/2").width + 5;
      ctx.fillRect(rx - 14, 9.5, 14, 3);
    }
  }

  function readout(st) {
    const s = S[st.k], kd = kind(s), k1 = st.k + 1;
    let h;
    if (st.hold) h = "Left: the final image, the output of the last step. The latent edge (amber) is the traced latent size. Gray frequencies are not in the latent. The " +
      "latent grows only when new frequencies emerge from noise, and it reaches full size only for the last steps.";
    else if (kd === "early") h = `<b>Step ${k1}.</b> No frequency has emerged far enough to be measured, so the rule cannot read ` +
      `anything yet. The latent keeps its start size, ${s.n}².`;
    else if (kd === "full") h = `<b>Step ${k1}.</b> The latent is at full size (${NF}²) for the last steps.`;
    else if (kd === "keep") h = `<b>Step ${k1}.</b> <b>Power estimation:</b> the rule measures the low frequencies that have ` +
      `emerged (dots) and extends them to the latent edge, ω = ${s.n / 2} (dashed). The estimate there is below the noise ` +
      `floor of the next step, so the latent keeps its size, ${s.n}².` + (s.used.length < 14 ? " The rule redoes the " +
      "estimate at every step from the new prediction, so the curve still shifts while only a few frequencies are readable." : "");
    else h = `<b>Step ${k1}.</b> The estimate at the latent edge, ω = ${s.n / 2}, is above the noise floor, so the frontier is ` +
      `already past the edge. <b>Growing:</b> the rule follows the estimate to the first frequency below the floor, ` +
      `ω = ${s.next / 2}, and grows the latent from ${s.n}² to <b>${s.next}²</b>.`;
    read.innerHTML = h;
  }

  let shownK = -2, shownImg = -1, shownHold = null;
  function render() {
    const st = stateAt(t), s = S[st.k];
    const ii = st.hold ? N : kind(s) === "grow" && st.g >= 0.7 && st.k + 1 < N ? st.k + 1 : st.k;
    if (ii !== shownImg) {
      if (ii === N) { img.src = uFINAL; img.style.width = "100%"; cap.innerHTML = `final image, ${NF}²`; }
      else {
        img.src = uXT(ii); img.style.width = (S[ii].n / NF * 100) + "%";
        cap.innerHTML = `noisy latent <i>x<sub>t</sub></i>, to scale: ${S[ii].n}² of ${NF}²`;
      }
      shownImg = ii;
    }
    if (st.k !== shownK || st.hold !== shownHold || kind(s) === "grow") { readout(st); shownK = st.k; shownHold = st.hold; }
    draw(st);
    seek.value = Math.round(t / T * 1000);
    tlab.textContent = `step ${st.k + 1} / ${N}`;
  }

  const ICON_PAUSE = '<svg viewBox="0 0 16 16"><rect x="3" y="2" width="3.5" height="12"/><rect x="9.5" y="2" width="3.5" height="12"/></svg>';
  const ICON_PLAY = '<svg viewBox="0 0 16 16"><path d="M4 2 L14 8 L4 14 Z"/></svg>';
  function setIcon() { btn.innerHTML = playing ? ICON_PAUSE : ICON_PLAY; btn.setAttribute("aria-label", playing ? "Pause" : "Play"); }
  btn.addEventListener("click", () => { playing = !playing; setIcon(); });
  seek.addEventListener("input", () => { playing = false; setIcon(); t = +seek.value / 1000 * T; render(); });
  function tick(now) {
    if (playing && visible && last !== null) { t += now - last; if (t >= T) t = 0; render(); }
    last = now; requestAnimationFrame(tick);
  }

  let down = false;
  function pick(e) {
    const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    if (y < L.sy || y > L.sy + L.sh || x < L.sx || x > L.sx + L.sw) return;
    const k = clamp(Math.floor((x - L.sx) / L.sw * N), 0, N - 1);
    playing = false; setIcon(); t = T0[k] + DUR[k] * 0.999; render();
  }
  cv.addEventListener("pointerdown", e => { down = true; cv.setPointerCapture(e.pointerId); pick(e); });
  cv.addEventListener("pointermove", e => { if (down) pick(e); });
  cv.addEventListener("pointerup", () => { down = false; });
  cv.addEventListener("pointercancel", () => { down = false; });

  new IntersectionObserver(es => { visible = es[0].isIntersecting; }, { threshold: 0.3 }).observe(cv);
  new IntersectionObserver((es, ob) => { if (es[0].isIntersecting) { ob.disconnect(); warm(); } }, { rootMargin: "800px 0px" }).observe(root);
  window.METHOD_TRACE_SEEK = ms => { playing = false; setIcon(); t = ms; render(); };
  window.METHOD_TRACE_T = T;
  setIcon(); layout(); render(); requestAnimationFrame(tick);
  const relayout = () => { layout(); render(); };
  new ResizeObserver(relayout).observe(root);
  if (document.fonts) document.fonts.ready.then(relayout);
})();
