'use strict';
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const wait = ms => new Promise(r => setTimeout(r, ms));

/* ---------- Sound, generated in the browser ---------- */
let audio, sfxOn = true, musicTimer;
function tone(freq, delay = 0, len = .4, vol = .08) {
  audio = audio || new (window.AudioContext || window.webkitAudioContext)();
  audio.resume();
  const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime + delay;
  o.frequency.value = freq;
  g.gain.setValueAtTime(vol, t);
  g.gain.exponentialRampToValueAtTime(.001, t + len);
  o.connect(g).connect(audio.destination);
  o.start(t); o.stop(t + len);
}
/* Replace with a real sound file here if you like */
const chime = (notes = [660, 880, 1320]) => sfxOn && notes.forEach((f, i) => tone(f, i * .12));

$('#sfx').onclick = e => {
  sfxOn = !sfxOn;
  e.target.textContent = sfxOn ? '🔔 On' : '🔔 Off';
  e.target.setAttribute('aria-pressed', sfxOn);
};
$('#music').onclick = e => {
  if (musicTimer) { clearInterval(musicTimer); musicTimer = null; }
  else {
    const tune = [523, 659, 784, 659, 880, 784, 659, 587, 523, 698, 880, 698, 784, 659, 587, 523];
    let i = 0;
    const play = () => tone(tune[i++ % tune.length], 0, 1.2, .05);
    play(); musicTimer = setInterval(play, 480);
  }
  e.target.textContent = musicTimer ? '🎵 On' : '🎵 Off';
  e.target.setAttribute('aria-pressed', !!musicTimer);
};

/* ---------- Snow and confetti ---------- */
const cv = $('#sky'), cx = cv.getContext('2d');
let bits = [];
const size = () => { cv.width = innerWidth; cv.height = innerHeight; };
addEventListener('resize', size); size();
const snow = Array.from({ length: 80 }, () => ({ x: Math.random(), y: Math.random(), r: Math.random() * 2 + .6, v: Math.random() * .0012 + .0005 }));
function burst(list = ['✨', '⭐', '❤️'], n = 40) {
  for (let i = 0; i < n; i++) bits.push({ x: cv.width / 2, y: cv.height / 2, vx: Math.random() * 12 - 6, vy: Math.random() * -12 - 2, c: list[i % list.length], life: 110 });
}
function draw(t) {
  cx.clearRect(0, 0, cv.width, cv.height);
  cx.fillStyle = '#ffffffcc';
  snow.forEach(s => {
    s.y = (s.y + s.v) % 1;
    cx.beginPath();
    cx.arc(s.x * cv.width + Math.sin(t / 900 + s.r * 9) * 12, s.y * cv.height, s.r, 0, 7);
    cx.fill();
  });
  cx.font = '20px serif';
  bits = bits.filter(b => --b.life > 0);
  bits.forEach(b => { b.x += b.vx; b.y += b.vy; b.vy += .25; cx.fillText(b.c, b.x, b.y); });
  requestAnimationFrame(draw);
}
requestAnimationFrame(draw);

/* ---------- Progress and helpers ---------- */
let done = 0, timer, visit = 0, toastTimer;
try { done = +localStorage.getItem('lemo-progress-three') || 0; } catch (e) {}
const save = () => { try { localStorage.setItem('lemo-progress-three', done); } catch (e) {} };
const view = $('#view');
const shuffle = a => [...a].sort(() => Math.random() - .5);
function toast(msg) {
  $('#toast').textContent = msg; $('#toast').classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $('#toast').classList.remove('show'), 3500);
}
function el(tag, text, click, cls, parent = view) {
  const e = document.createElement(tag);
  e.textContent = text; e.dir = 'auto';
  if (click) e.onclick = click;
  if (cls) e.className = cls;
  parent.append(e); return e;
}
/* Clears the stage and starts a new screen */
function screen(title, intro) {
  clearInterval(timer); visit++;
  view.innerHTML = ''; $('#stage').scrollTop = 0;
  $$('.screen').forEach(s => s.classList.toggle('on', s.id === 'stage'));
  $('#mapBtn').hidden = $('#count').hidden = false;
  $('#count').textContent = `⭐ ${done}/3`;
  el('h2', title); if (intro) el('p', intro);
}
/* Runs later only if she is still on the same screen */
const later = (fn, ms = 900) => { const v = visit; setTimeout(() => v === visit && fn(), ms); };
const shake = b => { b.classList.remove('wrong'); void b.offsetWidth; b.classList.add('wrong'); chime([200]); };

