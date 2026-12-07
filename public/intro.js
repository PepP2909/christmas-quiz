// Welcome show that plays when the host starts the game.
// If public/intro.mp4 exists it plays that video instead of the animation.
//   playIntro({ names, title, total, hasVideo, isHost, onDone }) -> { stop() }
(function () {
  const SYMBOLS = ['★', '❄', '♥', '♦'];
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // ---------------- music: Jingle Bells (public domain, 1857) ----------------
  const N = { C4: 261.63, G4: 392, C5: 523.25, D5: 587.33, E5: 659.25, F5: 698.46, G5: 783.99, C3: 130.81, D3: 146.83, F3: 174.61, G3: 196, A3: 220, G2: 98, D4: 293.66 };
  const half1 = [
    ['E5', 1], ['E5', 1], ['E5', 2], ['E5', 1], ['E5', 1], ['E5', 2],
    ['E5', 1], ['G5', 1], ['C5', 1.5], ['D5', .5], ['E5', 4],
    ['F5', 1], ['F5', 1], ['F5', 1.5], ['F5', .5], ['F5', 1], ['E5', 1], ['E5', 1], ['E5', .5], ['E5', .5],
  ];
  const MELODY = [
    ...half1, ['E5', 1], ['D5', 1], ['D5', 1], ['E5', 1], ['D5', 2], ['G5', 2],
    ...half1, ['G5', 1], ['G5', 1], ['F5', 1], ['D5', 1], ['C5', 4],
  ];
  const BASS = ['C3', 'C3', 'C3', 'C3', 'F3', 'C3', 'D3', 'G3', 'C3', 'C3', 'C3', 'C3', 'F3', 'C3', 'G3', 'C3'];
  const FIFTH = { C3: 'G3', F3: 'C4', D3: 'A3', G3: 'D4' };

  function makeMusic() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    const ctx = new AC();
    const master = ctx.createGain(); master.gain.value = 0.45; master.connect(ctx.destination);
    const noise = ctx.createBuffer(1, ctx.sampleRate * 0.2, ctx.sampleRate);
    const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;

    function bell(f, t, len, vol = 0.22) {
      [[1, vol], [2.76, vol * 0.25], [5.4, vol * 0.08]].forEach(([mul, v]) => {
        const o = ctx.createOscillator(), g = ctx.createGain();
        o.type = 'sine'; o.frequency.value = f * mul;
        g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.006);
        g.gain.exponentialRampToValueAtTime(0.0001, t + Math.max(0.35, len * 1.6));
        o.connect(g).connect(master); o.start(t); o.stop(t + len * 1.6 + 0.4);
      });
    }
    function bass(f, t, len) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'triangle'; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.2, t + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + len);
      o.connect(g).connect(master); o.start(t); o.stop(t + len + 0.05);
    }
    function jingle(t, vol) {
      const s = ctx.createBufferSource(), hp = ctx.createBiquadFilter(), g = ctx.createGain();
      s.buffer = noise; hp.type = 'highpass'; hp.frequency.value = 6500;
      g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
      s.connect(hp).connect(g).connect(master); s.start(t); s.stop(t + 0.2);
    }
    function play(beat = 0.27) {
      const t0 = ctx.currentTime + 0.1;
      let t = t0;
      for (const [n, b] of MELODY) { bell(N[n], t, b * beat); t += b * beat; }
      BASS.forEach((root, m) => {
        const mt = t0 + m * 4 * beat;
        bass(N[root], mt, beat * 1.8); bass(N[FIFTH[root]], mt + 2 * beat, beat * 1.8);
        for (let k = 0; k < 4; k++) jingle(mt + k * beat, k % 2 ? 0.16 : 0.08);
      });
      return t - t0;
    }
    return {
      ctx, play,
      get running() { return ctx.state === 'running'; },
      resume() { return ctx.resume(); },
      setMuted(m) { master.gain.setTargetAtTime(m ? 0 : 0.45, ctx.currentTime, 0.05); },
      fadeOut() { master.gain.setTargetAtTime(0, ctx.currentTime, 0.5); setTimeout(() => ctx.close(), 3000); },
    };
  }

  // ---------------- artwork ----------------
  function reindeer(x, rudolph) {
    return `<g transform="translate(${x} 4)">
      <ellipse cx="20" cy="32" rx="17" ry="7"/>
      <path d="M31 28 L39 15 L45 17 L38 32 Z"/>
      <ellipse cx="45" cy="15" rx="7" ry="4.2"/>
      <path d="M41 12 L37 2 M39 6 L33 5 M44 11 L46 1 M45 5 L51 3" stroke="currentColor" stroke-width="1.8" fill="none" stroke-linecap="round"/>
      <g stroke="currentColor" stroke-width="2.8" stroke-linecap="round">
        <line x1="8" y1="35" x2="-1" y2="44"/><line x1="12" y1="37" x2="15" y2="47"/>
        <line x1="29" y1="36" x2="38" y2="44"/><line x1="33" y1="35" x2="43" y2="38"/>
      </g>
      <path d="M3 30 L-3 27 L2 33 Z"/>
      ${rudolph ? '<circle cx="52" cy="16" r="3" fill="#ff3b3b" filter="url(#noseGlow)"/>' : ''}
    </g>`;
  }
  function sleighSVG() {
    let trail = '';
    for (let i = 0; i < 46; i++) {
      const x = -200 + i * 4.3 + Math.random() * 3, y = 34 + Math.sin(i / 3) * 6 + (Math.random() - 0.5) * 8;
      trail += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${(0.6 + Math.random() * 1.6).toFixed(1)}" fill="#ffe28a" opacity="${(i / 46).toFixed(2)}"/>`;
    }
    return `<svg viewBox="-210 -16 520 74" fill="currentColor" stroke="rgba(255,236,180,.35)" stroke-width=".6">
      <defs><filter id="noseGlow" x="-3" y="-3" width="7" height="7"><feGaussianBlur stdDeviation="2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
      <g stroke="none">${trail}</g>
      <path d="M72 26 L280 26" stroke="currentColor" stroke-width="1" fill="none"/>
      <circle cx="18" cy="14" r="10"/>
      <circle cx="40" cy="16" r="11"/><circle cx="42" cy="2" r="6"/>
      <path d="M36 0 Q42 -10 52 -6 L54 -1 Z"/><circle cx="55" cy="-2" r="2.2"/>
      <path d="M0 30 Q2 18 14 20 L60 22 Q70 22 72 30 L74 40 Q40 44 8 42 Q0 40 0 30 Z"/>
      <path d="M-6 50 L76 50 Q86 50 86 42" stroke="currentColor" stroke-width="2.6" fill="none" stroke-linecap="round"/>
      <path d="M14 42 V50 M60 42 V50" stroke="currentColor" stroke-width="2"/>
      ${reindeer(108)}${reindeer(170)}${reindeer(232, true)}
    </svg>`;
  }
  function villageSVG() {
    const houses = [[90, 196, 70], [210, 205, 56], [470, 200, 80], [640, 210, 60], [880, 198, 74], [1030, 206, 58]]
      .map(([x, y, w]) => {
        const h = w * 0.7;
        return `<g>
          <rect x="${x}" y="${y - h}" width="${w}" height="${h}" fill="#142640"/>
          <path d="M${x - 8} ${y - h} L${x + w / 2} ${y - h - w * 0.5} L${x + w + 8} ${y - h} Z" fill="#0e1c31"/>
          <path d="M${x - 8} ${y - h} L${x + w / 2} ${y - h - w * 0.5} L${x + w + 8} ${y - h} L${x + w + 2} ${y - h + 5} L${x + w / 2} ${y - h - w * 0.5 + 7} L${x - 2} ${y - h + 5} Z" fill="#eef4ff"/>
          <rect x="${x + w * 0.18}" y="${y - h * 0.7}" width="${w * 0.22}" height="${h * 0.3}" fill="#ffd36b" class="win"/>
          <rect x="${x + w * 0.6}" y="${y - h * 0.7}" width="${w * 0.22}" height="${h * 0.3}" fill="#ffd36b" class="win"/>
        </g>`;
      }).join('');
    const pines = Array.from({ length: 22 }, (_, i) => {
      const x = 20 + i * 55 + (i % 3) * 9, s = 0.6 + ((i * 37) % 10) / 14, y = 168 - ((i * 13) % 20);
      return `<path d="M${x} ${y - 46 * s} L${x + 16 * s} ${y} L${x - 16 * s} ${y} Z" fill="#0d2236"/>`;
    }).join('');
    const bulbs = Array.from({ length: 16 }, (_, i) => {
      const t = i / 15, y = 110 + t * 150, spread = 8 + t * 64, x = 1110 + Math.sin(i * 1.9) * spread;
      const c = ['#ff4d5e', '#ffd34d', '#4dff8f', '#5ec8ff'][i % 4];
      return `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="4.5" fill="${c}" class="bulb" style="animation-delay:${(i * 0.23) % 1.5}s"/>`;
    }).join('');
    return `<svg class="intro-village" viewBox="0 0 1200 300" preserveAspectRatio="xMidYMax slice">
      <style>.win{filter:drop-shadow(0 0 6px #ffcf5a)} .bulb{animation:twinkle 1.5s infinite;filter:drop-shadow(0 0 5px currentColor)}</style>
      <path d="M0 170 Q 200 110 420 160 T 820 140 T 1200 150 V300 H0Z" fill="#132a49"/>
      ${pines}
      <path d="M0 214 Q 300 176 600 214 T 1200 204 V300 H0Z" fill="#dfe9fb"/>
      ${houses}
      <path d="M1110 90 L1185 270 L1035 270 Z" fill="#14532d"/>
      <path d="M1110 90 L1160 210 L1060 210 Z" fill="#1a6b3a"/>
      <rect x="1100" y="270" width="20" height="22" fill="#4a2c17"/>
      ${bulbs}
      <path d="M1110 72 l6 13 14 1 -11 9 4 14 -13 -8 -13 8 4 -14 -11 -9 14 -1 Z" fill="#ffd34d" style="filter:drop-shadow(0 0 10px #ffd34d)"/>
      <path d="M0 250 Q 300 228 600 252 T 1200 246 V300 H0Z" fill="#ffffff"/>
    </svg>`;
  }

  // ---------------- show ----------------
  window.playIntro = function ({ names = [], title = 'The Great Christmas Quiz', total = 0, hasVideo = false, isHost = false, onDone }) {
    const el = document.createElement('div');
    el.className = 'intro';
    document.body.appendChild(el);
    const timers = [];
    const at = (ms, fn) => timers.push(setTimeout(fn, ms));
    let finished = false, music = null, muted = false;

    function finish() {
      if (finished) return;
      finished = true;
      timers.forEach(clearTimeout);
      music?.fadeOut();
      el.style.transition = 'opacity .7s'; el.style.opacity = '0';
      setTimeout(() => el.remove(), 750);
      onDone?.();
    }

    const controls = document.createElement('div');
    controls.className = 'intro-controls';
    controls.innerHTML = `
      <button class="btn ghost" data-sound hidden>🔊 Tap for sound</button>
      <button class="btn ghost" data-mute>🔇 Mute</button>
      ${isHost ? '<button class="btn ghost" data-skip>Skip intro ⏭</button>' : ''}`;
    const soundBtn = controls.querySelector('[data-sound]');
    controls.querySelector('[data-skip]')?.addEventListener('click', finish);

    // ----- custom video -----
    if (hasVideo) {
      el.innerHTML = '<video src="/intro.mp4" playsinline preload="auto"></video>';
      el.appendChild(controls);
      const v = el.querySelector('video');
      controls.querySelector('[data-mute]').onclick = (e) => { v.muted = !v.muted; e.target.textContent = v.muted ? '🔊 Sound on' : '🔇 Mute'; };
      soundBtn.onclick = () => { v.muted = false; soundBtn.hidden = true; };
      v.onended = finish;
      v.onerror = () => { el.remove(); finished = true; window.playIntro({ names, title, total, hasVideo: false, isHost, onDone }); };
      v.play().catch(() => { v.muted = true; soundBtn.hidden = false; v.play().catch(() => {}); });
      return { stop: finish };
    }

    // ----- animated show -----
    const stars = Array.from({ length: 90 }, () =>
      `<i style="left:${Math.random() * 100}%;top:${Math.random() * 60}%;animation-delay:${Math.random() * 3}s;opacity:${0.3 + Math.random() * 0.7}"></i>`).join('');
    const welcome = `Welcome to ${title}!`;
    el.innerHTML = `
      <div class="intro-stars">${stars}</div>
      <div class="intro-moon"></div>
      <div class="intro-sleigh">${sleighSVG()}</div>
      ${villageSVG()}
      <div class="intro-names"></div>
      <div class="intro-title">
        <div class="hoho">Ho Ho Ho!</div>
        <div class="welcome gold" hidden></div>
        <div class="sub">${total ? `${total} festive questions · ` : ''}fastest fingers win the presents 🎁</div>
      </div>
      <div class="intro-count"></div>`;
    el.appendChild(controls);
    // Keep words together when the title wraps.
    const w = el.querySelector('.welcome');
    w.innerHTML = welcome.split(' ').map((word, wi, arr) => {
      const offset = arr.slice(0, wi).join(' ').length + (wi ? 1 : 0);
      return `<span style="display:inline-block;opacity:1;transform:none;animation:none;white-space:nowrap">${[...word].map((ch, ci) =>
        `<span style="animation-delay:${(offset + ci) * 45}ms">${esc(ch)}</span>`).join('')}</span>`;
    }).join(' ');

    music = makeMusic();
    if (music) {
      music.resume().finally(() => {
        if (finished) return;
        if (!music.running) soundBtn.hidden = false;
        music.play();
      });
    }
    soundBtn.onclick = () => { music?.resume(); soundBtn.hidden = true; };
    controls.querySelector('[data-mute]').onclick = (e) => {
      muted = !muted; music?.setMuted(muted); e.target.textContent = muted ? '🔊 Sound on' : '🔇 Mute';
    };

    const hoho = el.querySelector('.hoho'), titleBox = el.querySelector('.intro-title'), sub = el.querySelector('.sub');
    at(2300, () => hoho.animate([
      { opacity: 0, transform: 'scale(.4) rotate(-8deg)' }, { opacity: 1, transform: 'scale(1.1) rotate(3deg)', offset: .4 },
      { opacity: 1, transform: 'scale(1) rotate(0)', offset: .8 }, { opacity: 0, transform: 'scale(1.3)' },
    ], { duration: 2200, easing: 'ease-out', fill: 'forwards' }));
    at(4500, () => { hoho.hidden = true; w.hidden = false; titleBox.classList.add('go'); window.celebrate?.(60, 0.5); });
    at(6800, () => (sub.style.opacity = 1));

    at(9400, () => {
      titleBox.animate([{ opacity: 1 }, { opacity: 0, transform: 'translateY(-40%) scale(.9)' }], { duration: 600, fill: 'forwards' });
    });
    at(9900, () => {
      const box = el.querySelector('.intro-names');
      const shown = names.slice(0, 30);
      box.innerHTML = shown.map((n, i) => `
        <div class="hang" style="--len:${40 + ((i * 47) % 90)}px;animation-delay:${i * 140}ms, ${1100 + i * 140}ms">
          <span class="bauble o${i % 4}">${SYMBOLS[i % 4]}</span><span class="nm">${esc(n)}</span>
        </div>`).join('') + (names.length > 30 ? `<div class="hang" style="--len:60px"><span class="nm">+${names.length - 30} more elves</span></div>` : '');
      titleBox.getAnimations().forEach((a) => a.cancel());
      hoho.getAnimations().forEach((a) => a.cancel());
      w.hidden = true; sub.style.opacity = 0;
      hoho.hidden = false; hoho.style.opacity = 1; hoho.style.fontSize = 'clamp(2rem, 6vw, 4rem)';
      hoho.style.marginTop = '24vh';
      hoho.textContent = names.length === 1 ? `Merry Christmas, ${names[0]}!` : `Merry Christmas, all ${names.length} of you!`;
      hoho.animate([{ opacity: 0, transform: 'translateY(20px)' }, { opacity: 1, transform: 'none' }], { duration: 700, delay: 400, fill: 'backwards' });
    });

    const COUNT_AT = 14800;
    at(COUNT_AT - 400, () => titleBox.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 400, fill: 'forwards' }));
    [3, 2, 1].forEach((n, i) => at(COUNT_AT + i * 1000, () => {
      el.querySelector('.intro-count').innerHTML = `<span>${n}</span>`;
    }));
    at(COUNT_AT + 3000, finish);
    return { stop: finish };
  };
})();
