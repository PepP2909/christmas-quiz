// The Great Christmas Quiz — live quiz server. No dependencies: just run `node server.js`.
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const os = require('os');

const PORT = Number(process.env.PORT) || 3000;
const PUBLIC = path.join(__dirname, 'public');
const games = new Map(); // pin -> game

// ---------- helpers ----------
const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8', '.svg': 'image/svg+xml',
  '.png': 'image/png', '.ico': 'image/x-icon', '.json': 'application/json',
};

function sendJSON(res, status, obj) {
  res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' });
  res.end(JSON.stringify(obj));
}

function readBody(req) {
  return new Promise((resolve, reject) => {
    let data = '';
    req.on('data', (c) => {
      data += c;
      if (data.length > 2e6) { reject(new Error('Body too large')); req.destroy(); }
    });
    req.on('end', () => {
      try { resolve(data ? JSON.parse(data) : {}); } catch { reject(new Error('Invalid JSON')); }
    });
  });
}

function newPin() {
  let pin;
  do { pin = String(Math.floor(100000 + Math.random() * 900000)); } while (games.has(pin));
  return pin;
}

const id = () => crypto.randomBytes(9).toString('base64url');
const clean = (s, max) => String(s ?? '').replace(/\s+/g, ' ').trim().slice(0, max);

function lanUrls() {
  const out = [];
  for (const list of Object.values(os.networkInterfaces())) {
    for (const n of list || []) {
      if (n.family === 'IPv4' && !n.internal) out.push(`http://${n.address}:${PORT}`);
    }
  }
  return out;
}

// ---------- quiz validation ----------
function sanitizeQuiz(q) {
  if (!q || typeof q !== 'object') throw new Error('Missing quiz');
  const title = clean(q.title, 120) || 'Untitled quiz';
  const questions = (Array.isArray(q.questions) ? q.questions : []).slice(0, 100).map((qq) => {
    const answers = (Array.isArray(qq.answers) ? qq.answers : []).slice(0, 4)
      .map((a) => ({ text: clean(a.text, 120), correct: !!a.correct }))
      .filter((a) => a.text);
    const time = Math.min(240, Math.max(5, Number(qq.time) || 20));
    return {
      text: clean(qq.text, 300),
      answers,
      time,
      double: !!qq.double,
      image: /^(https?:\/\/|\/)/i.test(qq.image || '') ? String(qq.image).slice(0, 500) : '',
    };
  }).filter((qq) => qq.text && qq.answers.length >= 2 && qq.answers.some((a) => a.correct));
  if (!questions.length) throw new Error('The quiz needs at least one complete question (text, 2+ answers, a correct answer).');
  return { title, questions };
}

const QUIZ = sanitizeQuiz(require('./quiz.js'));
const INTRO_FALLBACK_MS = 5 * 60 * 1000; // the host normally ends the intro when it finishes playing
const hasVideo = () => fs.existsSync(path.join(PUBLIC, 'intro.mp4'));

// ---------- game logic ----------
function createGame(quiz) {
  const game = {
    pin: newPin(),
    hostKey: id(),
    quiz,
    players: new Map(),
    state: 'lobby', // lobby | intro | question | reveal | leaderboard | end
    introStartedAt: 0,
    qIndex: -1,
    qStartedAt: 0,
    qEndsAt: 0,
    answers: new Map(), // pid -> { choice, ms, correct, points }
    hostStreams: new Set(),
    timer: null,
    touched: Date.now(),
  };
  games.set(game.pin, game);
  return game;
}

function currentQ(game) { return game.quiz.questions[game.qIndex]; }

function ranked(game) {
  return [...game.players.values()].sort((a, b) => b.score - a.score || a.joinedAt - b.joinedAt);
}

function startIntro(game) {
  clearTimeout(game.timer);
  game.state = 'intro';
  game.introStartedAt = Date.now();
  game.timer = setTimeout(() => startQuestion(game, 0), INTRO_FALLBACK_MS);
  broadcast(game);
}

function startQuestion(game, index) {
  clearTimeout(game.timer);
  game.qIndex = index;
  game.state = 'question';
  game.answers = new Map();
  const q = currentQ(game);
  game.qStartedAt = Date.now();
  game.qEndsAt = game.qStartedAt + q.time * 1000;
  game.timer = setTimeout(() => reveal(game), q.time * 1000 + 300);
  broadcast(game);
}