/* ---------- The journey: each chapter gives one secret word ---------- */
const CHAPTERS = [
  ['🌲 Memory Forest', 'You are', forest], ['🏔️ Timeline Mountain', 'my first and last', mountain], ['🎁 Gift Factory', 'love', factory]
];
function map() {
  screen('Your adventure map', 'Three stars, three secrets. Remember every word.');
  CHAPTERS.forEach(([name, word, open], i) => {
    el('button', i < done ? `${name}  ⭐ “${word}”` : i === done ? name : `🔒 ${name}`,
      () => i <= done ? open() : toast('Finish the chapter before this one ✨'), 'stop' + (i > done ? ' locked' : ''));
  });
  if (done === 3) el('button', 'Read my letter again', letter, 'gold');
}
function win(i) {
  done = Math.max(done, i + 1); save();
  screen('⭐ Star unlocked', 'Your secret word is');
  el('h1', CHAPTERS[i][1]); burst(); chime([523, 659, 784, 1047]);
  el('button', 'Continue the journey', map, 'gold');
}

/* Question list with a hint after two mistakes */
function quiz(title, list, end, n = 0) {
  const [q, options, hint] = list[n];          /* the first option is the right one */
  screen(title, `Question ${n + 1} of ${list.length}`); el('p', q);
  let misses = 0;
  shuffle(options).forEach(o => {
    const b = el('button', o, () => {
      if (o !== options[0]) { shake(b); return toast(++misses > 1 ? 'Hint: ' + hint : 'Not that one… think again ❤️'); }
      view.querySelectorAll('button').forEach(x => x.disabled = true);
      b.classList.add('right'); chime();
      later(() => n + 1 < list.length ? quiz(title, list, end, n + 1) : end());
    });
  });
}
/* 1: find the star, then three questions */
function forest() {
  screen('🌲 Memory Forest', 'One tree hides the star. Each wrong tree tells you how close you are.');
  const grid = el('div', '', null, 'grid'), lucky = Math.random() * 9 | 0;
  grid.style.gridTemplateColumns = 'repeat(3,1fr)';
  for (let i = 0; i < 9; i++) {
    const b = el('button', '🌲', () => {
      if (i !== lucky) {
        const d = Math.max(Math.abs(i % 3 - lucky % 3), Math.abs((i / 3 | 0) - (lucky / 3 | 0)));
        b.textContent = d === 1 ? '🔥' : '❄️';
        return toast(d === 1 ? 'Very warm!' : 'Cold…');
      }
      b.textContent = '⭐'; chime();
      later(() => quiz('🌲 Memory Forest', [
        ['When did Ahmed and Lamar first talk?', ['9/7', '9/8', '10/7', '7/9'], 'It is one day before the first “I love you”.'],
        ['When did Ahmed first say “I love you”?', ['9/8', '9/7', '10/8', '8/9'], 'The very next day after you first talked.'],
      ], () => win(0)));
    }, '', grid);
  }
}
/* 3: put the story in order */
function mountain() {
  screen('🏔️ Timeline Mountain', 'Climb by tapping your moments from oldest to newest. One slip and you slide down.');
  const order = ['Our first talk', 'Ahmed says “I love you”', 'Lamar says it back', 'Opening this Christmas gift'];
  let step = 0;
  shuffle(order).forEach(t => {
    const b = el('button', t, () => {
      if (t !== order[step]) {
        shake(b); step = 0; toast('You slid down! Think about how it all began.');
        return view.querySelectorAll('button').forEach(x => { x.disabled = false; x.classList.remove('right'); });
      }
      b.disabled = true; b.classList.add('right'); chime();
      if (++step === order.length) later(() => win(1));
    }, 'step');
  });
}
/* 7: secret sentence, then the date lock, then the gift */
function factory() {
  screen('🎁 Gift Factory', 'Build the secret sentence from your words. The last one is waiting inside.');
  const words = CHAPTERS.map(c => c[1]), line = el('h1', '…');
  let step = 0;
  shuffle(words).forEach(w => {
    const b = el('button', w, () => {
      if (w !== words[step]) return shake(b);
      b.hidden = true; line.textContent = words.slice(0, ++step).join(' '); chime();
      if (step === 3) later(lock);
    });
  });
}
function lock() {
  screen('🔐 The last lock', 'Write two dates as one number, with no slashes: the day we first talked, then the day I first said “I love you”.');
  const input = el('input', ''); input.inputMode = 'numeric'; input.setAttribute('aria-label', 'Code');
  el('button', 'Open', () => {
    if (input.value.replace(/\D/g, '') !== '9798') { shake(input); return toast('Month then day, like 9/7 → 97'); }
    done = 3; save(); burst(['❤️', '🎉', '✨'], 100); chime([523, 659, 784, 1047, 1319]); cake();
  }, 'gold');
}
function cake() {
  screen('🎂 One wish first', 'I wished I was with you on your birthday. So here is your cake. Make a wish and tap each candle.');
  let lit = 5;
  const row = el('div', '', null, 'row');
  for (let i = 0; i < 5; i++) {
    const c = el('button', '🕯️', () => { c.textContent = '💨'; c.disabled = true; chime([900]); if (!--lit) { burst(['❤️', '✨'], 80); later(letter, 1500); } }, '', row);
  }
  el('h1', '🎂');
}
/* ---------- The letter, with their own words ---------- */
function letter() {
  screen('Dear Lamar, my Lemo ❤️');
  const paper = el('div', '', null, 'paper');
  ['انتى جيتى فى اكتر فتره كنت تايه فيها',
   'You came when I felt most lost, and you changed everything.',
   'وإنتى من الناس القليلة اللي بعرف أكون معاها على طبيعتي',
   'You are my best friend, the one I can talk to for hours without getting bored.',
   'كل سنة وانتي حبيبتي وروحي وأجمل صدفة حصلتلي',
   'Merry Christmas 🎄  Love, Ahmed'].forEach(t => el('p', t, null, '', paper));
  el('button', 'What you once told me', () => {
    screen('Your words, kept safe');
    const p = el('div', '', null, 'paper');
    ['enta sotak 7nyn awi', 'wana bklmk eni bklm nfsi 7rfyn', 'a7la karar 5dto eni Akon m3k', 'mhma 7sl ana dymn h5tark w hkon m3k'].forEach(t => el('p', t, null, '', p));
    el('button', 'Back to my letter', letter, 'gold');
  }, 'gold');
  el('button', 'Start the story again', () => { done = 0; save(); map(); });
}

/* ---------- Opening and door ---------- */
(async () => {
  for (let p = 0; p <= 100; p += 2) { $('.bar i').style.width = p + '%'; $('#pct').textContent = p + '%'; await wait(45); }
  $('#loader').hidden = true; $('#reveal').hidden = false; $('#resume').hidden = !done;
})();
$('#openBtn').onclick = async e => {
  e.target.disabled = true;
  const door = $('#door');
  door.classList.add('show'); chime([392, 523, 659]);
  await wait(700); door.classList.add('open');
  await wait(1900); door.classList.add('enter');
  await wait(1200);
  screen('Ho ho ho, Lemo 🎅', 'I prepared something special for you, Lamar… but your gift is locked behind three magical stars.');
  el('button', 'Start the adventure ✨', map, 'gold');
  door.classList.remove('show');
  await wait(600); door.classList.remove('open', 'enter'); e.target.disabled = false;
};
$('#resume').onclick = map;
$('#mapBtn').onclick = map;
let moonTaps = 0;
$('#moon').onclick = () => { if (++moonTaps % 3 === 0) { burst(['❤️']); toast('Secret: you get more beautiful in my eyes every day.'); } };

