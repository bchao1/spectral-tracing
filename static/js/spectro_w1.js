(function () {
  "use strict";
  if (!window.SPECVIZ || !window.VIZ_W1) return;
  const { V, N, R, C, FAC, INK, MUTED, clamp, rgb, lsnr, frontier, setup } = window.SPECVIZ;
  const D = window.VIZ_W1, P = D.P;
  const root = document.getElementById("w1");
  if (!root) return;
  const elXt = document.getElementById("w1-xt"), elX0 = document.getElementById("w1-x0");
  const latCv = document.getElementById("w1-lat"), lcap = document.getElementById("w1-lcap");
  const xcap = elXt.parentElement.querySelector(".w1-cap"), XCAP = xcap.innerHTML;
  const cv = document.getElementById("w1-canvas");
  const btn = root.querySelector(".anim-play"), seek = root.querySelector(".anim-seek"), tlab = root.querySelector(".anim-time");
  const read = document.getElementById("w1-read");
  const AMBER = "#d98e04", TEAL = "#1b8fa6";
  const FONT = s => `${s}px 'Noto Sans', 'Helvetica Neue', Arial, sans-serif`;

  const pad2 = k => String(k).padStart(2, "0");
  const uXT = k => `static/viz/climber/xt_${pad2(k)}.jpg`, uX0 = k => `static/viz/climber/x0_${pad2(k)}.jpg`;
  const XT = [], X0 = [];
  for (let k = 0; k < N; k++) { XT.push(new Image()); X0.push(new Image()); }
  let warmed = false;
  function warm() {
    if (warmed) return; warmed = true;
    for (let k = 0; k < N; k++) { if (!XT[k].src) XT[k].src = uXT(k); if (!X0[k].src) X0[k].src = uX0(k); }
  }
  const FR = []; for (let k = 0; k < N; k++) FR.push(frontier(P, k));

  const KS = 31, T_SW = 3400, T_STEP = 170, T_FILL = N * T_STEP, T_HOLD = 2800, T = T_SW + T_FILL + T_HOLD;
  function stateAt(t) {
    if (t < T_SW) return { phase: "sweep", k: KS, w: clamp((t - 300) / 2600, 0, 1) * R };
    if (t < T_SW + T_FILL) return { phase: "fill", k: Math.min(N - 1, Math.floor((t - T_SW) / T_STEP)) };
    return { phase: "hold", k: N - 1 };
  }

  const M = D.map, raw = atob(M.b64), Q = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) Q[i] = raw.charCodeAt(i);
  const mapCv = document.createElement("canvas"); mapCv.width = mapCv.height = M.n;
  const mapCtx = mapCv.getContext("2d"), mapIm = mapCtx.createImageData(M.n, M.n);
  let mapK = -1;
  function mapFor(k) {
    if (k === mapK) return mapCv;
    const f = FAC[k];
    for (let i = 0; i < Q.length; i++) {
      const o = 4 * i;
      if (Q[i] === 0) { mapIm.data[o] = mapIm.data[o + 1] = mapIm.data[o + 2] = 0; mapIm.data[o + 3] = 0; continue; }
      const c = rgb(M.lo + (Q[i] - 1) / 254 * (M.hi - M.lo) + f);
      mapIm.data[o] = c[0]; mapIm.data[o + 1] = c[1]; mapIm.data[o + 2] = c[2]; mapIm.data[o + 3] = 255;
    }
    mapCtx.putImageData(mapIm, 0, 0); mapK = k;
    return mapCv;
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

  let L = null, t = 0, playing = true, visible = false, last = null, hw = null;
  const TOP = 26, BOT = 36;
  function layout() {
    const W = cv.clientWidth, wide = getComputedStyle(root.querySelector(".w1-row")).gridTemplateColumns.split(" ").length > 3;
    const H = wide && elXt.clientWidth > 50 ? elXt.clientWidth : Math.round(W * 0.4);
    L = setup(cv, 0, 0, TOP + H + BOT);
    const gap = W < 480 ? 34 : 46;
    Object.assign(L, { H, d: H, dx: 0, sx: H + gap, sy: TOP, sw: W - H - gap - 10, sh: H, small: W < 480 });
  }
  const yW = w => L.sy + L.sh * (1 - w / R);
  const xK = k => L.sx + k / N * L.sw;
  const rW = w => w / R * L.d / 2;

  function badge(ctx, n, x, y) {
    ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(x + 8, y, 8, 0, 2 * Math.PI); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.font = "600 " + FONT(11); ctx.textAlign = "center"; ctx.fillText(n, x + 8, y + 0.5);
    return x + 22;
  }
  function halo(ctx, s, x, y) { ctx.save(); ctx.strokeStyle = "rgba(255,255,255,0.9)"; ctx.lineWidth = 3; ctx.strokeText(s, x, y); ctx.restore(); ctx.fillText(s, x, y); }

  function draw(S) {
    const ctx = L.ctx, { d, sx, sy, sw, sh, small } = L, cx = d / 2, cy = sy + d / 2;
    const k = S.k, wSweep = S.phase === "sweep" ? S.w : null, fr = FR[k];
    ctx.clearRect(0, 0, L.w, L.h); ctx.textBaseline = "middle";

    ctx.imageSmoothingEnabled = false; ctx.drawImage(mapFor(k), 0, sy, d, d);
    ctx.strokeStyle = "#ccc"; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(cx, cy, d / 2, 0, 2 * Math.PI); ctx.stroke();
    ctx.strokeStyle = INK; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + d / 2, cy); ctx.stroke();
    ctx.fillStyle = INK; ctx.font = FONT(11); ctx.textAlign = "center";
    for (const w of small ? [0, 128] : [0, 64, 128]) { const x = cx + rW(w); ctx.fillRect(x - 0.5, cy - 3, 1, 6); halo(ctx, String(w), Math.min(x, d - 10), cy + 11); }
    halo(ctx, "ω", cx + d / 4, cy - 10);

    ctx.fillStyle = "#f2f2f2"; ctx.fillRect(sx, sy, sw, sh);
    const filled = S.phase === "sweep" ? 0 : k + 1;
    if (filled > 0) ctx.drawImage(spec, 0, 0, filled, R, sx, sy, filled / N * sw, sh);
    if (wSweep !== null && wSweep > 0) {
      ctx.drawImage(spec, k, R - Math.ceil(wSweep), 1, Math.ceil(wSweep), xK(k), yW(Math.ceil(wSweep)), sw / N, sh * Math.ceil(wSweep) / R);
    }
    if (filled > 0) {
      ctx.save(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.beginPath();
      for (let kk = 0; kk < filled; kk++) { const yy = yW(FR[kk]); if (kk === 0) ctx.moveTo(xK(0), yy); else ctx.lineTo(xK(kk), yy); ctx.lineTo(xK(kk + 1), yy); }
      ctx.stroke(); ctx.restore();
    }
    if (S.phase !== "hold") {
      ctx.strokeStyle = "#fff"; ctx.lineWidth = 3.5; ctx.strokeRect(xK(k), sy, sw / N, sh);
      ctx.strokeStyle = AMBER; ctx.lineWidth = 2; ctx.strokeRect(xK(k), sy, sw / N, sh);
    }
    ctx.strokeStyle = INK; ctx.lineWidth = 1; ctx.strokeRect(sx + 0.5, sy + 0.5, sw, sh);
    ctx.fillStyle = INK; ctx.font = FONT(11); ctx.textAlign = "right";
    for (const w of [0, 64, 128]) { const yy = yW(w); ctx.fillRect(sx - 4, yy, 4, 1); ctx.fillText(w, sx - 6, yy); }
    ctx.textAlign = "center";
    for (const kk of [1, 25, 50]) { const xx = xK(kk - 0.5); ctx.fillRect(xx, sy + sh, 1, 4); ctx.fillText(kk, xx, sy + sh + 12); }
    ctx.fillStyle = MUTED; ctx.font = FONT(12); ctx.fillText("denoising step", sx + sw / 2, sy + sh + 27);
    ctx.font = FONT(13); ctx.fillText("ω", sx - (small ? 26 : 32), sy + sh / 2);

    function link(w, col, dash, lw) {
      ctx.save(); ctx.strokeStyle = "#fff"; ctx.lineWidth = lw + 2.5; ctx.beginPath(); ctx.arc(cx, cy, rW(w), 0, 2 * Math.PI); ctx.stroke();
      ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.setLineDash(dash); ctx.stroke();
      ctx.setLineDash([4, 3]); ctx.lineWidth = 1.2; ctx.beginPath(); ctx.moveTo(cx + rW(w), cy); ctx.lineTo(sx - 1, yW(w)); ctx.stroke();
      ctx.restore();
    }
    if (wSweep !== null) {
      link(wSweep, AMBER, [], 2.5);
      ctx.fillStyle = AMBER; ctx.beginPath(); ctx.arc(xK(k + 0.5), yW(wSweep), 3.5, 0, 2 * Math.PI); ctx.fill();
      const right = sx + sw - xK(k + 1) > 240, tx = right ? xK(k + 1) + 10 : xK(k) - 10, ty = sy + sh * 0.3;
      ctx.textAlign = right ? "left" : "right";
      if (!small) {
        ctx.font = "600 " + FONT(13); ctx.fillStyle = AMBER; ctx.fillText("ring of radius ω  →  height ω", tx, ty);
        ctx.font = FONT(12); ctx.fillStyle = INK; ctx.fillText("mean SNR over the ring = one point", tx, ty + 18);
      }
      ctx.font = "600 " + FONT(12); ctx.fillStyle = AMBER; ctx.fillText(`ω = ${Math.round(wSweep)}`, tx, small ? ty : ty + 36);
    } else if (hw) {
      link(hw, TEAL, [], 2);
      ctx.strokeStyle = TEAL; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(sx, yW(hw)); ctx.lineTo(sx + sw, yW(hw)); ctx.stroke();
      ctx.fillStyle = TEAL; ctx.font = "600 " + FONT(12); ctx.textAlign = "left"; halo(ctx, `ω = ${hw}`, sx + 6, yW(hw) - 9);
    } else if (fr > 0 && fr < R) {
      link(fr, INK, [], 1.5);
    }
    const wl = latW(S);
    if (wSweep === null && wl > 0 && wl < R) {
      const h = rW(wl);
      ctx.save(); ctx.strokeStyle = "#fff"; ctx.lineWidth = 3.5; ctx.strokeRect(cx - h, cy - h, 2 * h, 2 * h);
      ctx.strokeStyle = AMBER; ctx.lineWidth = 2; ctx.setLineDash([5, 4]); ctx.strokeRect(cx - h, cy - h, 2 * h, 2 * h); ctx.restore();
      ctx.fillStyle = AMBER; ctx.font = "600 " + FONT(11); ctx.textAlign = "left";
      const lab = `${2 * wl}² latent`, ly = cy - h - 8 < sy + 8 ? cy - h + 10 : cy - h - 8;
      halo(ctx, lab, Math.max(2, cx - h), ly);
    }
    if (wSweep === null && fr > 0 && S.phase !== "hold") {
      ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(xK(k + 0.5), yW(fr), 4, 0, 2 * Math.PI); ctx.fill();
    }

    ctx.fillStyle = INK; ctx.textAlign = "left";
    let x = badge(ctx, 2, 0, 11); ctx.font = "600 " + FONT(13); ctx.textAlign = "left"; ctx.fillStyle = INK;
    ctx.fillText(small ? "2D spectrum" : "2D spectrum of x", x, 11);
    if (!small) { const wx = ctx.measureText("2D spectrum of x").width; ctx.font = "600 " + FONT(9); ctx.fillText("t", x + wx + 1, 15); }
    x = badge(ctx, 3, sx, 11); ctx.font = "600 " + FONT(13); ctx.textAlign = "left"; ctx.fillStyle = INK;
    ctx.fillText(small ? "spectrogram" : "spectrogram: one column per step", x, 11);
  }

  const latW = S => Math.min(R, hw || FR[S.k]);
  const pct = w => Math.round(100 * (2 * w / V.nf) ** 2);
  function readout(S) {
    const k = S.k, fr = FR[k];
    if (hw && S.phase !== "sweep") {
      const w = Math.min(R, hw), side = 2 * w;
      read.innerHTML = `<b>Step ${k + 1}.</b> A <b>${side}²</b> latent (${pct(w)}% of the pixels) holds the frequencies up to ` +
        `ω = ${w} (amber square). ` + (fr <= 0 ? "Nothing has emerged from the noise yet." :
        w < fr ? `That is below the frontier ω* = ${fr}, so it drops content that x<sub>t</sub> already holds.` :
        w > fr ? `Above the frontier ω* = ${fr}, x<sub>t</sub> is still noise, so a bigger latent costs more compute but holds nothing more.` :
        "That is the frontier: the smallest latent that keeps all the content of x<sub>t</sub>.");
      return;
    }
    if (S.phase === "sweep") {
      read.innerHTML = `<b>Step ${k + 1}.</b> To make this step's column, we take the mean SNR over each ring of the spectrum. ` +
        `The ring of radius ω gives the point at height ω.`;
    } else if (S.phase === "fill") {
      read.innerHTML = `<b>Step ${k + 1} of ${N}.</b> ` + (fr === 0 ? "No frequency has emerged from the noise yet." :
        fr >= R ? "Every frequency has emerged from the noise." :
        `Frequencies up to <b>ω* = ${fr}</b> have emerged; above them x<sub>t</sub> is still noise. So x<sub>t</sub> holds only ` +
        `a blurry full-size image, which is exactly a sharp <b>${2 * fr}²</b> latent (third image, to scale: ${pct(fr)}% of the ` +
        `pixels). The clean prediction shows more detail because the model guesses it from the low frequencies.`);
    } else {
      read.innerHTML = "The black line is the <b>spectral frontier</b>: the highest frequency that has emerged from the noise at each step. " +
        "Low frequencies emerge first, and high frequencies emerge last.";
    }
  }

  const tmp = document.createElement("canvas");
  let latKey = "";
  function drawLatent(S) {
    const w = latW(S), side = Math.max(0, Math.min(V.nf, 2 * w)), im = X0[S.k];
    if (!im.src) im.src = uX0(S.k);
    const cw = latCv.clientWidth, dpr = window.devicePixelRatio || 1, key = `${S.k}|${side}|${cw}|${im.complete}`;
    if (key === latKey || !cw) return;
    latKey = key;
    latCv.width = Math.round(cw * dpr); latCv.height = Math.round(cw * dpr);
    const c = latCv.getContext("2d"), Wc = latCv.width; c.clearRect(0, 0, Wc, Wc);
    lcap.innerHTML = side > 0 ? `what <i>x<sub>t</sub></i> holds: ${side}²` : `what <i>x<sub>t</sub></i> holds`;
    if (side <= 0 || !im.complete || !im.naturalWidth) {
      c.fillStyle = MUTED; c.font = FONT(12 * dpr); c.textAlign = "center"; c.textBaseline = "middle";
      if (side <= 0) c.fillText("only noise yet", Wc / 2, Wc / 2);
      return;
    }
    tmp.width = tmp.height = side;
    const tc = tmp.getContext("2d"); tc.imageSmoothingEnabled = true; tc.imageSmoothingQuality = "high";
    tc.drawImage(im, 0, 0, side, side);
    const px = Math.max(2, Math.round(Wc * side / V.nf)), o = Math.round((Wc - px) / 2);
    c.imageSmoothingEnabled = true; c.imageSmoothingQuality = "high";
    c.drawImage(tmp, o, o, px, px);
    if (side < V.nf) { c.strokeStyle = AMBER; c.lineWidth = 2 * dpr; c.strokeRect(o - dpr, o - dpr, px + 2 * dpr, px + 2 * dpr); }
  }

  let shownK = -1, readKey = "";
  function render() {
    const S = stateAt(t);
    const kk = S.phase === "hold" ? -2 : S.k;
    if (kk !== shownK) {
      elXt.src = kk === -2 ? uX0(N - 1) : uXT(S.k); elX0.src = uX0(S.k); shownK = kk;
      xcap.innerHTML = kk === -2 ? '<span class="w1-n">1</span>final image' : XCAP;
    }
    const rk = `${S.phase}|${S.k}|${hw}`; if (rk !== readKey) { readout(S); readKey = rk; }
    drawLatent(S);
    draw(S);
    seek.value = Math.round(t / T * 1000);
    tlab.textContent = S.phase === "sweep" ? `step ${S.k + 1}` : `step ${S.k + 1} / ${N}`;
  }

  const ICON_PAUSE = '<svg viewBox="0 0 16 16"><rect x="3" y="2" width="3.5" height="12"/><rect x="9.5" y="2" width="3.5" height="12"/></svg>';
  const ICON_PLAY = '<svg viewBox="0 0 16 16"><path d="M4 2 L14 8 L4 14 Z"/></svg>';
  function setIcon() { btn.innerHTML = playing ? ICON_PAUSE : ICON_PLAY; btn.setAttribute("aria-label", playing ? "Pause" : "Play"); }
  btn.addEventListener("click", () => { playing = !playing; setIcon(); });
  seek.addEventListener("input", () => { playing = false; setIcon(); t = +seek.value / 1000 * T; render(); });

  function frame(now) {
    if (playing && visible && last !== null) { t += now - last; if (t >= T) t = 0; render(); }
    last = now;
    requestAnimationFrame(frame);
  }

  function at(e) {
    const r = cv.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
    const inS = x >= L.sx && x <= L.sx + L.sw && y >= L.sy && y <= L.sy + L.sh;
    const dd = Math.hypot(x - L.d / 2, y - (L.sy + L.d / 2)), inD = dd <= L.d / 2;
    return { inS, inD, k: clamp(Math.floor((x - L.sx) / L.sw * N), 0, N - 1),
      w: inS ? clamp(Math.round((1 - (y - L.sy) / L.sh) * R), 1, R) : clamp(Math.round(dd / (L.d / 2) * R), 1, R) };
  }
  let down = false;
  function pick(e) {
    const a = at(e);
    if (!a.inS && !a.inD) { if (!down) { hw = null; render(); } return; }
    hw = a.w;
    if (down && a.inS) { playing = false; setIcon(); t = T_SW + (a.k + 0.5) * T_STEP; }
    else if (down && stateAt(t).phase === "sweep") { playing = false; setIcon(); t = T_SW + (N - 1) * T_STEP; }
    render();
  }
  cv.addEventListener("pointerdown", e => { down = true; cv.setPointerCapture(e.pointerId); pick(e); });
  cv.addEventListener("pointermove", e => { if (down || e.pointerType === "mouse") pick(e); });
  cv.addEventListener("pointerup", () => { down = false; });
  cv.addEventListener("pointercancel", () => { down = false; });
  cv.addEventListener("pointerleave", () => { if (!down) { hw = null; render(); } });

  new IntersectionObserver(es => { visible = es[0].isIntersecting; }, { threshold: 0.3 }).observe(cv);
  new IntersectionObserver((es, ob) => { if (es[0].isIntersecting) { ob.disconnect(); warm(); } }, { rootMargin: "800px 0px" }).observe(root);
  window.W1_SEEK = (ms, w) => { playing = false; setIcon(); t = ms; hw = w || null; render(); };
  setIcon(); layout(); render();
  requestAnimationFrame(frame);
  const relayout = () => { layout(); render(); };
  new ResizeObserver(relayout).observe(root);
  elXt.addEventListener("load", relayout, { once: true });
  X0.forEach(im => im.addEventListener("load", () => { latKey = ""; render(); }));
  if (document.fonts) document.fonts.ready.then(relayout);
})();