function reveal(game) {
  if (game.state !== 'question') return;
  clearTimeout(game.timer);
  game.state = 'reveal';
  // Players who did not answer lose their streak.
  for (const p of game.players.values()) {
    const a = game.answers.get(p.id);
    if (!a) { p.streak = 0; p.lastGain = 0; p.lastCorrect = false; }
  }
  broadcast(game);
}

function submitAnswer(game, pid, choice) {
  if (game.state !== 'question') throw new Error('Not accepting answers right now');
  const p = game.players.get(pid);
  if (!p) throw new Error('Unknown player');
  if (game.answers.has(pid)) throw new Error('Already answered');
  const q = currentQ(game);
  choice = Number(choice);
  if (!Number.isInteger(choice) || choice < 0 || choice >= q.answers.length) throw new Error('Bad choice');
  const ms = Math.min(Date.now() - game.qStartedAt, q.time * 1000);
  const correct = q.answers[choice].correct;
  let points = 0;
  if (correct) {
    p.streak += 1;
    const speed = 1 - ms / (q.time * 1000) / 2; // 1.0 .. 0.5
    const streakBonus = Math.min(500, Math.max(0, p.streak - 1) * 100);
    points = Math.round(1000 * speed) + streakBonus;
    if (q.double) points *= 2;
  } else {
    p.streak = 0;
  }
  p.score += points;
  p.lastGain = points;
  p.lastCorrect = correct;
  game.answers.set(pid, { choice, ms, correct, points });
  game.touched = Date.now();
  const active = [...game.players.values()].filter((pl) => pl.streams.size > 0);
  const allIn = active.length > 0 && active.every((pl) => game.answers.has(pl.id));
  if (allIn) reveal(game);
  else broadcast(game);
}

// ---------- views ----------
function publicQuestion(q, withCorrect) {
  return {
    text: q.text,
    image: q.image,
    time: q.time,
    double: q.double,
    answers: q.answers.map((a) => (withCorrect ? { text: a.text, correct: a.correct } : { text: a.text })),
  };
}

function hostView(game) {
  const q = currentQ(game);
  const view = {
    role: 'host',
    pin: game.pin,
    title: game.quiz.title,
    state: game.state,
    qIndex: game.qIndex,
    total: game.quiz.questions.length,
    players: [...game.players.values()].map((p) => ({ id: p.id, name: p.name, online: p.streams.size > 0 })),
    lanUrls: lanUrls(),
  };
  if (game.state === 'intro') Object.assign(view, introInfo(game));
  if (q && (game.state === 'question' || game.state === 'reveal')) {
    view.question = publicQuestion(q, game.state === 'reveal');
    view.remainingMs = Math.max(0, game.qEndsAt - Date.now());
    view.answered = game.answers.size;
  }
  if (game.state === 'reveal') {
    const dist = q.answers.map(() => 0);
    for (const a of game.answers.values()) dist[a.choice]++;
    view.distribution = dist;
    view.correctCount = [...game.answers.values()].filter((a) => a.correct).length;
  }
  if (game.state === 'leaderboard' || game.state === 'end') {
    view.leaderboard = ranked(game).slice(0, game.state === 'end' ? 10 : 5)
      .map((p) => ({ name: p.name, score: p.score, streak: p.streak }));
  }
  return view;
}

function playerView(game, p) {
  const q = currentQ(game);
  const list = ranked(game);
  const rank = list.indexOf(p) + 1;
  const view = {
    role: 'player',
    pin: game.pin,
    title: game.quiz.title,
    state: game.state,
    name: p.name,
    score: p.score,
    rank,
    playerCount: list.length,
    qIndex: game.qIndex,
    total: game.quiz.questions.length,
  };
  if (game.state === 'intro') Object.assign(view, introInfo(game));
  if (q && (game.state === 'question' || game.state === 'reveal')) {
    view.question = publicQuestion(q, game.state === 'reveal');
    view.remainingMs = Math.max(0, game.qEndsAt - Date.now());
    const a = game.answers.get(p.id);
    view.myChoice = a ? a.choice : null;
  }
  if (game.state === 'reveal') {
    view.result = { correct: !!p.lastCorrect, points: p.lastGain || 0, streak: p.streak };
  }
  if (game.state === 'leaderboard' || game.state === 'end') {
    const ahead = rank > 1 ? list[rank - 2] : null;
    view.ahead = ahead ? { name: ahead.name, gap: ahead.score - p.score } : null;
  }
  if (game.state === 'end') {
    view.podium = list.slice(0, 3).map((pl) => ({ name: pl.name, score: pl.score }));
  }
  return view;
}

