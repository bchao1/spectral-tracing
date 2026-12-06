
document.addEventListener('DOMContentLoaded', function () {
  var picks = window.PICKS || [], show = window.SHOW || null;
  var samples = (window.SAMPLES || []).filter(function (s) {
    return s.trace && (picks.length ? picks.indexOf(s.id) >= 0 : (!show || show.indexOf(s.fig) >= 0));
  });

  document.querySelectorAll('.slideshow').forEach(function (root) {
    var kind = root.dataset.kind;
    var video = root.querySelector('.slide-video');
    var promptEl = root.querySelector('.slide-prompt');
    var metaEl = root.querySelector('.slide-meta');
    var dotsEl = root.querySelector('.slide-dots');
    var labelEl = root.querySelector('.slide-label'), noteEl = root.querySelector('.slide-note');
    if (!video || samples.length === 0) return;
    var idx = 0;

    var dots = samples.map(function (s, i) {
      var b = document.createElement('button');
      b.setAttribute('aria-label', 'Sample ' + (i + 1));
      b.addEventListener('click', function () { load(i); });
      dotsEl.appendChild(b);
      return b;
    });

    function load(i) {
      idx = (i + samples.length) % samples.length;
      var s = samples[idx];
      var V = '?v=20261206a';
      var src = './static/videos/' + kind + '/' + s.id + '.mp4' + V;
      if (video.getAttribute('src') !== src) {
        video.poster = './static/images/' + kind + '/' + s.id + '.jpg' + V;
        video.src = src;
        video.load();
      }
      video.play().catch(function () {});
      if (promptEl) promptEl.textContent = s.prompt;
      var px = s.res === '4k' ? '4096×4096' : '2048×2048';
      if (labelEl) labelEl.textContent = 'FLUX.2 [klein] 9B · ' + px + (s.res === '4k' ? '' : ' (native resolution)');
      if (noteEl) {
        noteEl.textContent = s.res === '4k' ? 'Beyond the native resolution: 4096×4096 is twice the native 2048×2048 of FLUX.2 [klein] per side, 4× the pixels.' : '';
        noteEl.style.display = s.res === '4k' ? '' : 'none';
      }
      if (metaEl) metaEl.textContent = (idx + 1) + ' / ' + samples.length + '  ·  ' + px +
        '  ·  Spectral Tracing is ' + s.speedup.toFixed(2) + '× faster than full resolution (' + s.t_full + ' s vs. ' + s.t_ours + ' s)';
      dots.forEach(function (d, j) { d.classList.toggle('is-current', j === idx); });
    }

    root.querySelector('.slide-prev').addEventListener('click', function () { load(idx - 1); });
    root.querySelector('.slide-next').addEventListener('click', function () { load(idx + 1); });

    load(0);
  });

  document.querySelectorAll('.pair-slideshow').forEach(function (root) {
    var setting = root.dataset.section;
    var pairs = (window.VIDEO_SECTIONS || {})[setting] || [];
    var slots = root.querySelectorAll('.pair-slot');
    var videos = root.querySelectorAll('.pair-video');
    var labelEl = root.querySelector('.pair-label');
    var noteEl = root.querySelector('.pair-note');
    var promptEl = root.querySelector('.pair-prompt');
    var metaEl = root.querySelector('.pair-meta');
    var dotsEl = root.querySelector('.pair-dots');
    var prev = root.querySelector('.pair-prev'), next = root.querySelector('.pair-next');
    var idx = 0, token = 0;
    var arms = Array.prototype.map.call(videos, function (v) { return v.dataset.arm; });

    if (pairs.length === 0) {
      slots.forEach(function (s) { s.classList.add('is-empty'); });
      prev.style.visibility = next.style.visibility = 'hidden';
      return;
    }

    var dots = pairs.map(function (s, i) {
      var b = document.createElement('button');
      b.setAttribute('aria-label', 'Video ' + (i + 1));
      b.addEventListener('click', function () { load(i); });
      dotsEl.appendChild(b);
      return b;
    });

    var cache = {};
    var progress = {};
    function urlOf(s, arm) { return './static/videos/video_baselines/' + s.setting + '/' + arm + '/' + s.id + '.mp4'; }
    function get(url) {
      if (location.protocol === 'file:') {
        progress[url] = [1, 1];
        return Promise.resolve(url);
      }
      if (!cache[url]) {
        cache[url] = fetch(url, { credentials: 'same-origin' }).then(function (r) {
          if (!r.ok) throw new Error(r.status);
          var total = +r.headers.get('Content-Length') || 0, got = 0, parts = [], rd = r.body.getReader();
          progress[url] = [0, total];
          function pump() {
            return rd.read().then(function (x) {
              if (x.done) return URL.createObjectURL(new Blob(parts, { type: 'video/mp4' }));
              parts.push(x.value); got += x.value.length; progress[url] = [got, total]; showProgress();
              return pump();
            });
          }
          return pump();
        });
        cache[url].catch(function () { delete cache[url]; });
      }
      return cache[url];
    }
    function keep(i) {
      var want = {};
      [i - 1, i, i + 1].forEach(function (k) {
        var s = pairs[(k + pairs.length) % pairs.length];
        arms.forEach(function (a) { want[urlOf(s, a)] = 1; });
      });
      Object.keys(cache).forEach(function (u) {
        if (!want[u]) { cache[u].then(function (o) { URL.revokeObjectURL(o); }).catch(function () {}); delete cache[u]; delete progress[u]; }
      });
    }
    var loadingEl = document.createElement('p');
    loadingEl.className = 'pair-loading has-text-centered is-size-7';
    root.querySelector('.pair-videos').after(loadingEl);
    function showProgress() {
      var s = pairs[idx], got = 0, tot = 0, done = true;
      arms.forEach(function (a) {
        var p = progress[urlOf(s, a)];
        if (!p) { done = false; return; }
        got += p[0]; tot += p[1]; if (p[0] < p[1]) done = false;
      });
      loadingEl.textContent = done ? '' : 'Loading the native videos: ' + (got / 1e6).toFixed(0) + ' / ' +
        (tot ? (tot / 1e6).toFixed(0) : '?') + ' MB';
    }

    function load(i, lazy) {
      idx = (i + pairs.length) % pairs.length;
      var s = pairs[idx], my = ++token;
      if (!lazy) { keep(idx); started = true; }
      videos.forEach(function (v, j) {
        slots[j].classList.remove('is-empty');
        v.pause();
        v.removeAttribute('src'); v.load();
        v.style.aspectRatio = s.w + ' / ' + s.h;
        v.poster = './static/images/video_baselines/' + s.setting + '/' + v.dataset.arm + '/' + s.id + '.jpg';
      });
      if (!lazy) fetchPlay(s, my);
      labelEl.textContent = s.label;
      noteEl.textContent = s.note || '';
      noteEl.style.display = s.note ? '' : 'none';
      promptEl.textContent = s.prompt || '';
      metaEl.textContent = (idx + 1) + ' / ' + pairs.length + '  ·  ' + s.w + '×' + s.h + ', ' + s.fps + ' fps' +
        (s.speedup ? '  ·  Spectral Tracing is ' + Number(s.speedup).toFixed(2) + '× faster than full resolution' : '');
      dots.forEach(function (d, k) { d.classList.toggle('is-current', k === idx); });
    }
    function fetchPlay(s, my) {
      showProgress();
      Promise.all(Array.prototype.map.call(videos, function (v) { return get(urlOf(s, v.dataset.arm)); })).then(function (objs) {
        if (my !== token) return;
        loadingEl.textContent = '';
        return Promise.all(Array.prototype.map.call(videos, function (v, j) {
          return new Promise(function (res) {
            v.oncanplaythrough = res; v.onerror = function () { slots[j].classList.add('is-empty'); res(); };
            v.src = objs[j];
          });
        })).then(function () {
          if (my !== token) return;
          videos.forEach(function (v) { v.currentTime = 0; v.play().catch(function () {}); });
          var n = pairs[(idx + 1) % pairs.length];
          arms.reduce(function (p, a) { return p.then(function () { return get(urlOf(n, a)); }); }, Promise.resolve())
            .catch(function () {});
        });
      }).catch(function () { if (my === token) loadingEl.textContent = 'Could not load this video.'; });
    }
    videos[0].addEventListener('seeked', function () {
      if (videos[0].currentTime < 0.1) for (var j = 1; j < videos.length; j++) videos[j].currentTime = 0;
    });

    prev.addEventListener('click', function () { load(idx - 1); });
    next.addEventListener('click', function () { load(idx + 1); });
    load(0, true);
    var started = false;
    function start() { if (!started) { started = true; load(idx); } }
    if ('IntersectionObserver' in window) {
      new IntersectionObserver(function (es, ob) {
        if (es.some(function (e) { return e.isIntersecting; })) { ob.disconnect(); start(); }
      }, { rootMargin: '600px 0px' }).observe(root);
    } else start();
  });

  document.addEventListener('keydown', function (e) {
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    var best = null, bestVis = 0;
    document.querySelectorAll('.slideshow, .pair-slideshow').forEach(function (r) {
      var b = r.getBoundingClientRect();
      var vis = Math.min(b.bottom, window.innerHeight) - Math.max(b.top, 0);
      if (vis > bestVis) { bestVis = vis; best = r; }
    });
    var btn = best && best.querySelector(e.key === 'ArrowLeft' ? '.slide-prev, .pair-prev' : '.slide-next, .pair-next');
    if (btn && btn.style.visibility !== 'hidden') btn.click();
  });
});