function introInfo(game) {
  return {
    introElapsedMs: Date.now() - game.introStartedAt,
    playerNames: [...game.players.values()].map((p) => p.name),
    hasVideo: hasVideo(),
  };
}

function send(stream, obj) {
  try { stream.write(`data: ${JSON.stringify(obj)}\n\n`); } catch { /* closed */ }
}

function broadcast(game) {
  game.touched = Date.now();
  const hv = hostView(game);
  for (const s of game.hostStreams) send(s, hv);
  for (const p of game.players.values()) {
    if (p.streams.size === 0) continue;
    const pv = playerView(game, p);
    for (const s of p.streams) send(s, pv);
  }
}

function endGameForEveryone(game, reason) {
  clearTimeout(game.timer);
  const msg = { closed: true, reason };
  for (const s of game.hostStreams) { send(s, msg); s.end(); }
  for (const p of game.players.values()) for (const s of p.streams) { send(s, msg); s.end(); }
  games.delete(game.pin);
}

// ---------- API ----------
async function api(req, res, url) {
  const route = `${req.method} ${url.pathname}`;

  if (route === 'GET /api/info') {
    return sendJSON(res, 200, { lanUrls: lanUrls(), title: QUIZ.title, questions: QUIZ.questions.length, hasVideo: hasVideo() });
  }

  if (route === 'POST /api/games') {
    const game = createGame(QUIZ);
    return sendJSON(res, 200, { pin: game.pin, hostKey: game.hostKey });
  }

  if (route === 'GET /api/check') {
    const game = games.get(url.searchParams.get('pin'));
    if (!game) return sendJSON(res, 404, { error: 'No game with that PIN' });
    return sendJSON(res, 200, { ok: true, title: game.quiz.title, state: game.state });
  }

  if (route === 'POST /api/join') {
    const body = await readBody(req);
    const game = games.get(clean(body.pin, 6));
    if (!game) return sendJSON(res, 404, { error: 'No game with that PIN' });
    if (game.state === 'end') return sendJSON(res, 400, { error: 'That game has finished' });
    const name = clean(body.name, 20);
    if (!name) return sendJSON(res, 400, { error: 'Pick a nickname' });
    if (game.players.size >= 200) return sendJSON(res, 400, { error: 'This game is full' });
    const taken = [...game.players.values()].some((p) => p.name.toLowerCase() === name.toLowerCase());
    if (taken) return sendJSON(res, 400, { error: 'That nickname is taken in this game' });
    const p = { id: id(), name, score: 0, streak: 0, streams: new Set(), joinedAt: Date.now() };
    game.players.set(p.id, p);
    broadcast(game);
    return sendJSON(res, 200, { pid: p.id, pin: game.pin });
  }

  if (route === 'POST /api/answer') {
    const body = await readBody(req);
    const game = games.get(String(body.pin));
    if (!game) return sendJSON(res, 404, { error: 'Game not found' });
    submitAnswer(game, String(body.pid), body.choice);
    return sendJSON(res, 200, { ok: true });
  }

  if (route === 'POST /api/host') {
    const body = await readBody(req);
    const game = games.get(String(body.pin));
    if (!game) return sendJSON(res, 404, { error: 'Game not found' });
    if (body.key !== game.hostKey) return sendJSON(res, 403, { error: 'Not the host' });
    switch (body.action) {
      case 'start':
        if (game.state !== 'lobby') break;
        if (game.players.size === 0) return sendJSON(res, 400, { error: 'Wait for at least one player' });
        startIntro(game);
        break;
      case 'introDone':
        if (game.state === 'intro') startQuestion(game, 0);
        break;
      case 'skip':
        if (game.state === 'intro') startQuestion(game, 0);
        else reveal(game);
        break;
      case 'next':
        if (game.state === 'reveal') { game.state = 'leaderboard'; broadcast(game); }
        else if (game.state === 'leaderboard') {
          if (game.qIndex + 1 < game.quiz.questions.length) startQuestion(game, game.qIndex + 1);
          else { game.state = 'end'; broadcast(game); }
        }
        break;
      case 'finish': clearTimeout(game.timer); game.state = 'end'; broadcast(game); break;
      case 'kick': {
        const p = game.players.get(String(body.pid));
        if (p) {
          for (const s of p.streams) { send(s, { closed: true, reason: 'You were removed by the host.' }); s.end(); }
          game.players.delete(p.id);
          broadcast(game);
        }
        break;
      }
      case 'close': endGameForEveryone(game, 'The host closed the game.'); break;
      default: return sendJSON(res, 400, { error: 'Unknown action' });
    }
    return sendJSON(res, 200, { ok: true });
  }

  if (route === 'GET /api/events') {
    const game = games.get(url.searchParams.get('pin'));
    const role = url.searchParams.get('role');
    if (!game) return sendJSON(res, 404, { error: 'Game not found' });
    let player = null;
    if (role === 'host') {
      if (url.searchParams.get('key') !== game.hostKey) return sendJSON(res, 403, { error: 'Not the host' });
    } else {
      player = game.players.get(url.searchParams.get('pid'));
      if (!player) return sendJSON(res, 404, { error: 'Player not found' });
    }
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    });
    res.write('retry: 2000\n\n');
    const ping = setInterval(() => { try { res.write(': ping\n\n'); } catch {} }, 20000);
    if (player) { player.streams.add(res); } else { game.hostStreams.add(res); }
    broadcast(game);
    req.on('close', () => {
      clearInterval(ping);
      if (player) player.streams.delete(res); else game.hostStreams.delete(res);
      if (games.has(game.pin)) broadcast(game);
    });
    return;
  }

  sendJSON(res, 404, { error: 'Not found' });
}

// ---------- static files ----------
const PAGES = { '/': 'index.html', '/host': 'host.html' };
MIME['.mp4'] = 'video/mp4';
MIME['.webm'] = 'video/webm';

function serveStatic(req, res, url) {
  let rel = PAGES[url.pathname] || url.pathname;
  const file = path.normalize(path.join(PUBLIC, rel));
  if (!file.startsWith(PUBLIC)) { res.writeHead(403); return res.end(); }
  fs.stat(file, (err, st) => {
    if (err || !st.isFile()) { res.writeHead(404, { 'Content-Type': 'text/plain' }); return res.end('Not found'); }
    const type = MIME[path.extname(file)] || 'application/octet-stream';
    const range = /^bytes=(\d*)-(\d*)$/.exec(req.headers.range || '');
    if (range) {
      // Partial content — needed for video playback on phones.
      let start = range[1] ? Number(range[1]) : st.size - Number(range[2]);
      let end = range[1] && range[2] ? Number(range[2]) : st.size - 1;
      start = Math.max(0, start); end = Math.min(end, st.size - 1);
      if (start > end) { res.writeHead(416, { 'Content-Range': `bytes */${st.size}` }); return res.end(); }
      res.writeHead(206, {
        'Content-Type': type, 'Accept-Ranges': 'bytes',
        'Content-Range': `bytes ${start}-${end}/${st.size}`, 'Content-Length': end - start + 1,
      });
      return fs.createReadStream(file, { start, end }).pipe(res);
    }
    res.writeHead(200, { 'Content-Type': type, 'Content-Length': st.size, 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-cache' });
    if (req.method === 'HEAD') return res.end();
    fs.createReadStream(file).pipe(res);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://x');
  try {
    if (url.pathname.startsWith('/api/')) await api(req, res, url);
    else serveStatic(req, res, url);
  } catch (e) {
    if (!res.headersSent) sendJSON(res, 400, { error: e.message || 'Something went wrong' });
  }
});

// Remove games nobody has touched for 3 hours.
setInterval(() => {
  const cutoff = Date.now() - 3 * 60 * 60 * 1000;
  for (const g of games.values()) if (g.touched < cutoff) endGameForEveryone(g, 'This game expired.');
}, 10 * 60 * 1000);

server.listen(PORT, '0.0.0.0', () => {
  console.log(`\n  ${QUIZ.title} is running! (${QUIZ.questions.length} questions)`);
  console.log(`  On this computer:  http://localhost:${PORT}`);
  for (const u of lanUrls()) console.log(`  On your network:   ${u}`);
  console.log(`\n  Host the game at /host — players join at the home page.\n`);
});
