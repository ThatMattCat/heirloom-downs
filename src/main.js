import { World } from './view.js';
import { makeRace, ride, finishRace } from './race-record.js';
import { verifySteps, maxSaveBytes } from './verification.js';
import { stickInput } from './stick.js';
import { Sounds } from './sounds.js';
import { paths } from './icons.js';
import { T, talents, talentIds, known } from './talents.js';
import * as G from './career.js';
import { familyRecords, gradeEvidence } from './family.js';
import { familyView, escapeText, date, gradeLabel, profileOrigin } from './family-ui.js';
import { archiveIndex, archiveView, pricing, recordLinks } from './archive-ui.js';
const { money, rank, mean, courses, clockTime, clamp, stats, coats, seasons, studs, silks } = G;
const $ = (sel) => document.querySelector(sel),
  game = $('#game'),
  overlay = $('#overlay'),
  canvas = $('#world'),
  toast = $('#toast'),
  boot = $('#boot');
const audio = new Sounds();
let groomSpots = [],
  S = G.load(),
  world,
  mode = 'home',
  page = '',
  activeRace = null,
  training = null,
  selectedCourse = S?.selected,
  dam,
  sire,
  confirmData,
  toastTimer,
  last = 0,
  busy = false;
const h = () => S?.horses.find((x) => x.id === S.active),
  all = () => [...S.horses, ...studs],
  find = (id) => all().find((a) => a.id === +id),
  ready = (x) => x.available <= S.week;
const svg = (name, n = 20, w = 1.8) =>
  `<svg aria-hidden="true" width="${n}" height="${n}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round">${paths[name] || paths.Sparkles}</svg>`;
const logo = `<svg viewBox="0 0 58 62" fill="currentColor" aria-hidden="true"><path d="M27 3 30 9C41 10 49 22 47 32S38 49 28 52Q24 43 30 36C34 32 35 29 34 23Q31 30 21 31L15 37Q6 37 9 28L17 18 19 12 17 4 25 9Z"/><path d="M26 12C38 10 47 24 41 35Q39 39 35 42Q47 23 26 12M16 30 11 32Q12 28 16 30M22 17 27 16Q25 20 22 17" fill="#0a2421"/><path d="M6 22Q1 48 28 58Q52 51 54 26" fill="none" stroke="currentColor" stroke-width="1.7"/><path d="M7 35Q1 31 2 26Q7 29 7 35M10 43Q3 42 2 36Q9 37 10 43M17 51Q8 51 6 46Q14 46 17 51M25 56Q17 59 13 54Q19 52 25 56M33 56Q41 59 45 54Q39 52 33 56M41 51Q50 51 52 46Q44 46 41 51M48 43Q55 42 56 36Q49 37 48 43M51 35Q57 31 56 26Q51 29 51 35"/></svg>`;
const flag = `<svg aria-hidden="true" width="24" height="24" viewBox="0 0 24 24" fill="currentColor"><path d="M3 3h2v18H3zM6 3h5v4H6zm5 4h5v4h-5zm5-4h5v4h-5zM6 11h5v4H6zm10 0h5v4h-5z"/><path d="M4 3h17v12H4" fill="none" stroke="currentColor" stroke-width="1.3"/></svg>`;
const coin = (v = '') => `<i class="coin"></i>${v !== '' ? money(v) : ''}`;
const ic = (key, icon, text, cls = 'icon', size = 20) =>
  `<button data-go="${key}" class="${cls}" title="${text}" aria-label="${text}">${svg(icon, size)}</button>`;
const btn = (key, text, icon = '', cls = '', disabled = false) =>
  `<button class="btn ${cls}" data-go="${key}" ${disabled ? 'disabled' : ''}>${icon ? svg(icon, 18) : ''}${text}</button>`;
const arrow = () => svg('ChevronRight', 18);
function portrait(x) {
  try {
    return `<img class="portrait" alt="" src="${world.portrait(x)}">`;
  } catch {
    return `<span class="tint">${svg('BookOpen')}</span>`;
  }
}
const tag = (v) => `<span class="tag">${v}</span>`;
const nums = (x) => String(x).padStart(2, '0');
const labels = ['Speed', 'Stamina', 'Power', 'Agility'],
  statIcons = ['Gauge', 'Wind', 'Flame', 'Feather'];
const developmentPercent = (progress) => Math.floor(100 * progress + 1e-8) + '%';
const breedingTarget = developmentPercent(G.developmentTarget);
const timing = (w = S.week) =>
  `${seasons[Math.floor(w / 6) % 4]} · Year ${1 + Math.floor(w / 24)} · Week ${(w % 24) + 1}`;
const age = (x) => (ready(x) ? G.age(S, x) + ' yr' : 'Foal');
let heavy = false,
  weekView = 0;
const status = (x) => (G.retired(S, x) ? 'Retired' : G.form(x));
const strength = (x, id) => (known(x, id) || studs.includes(x) ? talents[id][0] : 'Undiscovered');
const talentHint = (x, id) => talents[id][known(x, id) ? 1 : 2];
const talentNotes = (x) =>
  talentIds(x)
    .map((id, i) =>
      info('Sparkles', (i ? 'Secondary' : 'Primary') + ' · ' + strength(x, id), talentHint(x, id)),
    )
    .join('') + (x.legend ? info('Crown', ...talents[T.crown]) : '');
function migration() {
  if (!S.fromEstate) return;
  const legacy = S.migrated;
  delete S.fromEstate;
  delete S.migrated;
  G.store(S);
  panel(
    'migration',
    'Your stable returns',
    'Career upgrade',
    box(
      `<p>Your original save stays separate. Your horses, funds and buildings carry over.</p>
      <p>Horses now retire at seven, or eight for Enduring horses. ${legacy ? 'Legacy training now fits earned potential. Older horses get at least 12 weeks before retirement.' : 'Active horses near retirement keep at least 12 weeks or their remaining time under the old rules, whichever is shorter.'} Check each horse’s profile for its remaining weeks.</p>
      <p>Training the same horse more than twice in six weeks now slows gains above two points per drill.</p>`,
    ),
    { foot: btn('close', 'Meet the stable', 'ArrowRight', 'primary') },
  );
}
function retirementNotice(x) {
  if (G.retired(S, x)) return 'Retired · Breeding only';
  const left = G.left(S, x);
  return left <= 6
    ? left + ' week' + (left === 1 ? '' : 's') + ' left to race'
    : G.phase(S, x) + ' · ' + x.curve + ' development';
}
const clean = (s) =>
  s
    .trim()
    .replace(/[^a-zA-Z0-9 '-]/g, '')
    .replace(/ +/g, ' ')
    .slice(0, 18);
const pageEl = () => $('.screen');
function pop(message, icon = 'Check', duration = 2850) {
  clearTimeout(toastTimer);
  toast.innerHTML = svg(icon, 18) + message;
  toast.className = 'show';
  toastTimer = setTimeout(() => (toast.className = ''), duration);
}
function save(message = '', icon) {
  const earned = G.awardMilestones(S);
  if (!G.store(S)) {
    pop('Local saves unavailable. Export your progress in Settings.', 'CircleAlert', 4800);
    return;
  }
  if (earned.length) pop(earned.join(' · ') + '   +' + earned.length * 250, 'Award', 4000);
  else if (message) pop(message, icon);
}
let opener, family;
function close(keepRecords = false) {
  if (!keepRecords) family = archive = null;
  overlay.innerHTML = '';
  game.inert = false;
  opener?.focus({ preventScroll: true });
  opener = null;
  page = '';
  training = null;
}
function panel(key, title, sub, html, opts = {}) {
  if (!['results', 'born', 'trained'].includes(key)) toast.className = '';
  if (!page && game.contains(document.activeElement)) opener = document.activeElement;
  page = key;
  game.inert = ['records', 'family', 'profile', 'breed', 'estate', 'archive-review', 'checking', 'confirm'].includes(key);
  const { size = '', back = 'close', foot = '', solid = false } = opts;
  overlay.innerHTML = `<div class="screen ${solid ? 'solid' : ''}" data-shade="${back}"><section role="dialog" aria-modal="true" aria-label="${title}" class="card ${size}"><header class="modalhead"><div class="grow"><div class="eyebrow gold">${sub}</div><h2>${title}</h2></div>${back ? ic(back, 'X', 'Close', 'icon close') : ''}</header><div class="body">${html}</div>${foot ? `<footer>${foot}</footer>` : ''}</section></div>`;
  if (game.inert) {
    const title = $('.modalhead h2');
    title.tabIndex = -1;
    title.focus({ preventScroll: true });
  }
}
function headers() {
  return `<header class="top"><button class="brand" data-go="about" aria-label="Heirloom Downs guide">${logo}Heirloom Downs</button>
 <nav class="nav">${[
   ['home', 'Fence', 'Stable'],
   ['breed', 'GitFork', 'Breeding'],
   ['estate', 'Castle', 'Estate'],
   ['records', 'Trophy', 'Records'],
 ]
   .map(
     ([k, i, n]) =>
       `<button class="tab ${k === 'home' ? 'on' : ''}" aria-label="${n}" data-go="${k}">${svg(i, 19)}${n}</button>`,
   )
   .join('')}</nav>
 <div class="tools"><button class="row" title="Estate ledger" data-go="shop.5">${coin(S.funds)}</button>${ic('mute', S.options.muted ? 'VolumeX' : 'Volume2', S.options.muted ? 'Enable sound' : 'Mute sounds')}${ic('settings', 'Settings2', 'Settings and help')}</div></header>`;
}
function renderStable() {
  const x = h(),
    c = G.featured(S, x);
  world.stable(x, S.book.style, S.silk);
  let sz = x.name.length > 11 ? 'style="font-size:min(' + 174 / x.name.length + 'cqw,7.9vh)"' : '';
  game.innerHTML = `<div class="wash"></div>${headers()}
 <section class="profile"><div><button data-go="courses" class="season">${svg(['Sprout', 'Sun', 'Leaf', 'Snowflake'][Math.floor(S.week / 6) % 4], 19)}${timing().replaceAll(' · ', '<b></b>')}</button>
 <div class="identity"><h1 ${sz}>${x.name}</h1>${ic('profile', 'Pencil', 'Horse profile and name', 'icon', 17)}</div>
 <div class="meta">${coats[x.color][0]}<b></b>${x.sex}<b></b>${age(x)}<b></b>${x.style}</div></div>
 <div><div class="values"><div class="vital">${svg('Zap', 19)}Energy <strong>${x.energy}%</strong></div><i class="rule"></i><div class="vital">${svg('Heart', 18)}Bond <strong>${x.bond}%</strong></div></div><button class="condition" data-go="profile"><span class="${x.fatigue >= 50 ? 'warning' : ''}">${svg('Activity', 16)} Fatigue <b>${x.fatigue}%</b></span><span>${svg('Dumbbell', 16)} Drills <b>${x.sessions}/3</b></span>${arrow()}</button>
 <div class="attrs">${stats.map((k, i) => `<div class="stat" title="${x[k]} / ${x.caps[i]}">${svg(statIcons[i], 21)}<span>${labels[i]}</span><div class="meter"><i style="width:${x[k]}%"></i></div><strong>${x[k]}</strong></div>`).join('')}</div></div>
 <div class="actions">${[
   ['train', 'Dumbbell', 'Train'],
   ['feed', 'Carrot', 'Feed'],
   ['groom', 'Paintbrush', 'Groom'],
   ['rest', 'Moon', 'Rest'],
 ]
   .map(([k, i, n]) => `<button class="act" data-go="${k}">${svg(i, 25)}${n}</button>`)
   .join(
     '',
   )}</div><button class="horseinfo" data-go="profile">${svg('BookOpen', 16)} ${G.retired(S, x) ? 'Retired · View pedigree' : x.wins >= 3 && !S.lines.some((l) => l.id === x.id) ? 'Found a bloodline' : G.left(S, x) <= 6 ? retirementNotice(x) : 'Horse profile · ' + G.spare(x) + ' points left'} ${arrow()}</button></section>
 ${!G.retired(S, x) && [2, 5, 6, 8].includes(c.i) ? `<div class="quick"><button class="btn" data-go="courses">${svg('Crown', 17)} ${c.title} · This week</button></div>` : ''}
 ${G.hosted(S) && !G.hosted(S).done ? `<button class="showbadge" data-go="shop.3">${svg('Trophy', 15)} ${G.hosted(S).title} · ${seasonLeft()} wk left</button>` : ''}<div class="inspect"><span>${svg('Rotate3d', 16)} &nbsp; Drag to rotate</span>${ic('view', 'Camera', 'Inspect horse')}</div>
 <div class="lower"><div class="roster" title="Select a horse or scroll through your stable">${S.horses.map((a) => `<button class="runner ${x.id === a.id ? 'on' : ''}" data-go="pick.${a.id}" aria-label="Select ${a.name}">${portrait(a)}<span><strong>${a.name}</strong><small>${G.retired(S, a) ? 'Retired' : ready(a) ? a.preferred + ' · ' + mean(a) + ' OVR' : 'Ready in ' + (a.available - S.week) + ' wk'}</small></span></button>`).join('')}</div>
 <div class="stakes"><div><strong>${G.retired(S, x) ? 'Retired' : c.title}</strong><small>${c.venue} &nbsp;·&nbsp; ${c.distance} m &nbsp;·&nbsp; ${c.going}</small></div><button class="btn primary maincta" data-go="courses">${flag}Race Day${svg('ArrowRight', 22, 2.1)}</button></div></div>`;
  const item = $('.runner.on'),
    roster = $('.roster');
  roster.scrollLeft = Math.max(0, item.offsetLeft - (roster.clientWidth - item.offsetWidth) / 2);
}
function home(keepRecords = false) {
  mode = 'home';
  activeRace = null;
  audio.mode('stable');
  close(keepRecords);
  world.reset();
  renderStable();
}
function view() {
  close();
  world.showcase = true;
  mode = 'view';
  game.innerHTML = `<div class="viewer">${btn('home', 'Stable', 'ArrowLeft')}${ic('near', 'Plus', 'Zoom in', 'viewbtn')}${ic('far', 'Minus', 'Zoom out', 'viewbtn')}${ic('center', 'RotateCcw', 'Reset camera', 'viewbtn')}${ic('full', 'Maximize', 'Full screen', 'viewbtn')}</div>`;
}
let drag = null;
canvas.addEventListener('pointerdown', (e) => {
  if (page || !['home', 'view'].includes(mode)) return;
  if (world.tour) $('.tour').classList.remove('hidden');
  drag = e.clientX;
  canvas.setPointerCapture(e.pointerId);
  audio.unlock();
});
canvas.addEventListener('pointermove', (e) => {
  if (drag !== null) {
    const turn = world.face - (e.clientX - drag) * 0.008;
    world.face = world.tour ? world.tour.turn(turn) : turn;
    drag = e.clientX;
  }
});
canvas.addEventListener('lostpointercapture', () => (drag = null));
canvas.addEventListener(
  'wheel',
  (e) => {
    if (mode === 'view') world.zoomTo = clamp(world.zoomTo + e.deltaY * 0.001, 0.44, 1.19);
  },
  { passive: true },
);
function full() {
  if (document.fullscreenElement) document.exitFullscreen();
  else
    document.documentElement
      .requestFullscreen?.()
      .catch(() => pop('Full screen unavailable in this browser.'));
}
function loading(text) {
  toast.className = '';
  busy = true;
  boot.querySelector('p').textContent = text;
  boot.classList.remove('hide');
  boot.classList.add('instant');
}
function finishLoad() {
  busy = false;
  boot.classList.remove('instant');
  boot.classList.add('hide');
  last = performance.now();
}
function betweenScenes(text, callback) {
  loading(text);
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      callback();
      finishLoad();
    }),
  );
}
function init() {
  try {
    world = new World(canvas, S?.options.quality ?? 'Auto');
    if (S) {
      audio.mute(S.options.muted);
      home();
      migration();
    } else {
      world.stable(stock[0]);
      founders();
    }
    world.draw(0);
    if (DEV)
      window.dev = {
        get s() {
          return S;
        },
        get w() {
          return world;
        },
        get r() {
          return activeRace;
        },
        get mode() {
          return mode;
        },
        get training() {
          return training;
        },
        get page() {
          return page;
        },
        advance: (seconds) => {
          for (let n = 0; n < seconds * 60; n++) tick(1 / 60);
        },
        go: handle,
      };
    finishLoad();
    requestAnimationFrame(frame);
  } catch (e) {
    console.error(e);
    boot.querySelector('p').textContent =
      'The 3D scene could not start. Enable WebGL 2 and hardware acceleration in a current desktop browser. ' +
      e.message;
  }
}
window.addEventListener('resize', () => {
  world?.res();
  if (mode === 'founding') world.draw(0);
});
let slow = 0,
  frames = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.1, Math.max(0, (now - last) / 1000));
  last = now;
  if (busy || document.hidden) return;
  if (mode === 'home' || mode === 'view' || mode === 'groom') {
    if (training) trainingTick(dt);
    world.draw(dt);
    if (mode === 'groom') placeSpots();
  } else if (mode === 'race' || mode === 'replay') {
    tick(dt);
    drawRace(dt);
  }
  if (++frames > 60 && world.quality === 'Auto' && mode === 'race' && frames < 250) {
    slow += dt;
    if (frames === 240 && slow > 5.8 && world.autoScale > 0.8) {
      world.autoScale = 0.75;
      world.res();
    }
  }
}
async function handle(action) {
  const [k, id, arg] = action.split('.');
  const n = +id;
  let x = h();
  if (busy) return;
  switch (k) {
    case 'close':
      close();
      return;
    case 'home':
      home();
      return;
    case 'pick':
      if (!ready(find(n)))
        return pop(
          find(n).name + ' is growing. Ready in ' + (find(n).available - S.week) + ' weeks.',
          'Sprout',
        );
      if (n === x.id) return profile();
      S.active = n;
      save();
      world.reset();
      renderStable();
      return;
    case 'mute':
      audio.mute((S.options.muted = !S.options.muted));
      save();
      if (mode === 'home') renderStable();
      if (page === 'settings') settings();
      if (page === 'pause') pauseMenu();
      return;
    case 'view':
      view();
      return;
    case 'near':
      world.zoomTo = clamp(world.zoomTo - 0.18, 0.44, 1.19);
      return;
    case 'far':
      world.zoomTo = clamp(world.zoomTo + 0.18, 0.44, 1.19);
      return;
    case 'center':
      world.reset();
      world.showcase = true;
      return;
    case 'full':
      full();
      return;
  }
  if (k === 'archive') return archiveAction(...action.split('.').slice(1));
  if (k === 'family') return familyAction(...action.split('.').slice(1));
  if (S && shopAction(k, n, arg) !== false) return;
  if (careerAction(k, id, n) !== false) return;
  raceAction(k, id, n);
}
document.addEventListener('click', (e) => {
  const target = e.target.closest('[data-go]'),
    act = target?.dataset.go || e.target.dataset.shade;
  if (!act || busy) return;
  audio.unlock();
  if (!['start', 'strike'].includes(act)) audio.fx('click');
  handle(act);
});

function tile(key, ico, label, detail, end = '', disabled = false) {
  return `<button data-go="${key}" class="tile" ${disabled ? 'disabled' : ''}><span class="tint">${svg(ico, 23)}</span><span class="grow">${label}<small>${detail}</small></span>${end || arrow()}</button>`;
}
const box = (v) => `<div class="stack">${v}</div>`;
const row = (a, b) => `<div class="between">${a}${b}</div>`;
const cap = (v) => `<div class="section cap">${v}</div>`;
const statrow = (list) =>
  `<div class="statsrow">${list.map(([k, v]) => `<div><b>${v}</b><small>${k}</small></div>`).join('')}</div>`;
const info = (ico, title, text) =>
  `<div class="note">${svg(ico, 23)}<div><strong>${title}</strong><p>${text}</p></div></div>`;
const touchScreen = matchMedia('(pointer: coarse)');
const ctrl = () => {
  if (touchScreen.matches) return `<div class="instruction">
    <div class="row"><b>Drag left or right</b><span>Steer</span></div>
    <div class="row"><b>Slide up</b><span>Urge forward</span></div>
    <div class="row"><b>Slide down</b><span>Ease & recover</span></div>
    <div class="row"><b>Release</b><span>Cruise</span></div>
    <div class="row"><b>Tap Burst</b><span>Boost × 3</span></div>
  </div><p>Start anywhere in the lower left. Drag diagonally to steer and change pace together.</p>`;
  return `<div class="instruction">${[
    ['W', '↑', 'Urge forward'],
    ['S', '↓', 'Ease & recover'],
    ['A D', '← →', 'Steer'],
    ['Space', '', 'Burst × 3'],
    ['C', '', 'Change camera'],
    ['Esc', '', 'Pause'],
  ]
    .map(
      ([k, a, b]) =>
        `<div class="row"><div>${k
          .split(' ')
          .map((o) => `<kbd>${o}</kbd>`)
          .join(' ')} ${
          a
            ? ' / ' +
              a
                .split(' ')
                .map((o) => `<kbd>${o}</kbd>`)
                .join(' ')
            : ''
        }</div><span>${b}</span></div>`,
    )
    .join('')}</div>`;
};
const advice = (x) =>
  ({
    Leader: 'Fast from the gate. Get clear before the first turn.',
    Stalker: 'Draft behind rivals to conserve extra energy, then move out to pass.',
    Closer: 'A stronger kick over the final 340 m. Leave room to run.',
  })[x.style];
const stock = G.foundingStock();
const breederNotes = {
  1: 'Agile on turns with room to develop speed.',
  2: 'Fast and powerful, with a shorter career.',
  3: 'Exceptional stamina for long turf races.',
  4: 'Quick to mature, built for short dirt races.',
  5: 'Nimble in traffic with outstanding agility.',
  6: 'Stays strong over a long racing career.',
  7: 'A patient finisher who peaks late.',
  8: 'A distance runner with a steady stride.',
  9: 'Develops early and excels on tight turns.',
  10: 'A durable stayer with modest early speed.',
  11: 'Best over short distances on dirt.',
  12: 'Powerful legs with more to come at maturity.',
};
let foundingMare, foundingStallion;
function founders(stallions = false) {
  mode = 'founding';
  game.innerHTML = '';
  const sex = stallions ? 'Stallion' : 'Mare';
  const cards = stock
    .filter((x) => x.sex === sex)
    .map((x) => `<button class="candidate" data-go="choose.${x.id}">
      <span class="candidate-head">${portrait(x)}<span>
        <strong>${x.name}</strong>
        <small>${coats[x.color][0]} · Age ${G.age({ week: 0 }, x)} · ${x.curve}</small>
        <span>${x.style} · ${x.preferred}</span>
      </span></span>
      <span class="candidate-stats">${stats.map((k, i) =>
        `<span><small>${labels[i]}</small><b>${x[k]}</b><i style="--score:${x[k]}%"></i></span>`,
      ).join('')}</span>
      <span class="breeder-note">${breederNotes[x.id]}</span>
      <span class="clue">${svg('Sparkles', 16)} ${talentHint(x, x.ability)}</span>
      <span class="tick">${svg('Check', 15, 3)}</span>
    </button>`)
    .join('');
  panel(
    'founders',
    'Choose your ' + sex.toLowerCase(),
    'Heirloom Downs · Founding stock · ' + (stallions ? '2' : '1') + ' of 2',
    `<p>${stallions ? 'Choose a partner for ' + foundingMare.name + '. Both horses can race and breed from week one.' : 'Start with one mare and one stallion. Follow the clues to discover their talents on race day.'}</p>
    <div class="candidates">${cards}</div>`,
    {
      size: 'founding',
      back: S ? 'home' : '',
      foot:
        (stallions ? btn('mares', 'Mares', 'ChevronLeft') : S ? btn('home', 'Cancel') : btn('import', 'Import save', 'Upload')) +
        '<div class="grow center" id="pair" aria-live="polite"></div>' +
        (stallions ? btn('begin', 'Start career', 'Check', 'primary') : btn('stallions', 'Stallions', 'ArrowRight', 'primary')),
    },
  );
  updateFounders(stallions);
}
function updateFounders(stallions) {
  const selected = stallions ? foundingStallion : foundingMare;
  for (const card of document.querySelectorAll('.candidate'))
    card.setAttribute('aria-pressed', String(card.dataset.go === 'choose.' + selected?.id));
  $('.founding .primary').disabled = !selected;
  $('#pair').innerHTML = stallions && selected
    ? `<strong>${foundingMare.name} × ${selected.name}</strong><small>${G.pairing(foundingMare, selected).score}% compatibility</small>`
    : selected?.name || (stallions ? foundingMare.name + ' × …' : 'Select a mare');
}

function profile() {
  let x = h(),
    ended = G.retired(S, x);
  panel(
    'profile',
    'Horse profile',
    S.stable + ' • Generation ' + x.generation,
    `<div class="split"><div class="stack">
 <div class="row">${portrait(x)}<div class="grow"><label for="title">Registered name</label><input id="title" maxlength="18" value="${x.name}" autocomplete="off"></div></div>
 ${statrow([
   ['Starts', x.starts],
   ['Wins', x.wins],
   ['Podiums', x.podiums],
   ['Graded', gradeLabel(gradeEvidence(S, x))],
 ])}
 ${S.journal ? '' : '<p class="fine">Legacy career · Totals may be estimated.</p>'}
 <div class="pad stack"><div class="between"><strong>${age(x)} · ${G.phase(S, x)}</strong>${tag(x.curve)}</div>
 <p>${ended ? 'Available as a breeding parent.' : G.left(S, x) + ' weeks until retirement' + (x.graceUntil != null ? ' (grace period)' : ' at ' + G.retirement(x)) + '. Training rate ' + Math.round(100 * G.maturity(S, x)) + '% before fatigue.'}</p>
 ${row(x.preferred + ' · ' + x.style, tag(status(x)))}<p>${advice(x)}</p></div>
 ${heritage(x)}
 </div><div class="stack"><div class="pad stack">
 ${row('<strong>Genetic potential</strong>', tag(G.sum(x) + ' / ' + x.limit))}
 ${stats.map((k, i) => `<div class="ceiling"><span>${labels[i]}</span><div><i style="width:${x.caps[i]}%"></i><b style="width:${x[k]}%"></b></div><strong>${x[k]} / ${x.caps[i]}</strong></div>`).join('')}
 <p class="fine">${G.spare(x)} points left across all four skills. Each skill also has its own ceiling.</p>
 <p class="fine">${developmentPercent(G.development(S, x).progress)} developed · Full breeding contribution at ${breedingTarget}.${x.parentBonus ? ' Parent training added +' + x.parentBonus + ' at birth.' : ''}</p></div>
 <div class="notes">${talentNotes(x)}
 ${info('GitFork', x.parents.length ? x.parents.map((id) => find(id).name).join(' × ') : profileOrigin(S, x.id), coatGene(x) + (x.mutation ? ' · ' + x.mutation : ''))}
 ${info('Trophy', x.crowns + (x.crowns === 1 ? ' Triple Crown' : ' Triple Crowns'), money(x.prizes) + ' career earnings')}</div></div></div>`,
    {
      size: 'wide',
      foot: btn('pedigree', 'Bloodlines', 'GitFork') + btn('rename', 'Save name', 'Check', 'primary'),
    },
  );
}
function coatGene(x) {
  return x.pair === 'rr'
    ? 'Silver expressed (rr)'
    : x.pair.includes('r')
      ? 'Silver carrier (Rr)'
      : 'Dominant coat (RR)';
}

function notes() {
  panel(
    'about',
    'Riding guide',
    'Heirloom Downs',
    `<div class="split"><div class="pad">${ctrl()}<p style="margin-top:18px">Your horse gallops automatically. Use the top right buttons to change camera or pause.</p></div>
 <div class="notes">${info('Flag', 'Win the Gold Cup', 'Qualify with three podiums, including one graded podium on the same horse. Enter the final in week 24.') + info('Wind', 'Use the slipstream', 'Ride 4–12 m behind another runner. Move to a clear lane before you pass. The inside rail saves ground on turns.') + info('Zap', 'Pace the run', 'Urge early in sprints. In longer events, conserve energy for the final 600–750 m. Ease off if your horse tires.')}</div></div>
 ${cap('Plan the season')}<div class="notes">
 ${info('CalendarDays', 'One week per start, drill, rest or pairing', 'A year has 24 weeks. Every two weeks brings a featured meeting. Win the Meadow Cup, Orchard Classic and Copper Crown with one horse in weeks 6, 12 and 18 of one year to earn 6,000 coins and a hereditary finishing kick.')}
 ${info('Dumbbell', 'Earn drills by racing', 'Two drills to start. Each finish earns two, capped at three per horse. Alternate skills to avoid repetition. After two drills on one horse in any six weeks, only the portion above +2 per drill is halved. Work another horse while the first recovers.')}
 ${info('Heart', 'Energy and fatigue', 'Feed once per horse per week to restore energy. Groom to build bond and shed 3 fatigue. At 25% fatigue gains fall, at 50% race pace suffers, at 75% both suffer sharply. At 90% rest or rotate horses to recover. Rest gives 50 energy and removes 35 fatigue. Idle horses regain 18 energy and shed 12 fatigue.')}
 ${info('Clock', 'Every career ends', 'Horses retire at seven, or eight for Enduring horses. Late Developer adds a year. Retirees can still breed. Each major action ages every horse. If the entire stable retires, Race Day offers a free replacement.')}
 ${info('Crown', 'Found a bloodline', 'After three wins with one horse, name its line from its profile. Offspring get +3 to the chosen starting attribute per line, capped at +6 per skill.')}
 ${info('Sparkles', 'Discover talents', 'Look in the horse profile for clues. Finish the race to keep each discovery. Foals can inherit two distinct talents, plus Crown Fire from a Triple Crown family.')}
 ${info('GitFork', 'Pair for potential', 'Foals inherit genetic ceilings, maturity, talents and coat genes. Two weeks after breeding, a foal enters racing at age two.')}
 ${info('Dumbbell', 'Train both parents', `Development measures how much of a horse’s available training budget it has earned. Each parent can add up to 2 starting points. The less developed parent determines another 4. Reach ${breedingTarget} on both for +8 in the skills you trained. Hired studs contribute no training bonus. Genetic limits stay the same.`)}
 </div>`,
    { size: 'wide' },
  );
}
function settings() {
  panel(
    'settings',
    'Game settings',
    'Heirloom Downs',
    box(`<div class="line"><div class="grow">Graphics<small>Low turns off lens effects.</small></div><div class="choice">${['Auto', 'High', 'Low'].map((q) => `<button class="${q === S.options.quality ? 'on' : ''}" data-go="quality.${q}">${q}</button>`).join('')}</div></div>
 ${row('Sound effects', btn('mute', S.options.muted ? 'Off' : 'On', S.options.muted ? 'VolumeX' : 'Volume2'))}
 ${row('In-race advice', btn('tips', S.options.tips ? 'On' : 'Off', S.options.tips ? 'Check' : 'Minus'))}
 ${row(btn('about', 'Riding guide', 'BookOpen'), btn('full', 'Full screen', 'Maximize'))}
 ${cap('Career save')}
 ${S.version === 5
    ? tile('verify', 'Award', 'Verify career', 'Replay the history of this stable and its races offline.')
    : info('BookOpen', 'Legacy career', 'This stable predates full history recording. You can keep playing and exporting it.')}
 <p>Progress saves in this browser. Export a copy before moving the game or clearing browser data.</p>
 ${row(btn('export', 'Export save', 'Download'), btn('import', 'Import save', 'Upload'))}<button class="subtle danger" data-go="reset">Start a new career</button>`),
  );
}
async function checkCareer(career) {
  const back = S ? 'settings' : 'mares';
  panel(
    'checking', 'Checking career', 'Offline verification',
    '<p id="check-progress" role="status">Rebuilding the founding stable…</p>',
    { back, foot: btn(back, 'Cancel') },
  );
  const progress = $('#check-progress');
  const check = verifySteps(career);
  while (progress.isConnected) {
    const until = performance.now() + 40;
    let result;
    do {
      result = check.next();
      if (result.done) return result.value;
    } while (performance.now() < until);
    progress.textContent = 'Replayed ' + result.value + ' of ' + career.journal.actions.length + ' actions';
    await new Promise(requestAnimationFrame);
  }
  return null;
}
async function verification() {
  const result = await checkCareer(S);
  if (!result) return;
  const s = result.career;
  panel(
    'verification', result.status, 'Career verification',
    s
      ? box(
          statrow([['Horses', s.horses.length], ['Races', s.totals.starts], ['Actions', s.journal.actions.length]]) +
          '<p>The replay matches your horses, race results and estate accounts. This confirms the career is possible under the game rules. Offline verification cannot identify who played it.</p>',
        )
      : '<p>' + result.reason + ' Your local career is unchanged.</p>',
    { back: 'settings', foot: btn('settings', 'Settings', 'ChevronLeft') + btn('export', 'Export save', 'Download') },
  );
}
function recordTabs(tab) {
  return `<nav class="choice record-tabs" aria-label="Stable records">${[
    ['trophies', 'Trophies'], ['history', 'Recent races'], ['bests', 'Personal bests'], ['family', 'Family'],
  ].map(([k, n]) =>
    `<button class="${k === tab ? 'on' : ''}" aria-pressed="${k === tab}" data-go="records.${k}">${n}</button>`,
  ).join('')}</nav>`;
}

function records(tab = 'trophies') {
  if (tab === 'family') {
    if (page !== 'family') openFamily();
    return;
  }
  family = null;
  let totals = S.totals;
  let content =
    tab === 'trophies'
      ? `<div class="split">${G.milestones.map(([n, d, f, i], idx) => `<div class="row pad" style="opacity:${S.achieved.includes(idx) ? 1 : 0.62}"><div class="tint">${svg(i, 25)}</div><div class="grow">${n}<small>${d}</small></div>${S.achieved.includes(idx) ? svg('Check', 18) : tag(coin(250))}</div>`).join('')}</div>`
      : tab === 'history'
        ? S.log.length
          ? `<table><tr><th>Place</th><th>Runner</th><th class="wideonly">Event</th><th>Time</th><th>Prize</th></tr>${S.log.map((l) => `<tr><td>${rank(l.place)}</td><td>${l.who}</td><td class="wideonly">${l.title || courses[l.race]?.title}</td><td>${clockTime(l.time)}</td><td class="gold">${money(l.prize)}</td></tr>`).join('')}</table>`
          : `<p>Your last 50 results will appear here. Choose Race Day in the stable to enter the first sprint.</p>`
        : `<table><tr><th>Fixture</th><th>Best finish</th><th>Best time</th></tr>${courses.map((c) => `<tr><td>${c.title}</td><td>${S.best[c.i] ? rank(S.best[c.i]) : '—'}</td><td>${S.times[c.i] ? clockTime(S.times[c.i]) : '—'}</td></tr>`).join('')}</table>`;
  panel(
    'records',
    'Stable records',
    S.stable + ' • ' + timing(),
    box(
      statrow([
        ['Races', totals.starts],
        ['Wins', totals.wins],
        ['Foals', totals.foals],
        ['Prizes', money(totals.prizes)],
      ]) +
        recordTabs(tab) +
        content,
    ),
    { size: 'wide records' },
  );
}
const feeds = G.feeds;
function feeding() {
  const x = h();
  panel(
    'feed',
    'Feed ' + x.name,
    'Nutrition • ' + money(S.funds) + ' coins',
    box(
      `<p>Energy ${x.energy}% &nbsp; · &nbsp; Bond ${x.bond}% &nbsp; · &nbsp; Once weekly. Fatigue unchanged.</p>` +
        feeds
          .map(([icon, label, energy, bond, price], i) =>
            tile(
              'food.' + i,
              icon,
              label,
              `+${energy * (1 + S.upgrades[1])} energy &nbsp; +${bond} bond`,
              tag(coin(price)),
              S.funds < price,
            ),
          )
          .join(''),
    ),
  );
}
const drills = ['Flying furlong', 'Distance canter', 'Hill repeats', 'Slalom poles'];
function train() {
  const x = h(),
    first = G.workout(S, x, 0, heavy),
    rate = G.finishingRate(S, x),
    percent = Math.round(100 * rate) + '%';
  const lateTraining = G.isFounder(x)
    ? `After ${breedingTarget} development, this horse earns ${percent} of normal training gains.`
    : `Final ${G.finalPoints} points · ${percent} of normal gains. Each inherited bloodline adds 8 percentage points.`;
  const block =
    G.stop(S, x) ||
    (!x.sessions
      ? 'No drills left. Finish any race with ' + x.name + ' to earn two more.'
      : !G.spare(x)
        ? 'This horse has used its entire development budget.'
        : x.energy < first.energy
          ? 'Not enough energy. Try a lighter workout, feed or rest.'
          : '');
  panel(
    'train',
    'Training yard',
    x.name + ' • ' + x.sessions + ' of 3 drills',
    box(`
 ${row('Energy ' + x.energy + '% · Fatigue ' + x.fatigue + '%', tag(G.spare(x) + ' points left'))}
 <small>${developmentPercent(G.development(S, x).progress)} developed · Full breeding contribution at ${breedingTarget}</small>
 <div class="choice"><button class="${!heavy ? 'on' : ''}" data-go="workload.0">Light · 15 energy</button><button class="${heavy ? 'on' : ''}" data-go="workload.1">Intensive · 30 energy</button></div>
 <div class="between fine"><span>+${first.load} fatigue · 1 week</span><span>${Math.round(100 * G.maturity(S, x))}% age rate · ${Math.round(100 * first.recovery)}% recovery rate</span></div>
 ${rate < 1 && G.spare(x) ? `<p class="fine">${lateTraining}</p>` : ''}
 ${first.wait && !G.retired(S, x) && G.spare(x) ? `<p>Two recent drills. Only the part above +2 is halved. Give ${x.name} ${first.wait} week${first.wait === 1 ? '' : 's'} off training to lift this limit.</p>` : ''}
 ${block ? '<p class="warning">' + block + '</p>' : '<p>Time three strides in the gold zone to reach the gain shown. Rotate skills to avoid diminishing returns.</p>'}
 ${drills
   .map((d, i) => {
     const t = G.workout(S, x, i, heavy);
     return tile(
       'drill.' + i,
       statIcons[i],
       d,
       labels[i] +
         ' · ' +
         x[stats[i]] +
         ' / ' +
         x.caps[i] +
         (t.repeat < 1 ? ' · Repeat −' + Math.round((1 - t.repeat) * 100) + '%' : ''),
       tag(t.gain ? '+' + t.gain : t.reason === 'At genetic ceiling' ? 'Max' : '—'),
       !!t.reason,
     );
   })
   .join('')}
 <small>${retirementNotice(x)} · ${first.load + x.fatigue >= 90 ? 'Recovery required after this drill.' : 'Race finishes refill two drills, up to three.'}</small>`),
    {
      size: 'mid',
      foot: !x.sessions && !G.retired(S, x) ? btn('courses', 'Race calendar', 'Flag', 'primary') : '',
    },
  );
}
function drill(i) {
  if (G.workout(S, h(), i, heavy).reason) return train();

  panel(
    'drill',
    drills[i],
    labels[i] + ' training',
    `<p>Press <kbd>Space</kbd> or tap Stride when the pointer crosses the gold zone. You get three attempts.</p><div class="trainingbar"><i></i></div><div class="drillhits"><i></i><i></i><i></i></div><p class="center" id="drillnote" style="margin-top:15px">Stride 1 of 3</p>`,
    { foot: btn('strike', 'Stride', 'Activity', 'primary'), back: 'close' },
  );
  training = { i, t: 0, n: 0, hits: 0, freeze: 0, progress: 0 };
}
function trainingTick(dt) {
  let a = training;
  if (a.freeze > 0) {
    a.freeze -= dt;
    return;
  }
  a.t += dt;
  a.progress = (1 - Math.cos(a.t * (3.85 + a.n * 0.53))) / 2;
  $('.trainingbar i').style.left = 'calc(' + a.progress * 100 + '% - 2px)';
}
function strike() {
  let a = training;
  if (!a || a.freeze > 0) return;
  const dist = Math.abs(a.progress - 0.5),
    value = dist < 0.08 ? 1 : dist < 0.2 ? 0.5 : 0;
  document.querySelectorAll('.drillhits i')[a.n].style.background = ['#dc8864', '#71c595', '#f7ca76'][
    value * 2
  ];
  a.n++;
  a.hits += value;
  audio.fx('train');
  if (a.n === 3) {
    const x = h(),
      k = stats[a.i],
      before = x[k],
      d = G.train(S, x, a.i, heavy, a.hits);
    if (!d) {
      training = null;
      return train();
    }
    const gain = d.gain;
    save();
    renderStable();
    panel(
      'trained',
      a.hits >= 2.5 ? 'Excellent form' : 'Drill complete',
      x.name + ' • ' + drills[a.i],
      box(
        `<div class="center pad"><div class="bigscore">+${gain}</div><strong>${labels[a.i]} · ${before} → ${x[k]}</strong></div><p>${x.sessions} ${x.sessions === 1 ? 'drill' : 'drills'} left · ${x.energy}% energy · ${x.fatigue}% fatigue</p><p>${retirementNotice(x)}</p>`,
      ),
      { foot: btn('close', 'Back to stable', 'ArrowRight', 'primary') },
    );
    training = null;
    return;
  }
  a.freeze = 0.28;
  $('#drillnote').textContent =
    ['Wide', 'Good', 'Perfect'][value * 2] + ' · Stride ' + (a.n + 1) + ' of 3';
}
function breedingProgress() {
  const bonus = G.parentalBonus(S, dam, sire);
  const meter = (horse, progress) => {
    const percent = developmentPercent(progress);
    return `<div>
      ${row(`<span class="cut">${horse.name}</span>`, `<b>${studs.includes(horse) ? 'Hired stud' : percent}</b>`)}
      <div class="development-track" aria-hidden="true" style="--target:${breedingTarget}"><i style="width:${percent}"></i></div>
    </div>`;
  };
  const skills = bonus.skills.map((n, i) => (n ? '+' + n + ' ' + labels[i] : '')).filter(Boolean);
  const lower = bonus.dam < bonus.sire ? dam : sire;
  let hint = `Train both parents to ${breedingTarget} development for all 8 points.`;
  if (studs.includes(sire)) hint = 'Hired studs add no training bonus. The mare can add up to 2 points.';
  else if (bonus.total === 8) hint = `Both parents reached ${breedingTarget} development and earned the full bonus.`;
  else if ((G.retired(S, dam) && bonus.dam < G.developmentTarget) ||
    (G.retired(S, sire) && bonus.sire < G.developmentTarget))
    hint = 'Retired parents keep their training gains. Only active horses can develop further.';
  else if (bonus.dam !== bonus.sire)
    hint = `Train ${lower.name} next. Reach ${breedingTarget} on both parents for all 8 points.`;
  return `<div class="pad development">
    ${row('<strong>Parental development</strong>', tag('+' + bonus.total + ' / 8 starting points'))}
    <div class="split fine">${meter(dam, bonus.dam)}${meter(sire, bonus.sire)}</div>
    <p class="fine">${skills.length ? `<strong class="gold">${skills.join(' · ')}</strong><br>` : ''}${hint}</p>
  </div>`;
}

function breed() {
  const mares = S.horses.filter((x) => x.sex === 'Mare' && ready(x)),
    sires = all().filter((x) => x.sex === 'Stallion' && ready(x));
  if (!dam) dam = h().sex === 'Mare' ? h() : mares[0];
  if (!sire) sire = h().sex === 'Stallion' ? h() : sires[0];
  const match = G.pairing(dam, sire),
    fee = G.feeFor(sire, breedingPlan),
    block = G.breedingStop(S, dam, sire, breedingPlan),
    able = !block;
  const serviceOptions = G.plans.map(([label, cost, , source, slot], i) => {
    const parent = source === 'dam' ? dam : sire;
    if (slot && parent[slot] == null) return '';
    const name = slot ? ' · ' + strength(parent, parent[slot]) : '';
    return `<option value="${i}" ${i === breedingPlan ? 'selected' : ''}>${label}${name}${cost ? ' · +' + money(cost) : ''}</option>`;
  }).join('');
  const chance = Math.round(match.damChance * 100);
  const inheritance = G.plans[breedingPlan][3]
    ? 'Your selected talent is guaranteed.'
    : `Primary talent before mutations · ${chance}% mare, ${100 - chance}% stallion. Either talent can pass down.`;
  const chooser = (id, who, pool, label) =>
    `<div class="pad"><label for="${id}">${label}</label><select id="${id}">${pool.map((x) => `<option value="${x.id}" ${who === x ? 'selected' : ''}>${x.name}${studs.includes(x) ? ' • Stud' : ''}</option>`).join('')}</select><div class="row" style="margin:14px 0">${portrait(who)}<div class="grow"><strong>${who.curve} · ${who.style}</strong><small>${coats[who.color][0]} · ${who.preferred} · Gen ${who.generation}</small></div></div><small>${coatGene(who)} · ${talentIds(who).map((id) => strength(who, id)).join(' + ')}</small><label>Genetic ceilings</label>${statrow(labels.map((n, i) => [n, who.caps[i]]))}</div>`;
  panel(
    'breed',
    'Breeding barn',
    S.stable + ' • ' + money(S.funds) + ' coins',
    `<div class="split">${chooser('dam', dam, mares, 'Dam · mare') + chooser('sire', sire, sires, 'Sire · stallion')}</div>
 ${breedingProgress()}
 ${cap('Generation ' + (Math.max(dam.generation, sire.generation) + 1) + ' • ' + match.score + '% compatibility')}
 ${lineTags(match)}
 <p>Final ${G.finalPoints} points · ${Math.round(100 * G.lineRate(match.lines.length))}% of normal training gains. Each distinct bloodline adds 8 percentage points, up to 100%.</p>
 <p class="${match.related ? 'warning' : ''}">${match.close ? 'Too closely related.' : match.related ? 'Shared ancestors reduce each potential by four and the budget by eight.' : match.bonus ? 'Complementary traits add ' + match.bonus + ' to each forecast ceiling.' : 'Unrelated pairing.'} Silver expression ${breedingPlan === 3 ? 100 : Math.round(match.silver * 100)}% before mutations. Rare mutation chance ${Math.round(match.mutationRate * 100)}%.</p>
 <div style="margin-top:10px">${statrow(labels.map((n, i) => [n + ' potential', match.forecast[i]]))}</div>
 <p class="fine">${dam.legend || sire.legend ? 'Crown Fire will pass to this foal. ' : ''}${inheritance} The foal has a ${G.secondaryChance * 100}% chance to inherit a different talent from the other parent if available.</p>

 <div class="split breedextras"><div><label for="plan">Breeding service</label><select id="plan">${serviceOptions}</select></div><div><label for="foal">Foal name</label><input id="foal" maxlength="18" value="${['Silver Lark', 'Briar Rose', 'Skyline', 'New Moon', 'Wild Honey', 'Bright Banner'][S.totals.foals % 6] + (S.totals.foals >= 6 ? ' ' + (1 + Math.floor(S.totals.foals / 6)) : '')}"></div>
 </div><p class="fine">${G.plans[breedingPlan][2]}</p>
 <p class="${able ? 'fine' : 'warning'}" style="margin-top:12px">${block || 'One week and 25 mare energy. Your foal can race two weeks later.'}</p>`,
    {
      size: 'wide',
      foot:
        btn('pedigree', 'Bloodlines', 'GitFork') +
        btn('foal', 'Breed &nbsp; ' + coin(fee), '', 'primary', !able),
    },
  );
}
// A read-only stack distinct from horse selection. Keep IDs, never live form or roster references.
function rememberPanel() {
  const target = document.activeElement;
  const focus = target.dataset.go;
  const occurrence = focus ? [...overlay.querySelectorAll(`[data-go="${CSS.escape(focus)}"]`)].indexOf(target) : 0;
  return { scroll: $('.body')?.scrollTop, focus, occurrence };
}

function restorePanel({ scroll, focus, occurrence }) {
  if (scroll != null) $('.body').scrollTop = scroll;
  if (focus) {
    const controls = overlay.querySelectorAll(`[data-go="${CSS.escape(focus)}"]`);
    (controls[occurrence] ?? controls[0])?.focus({ preventScroll: true });
  }
}

function openFamily(id) {
  const caller = {
    ...rememberPanel(), page: page === 'estate' ? 'archive' : page, draft: $('#foal')?.value ?? $('#title')?.value,
    tab: $('.record-tabs .on')?.dataset.go.split('.')[1],
  };
  family = { career: S, model: archive?.model || familyRecords(S), caller, trail: [] };
  familyAction(id ? 'horse' : 'index', id);
}

function renderFamily(position) {
  const { model, view, trail, caller } = family;
  const renderer = familyView(S, model, view, { svg, portrait, statrow, btn, labels, links: recordLinks });
  const back = trail.length ? 'Back' : { profile: 'Profile', breed: 'Breeding', records: 'Records', archive: 'Archive' }[caller.page] || 'Close';
  const index = view.key === 'index';
  panel(
    'family', 'Family records', escapeText(S.stable) + ' · ' + timing(),
    box((index && caller.page === 'records' ? recordTabs('family') : '') + renderer.html()),
    {
      size: 'wide book', back: 'family.back',
      foot: btn('family.back', back, 'ArrowLeft') + (index ? '' : btn('family.index', 'All records', 'BookOpen')),
    },
  );
  if (position) restorePanel(position);
  const search = $('#family-name');
  if (!search) return;
  const update = () => {
    view.query = search.value;
    view.retired = $('#family-retired').checked;
    view.pages.index = 0;
    $('#family-results').innerHTML = renderer.results();
  };
  search.oninput = update;
  $('#family-retired').onchange = update;
}

function familyAction(key, ...args) {
  if (family?.career !== S) return;
  const { caller, view, trail } = family;
  if (key === 'back') {
    const previous = trail.pop();
    if (previous) {
      family.view = previous.view;
      return renderFamily(previous);
    }
    family = null;
    if (caller.page === 'profile') {
      profile();
      $('#title').value = caller.draft;
    } else if (caller.page === 'breed') {
      breed();
      $('#foal').value = caller.draft;
    } else if (caller.page === 'records') records(caller.tab);
    else if (caller.page === 'archive') return openArchive(null, null, null, caller);
    else return close();
    return restorePanel(caller);
  }
  if (key === 'filter') {
    view.filter = args[0];
    view.pages.index = 0;
    return renderFamily(rememberPanel());
  }
  if (key === 'page') {
    const [name, number] = args;
    view.pages[name] = +number;
    renderFamily();
    const list = $(`[data-list="${name}"]`);
    list.tabIndex = -1;
    list.focus({ preventScroll: true });
    list.scrollIntoView({ block: 'start' });
    return;
  }
  if (view) trail.push({ ...rememberPanel(), view });
  family.view = { key, ids: args.map(Number), pages: {}, filter: 'all', query: '', retired: false };
  renderFamily();
}

document.addEventListener('change', (e) => {
  if (['dam', 'sire', 'plan'].includes(e.target.id)) {
    const val = $('#foal').value,
      scroll = $('.body').scrollTop;
    breedingPlan = 0;
    if (e.target.id === 'plan') breedingPlan = +e.target.value;
    else if (e.target.id === 'dam') dam = find(e.target.value);
    else sire = find(e.target.value);
    breed();
    $('#foal').value = val;
    $('.body').scrollTop = scroll;
  }
});
function confirm(title, desc, action, label, back = 'close') {
  panel('confirm', title, 'Heirloom Downs', '<p>' + desc + '</p>', {
    back,
    foot: btn(back, 'Cancel') + btn(action, label, '', 'primary'),
  });
}
function careerAction(k, id, n) {
  let x = h();
  switch (k) {
    case 'profile':
      profile();
      break;
    case 'found':
      found();
      break;
    case 'line': {
      let name = clean($('#line').value);
      if (!name || S.lines.some((l) => l.name.toLowerCase() === name.toLowerCase()))
        return pop('Choose a unique bloodline name.', 'Info');
      if (!G.foundLine(S, x, $('#gift').value, name)) return;
      audio.fx('reward');
      save();
      renderStable();
      profile();
      pop(name + ' bloodline founded!', 'Crown');
      break;
    }
    case 'rename': {
      let v = clean($('#title').value);
      if (!G.rename(S, x, v))
        return pop('Choose a unique name.', 'Info');
      save('Horse name saved');
      close();
      renderStable();
      break;
    }
    case 'estate':
      estate();
      break;
    case 'silk':
      document.querySelectorAll('.silk').forEach((e, i) => {
        e.classList.toggle('on', i === n);
        e.innerHTML = i === n ? svg('Check') : '';
      });
      break;
    case 'saveestate':
      G.customize(S, clean($('#estateName').value) || S.stable, +$('.silk.on').dataset.go.split('.')[1]);
      save('Estate updated');
      renderStable();
      close();
      break;
    case 'buy': {
      let [name, detail, icon, cost] = G.facilities[n];
      confirm(
        'Build ' + name.toLowerCase() + '?',
        detail + ' This upgrade costs ' + money(cost) + ' coins.',
        'build.' + n,
        'Build',
        'shop.4',
      );
      break;
    }
    case 'build': {
      if (!G.build(S, n)) break;
      audio.fx('reward');
      save(G.facilities[n][0] + ' built');
      renderStable();
      estate(4);
      break;
    }
    case 'records':
      records(id);
      break;
    case 'feed':
      if (G.retired(S, x)) return pop('Retired · Available for breeding only', 'Info');
      if (x.fed === S.week) return pop('Already fed this week.', 'Carrot');
      if (x.energy === 100 && x.bond === 100) return pop('Energy and bond are full.', 'Heart');
      feeding();
      break;
    case 'food': {
      const u = x.energy,
        v = x.bond;
      if (!G.feed(S, x, n)) return;
      world.nuzzle = 1.75;
      audio.fx('feed');
      save('Energy +' + (x.energy - u) + ' · Bond +' + (x.bond - v) + ' · Fatigue unchanged', 'Carrot');
      close();
      renderStable();
      break;
    }
    case 'groom':
      if (G.retired(S, x)) return pop('Retired · Available for breeding only', 'Info');
      if (x.brushed === S.week) return pop('Already groomed this week.', 'Heart');
      groom();
      break;
    case 'brush':
      brush(n);
      break;
    case 'quickbrush':
      finishBrush(3);
      break;
    case 'rest': {
      const e = x.energy,
        f = x.fatigue,
        was = G.retired(S, x);
      const mature = G.rest(S, x);
      save(
        !was && G.retired(S, x)
          ? x.name + ' retired and can now breed.'
          : mature.length
            ? mature[0].name + ' is ready to race!'
            : 'Energy +' + (x.energy - e) + ' · Fatigue −' + (f - x.fatigue) + ' · One week passed',
        'Moon',
      );
      renderStable();
      break;
    }
    case 'workload':
      heavy = !!n;
      train();
      break;
    case 'rescue':
      if (G.rescue(S)) {
        save('A new runner has joined your stable.', 'Sprout');
        home();
      }
      break;
    case 'train':
      heavy = false;
      train();
      break;
    case 'drill':
      drill(n);
      break;
    case 'strike':
      strike();
      break;
    case 'breed':
      breedingPlan = 0;
      dam = sire = null;
      breed();
      break;
    case 'pedigree':
      openFamily(page === 'profile' ? x.id : null);
      break;
    case 'showhorse':
      S.active = n;
      save();
      renderStable();
      profile();
      break;
    case 'foal': {
      const name = clean($('#foal').value);
      if (!name || all().some((a) => a.name.toLowerCase() === name.toLowerCase()))
        return pop('Choose a unique name.', 'Pencil');
      if (G.breedingStop(S, dam, sire, breedingPlan)) return breed();
      const child = G.breed(S, dam, sire, name, undefined, breedingPlan);
      audio.fx('reward');
      save();
      renderStable();
      panel(
        'born',
        'Welcome, ' + name,
        'New arrival • Generation ' + child.generation,
        box(
          `<div class="row">${portrait(child)}<div><strong>${coats[child.color][0]} ${child.sex === 'Mare' ? 'filly' : 'colt'} · ${child.style}</strong><small style="display:block">${dam.name} × ${sire.name}</small></div></div>
          ${statrow(labels.map((l, i) => [l, child[stats[i]]]))}
          ${child.parentBonus ? `<strong class="gold">Parent training added ${child.parentBonus} starting ${child.parentBonus === 1 ? 'point' : 'points'}.</strong>` : ''}
          <p>${child.curve} development · ${child.limit} development budget · ${coatGene(child)}${child.mutation ? ' · ' + child.mutation : ''}</p>${talentNotes(child)}<p>${name} will be ready to race in two weeks. Rest, train or race another horse to advance the calendar.</p>`,
        ),
        { foot: btn('close', 'Return to stable', 'ArrowRight', 'primary') },
      );
      break;
    }
    case 'settings':
      settings();
      break;
    case 'verify':
      verification();
      break;
    case 'about':
      notes();
      break;
    case 'quality':
      S.options.quality = world.quality = id;
      world.autoScale = 1;
      world.res();
      save();
      settings();
      break;
    case 'tips':
      S.options.tips = !S.options.tips;
      save();
      settings();
      break;
    case 'export': {
      const a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([JSON.stringify(S)], { type: 'application/json' }));
      a.download = 'Heirloom-Downs-Week-' + (S.week + 1) + '.json';
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 3000);
      break;
    }
    case 'import':
      $('#import').click();
      break;
    case 'reset':
      foundingMare = foundingStallion = null;
      founders();
      break;
    case 'mares':
      founders();
      break;
    case 'stallions':
      founders(true);
      break;
    case 'choose': {
      const pick = stock.find((item) => item.id === n);
      if (pick.sex === 'Mare') foundingMare = pick;
      else foundingStallion = pick;
      updateFounders(pick.sex === 'Stallion');
      break;
    }
    case 'begin':
      if (S) {
        confirm(
          'Start over?',
          'Replace your current career with ' + foundingMare.name + ' and ' + foundingStallion.name +
            '? Export a copy from Settings first to keep your progress.',
          'new',
          'Start over',
          'stallions',
        );
        break;
      }
      // First launch has no previous career to replace.
    case 'new':
    case 'imported': {
      const next = k === 'imported' ? confirmData : G.newSave(foundingMare.id, foundingStallion.id);
      // A failed replacement must leave both the current game and its save intact.
      // First launch can still play and export when storage is unavailable.
      const replacing = !!S;
      if (replacing) {
        G.awardMilestones(next);
        if (!G.store(next, S))
          return pop('Could not replace the local save. Check storage and other tabs. Your career is unchanged.', 'CircleAlert', 6000);
      }
      S = next;
      if (!replacing) save();
      selectedCourse = S.selected;
      dam = sire = confirmData = null;
      world.hid = null;
      world.quality = S.options.quality;
      world.res();
      audio.mute(S.options.muted);
      home();
      migration();
      break;
    }
    default:
      return false;
  }
}
$('#import').addEventListener('change', async (e) => {
  const file = e.target.files[0];
  if (!file) return;
  e.target.value = '';
  try {
    if (file.size > maxSaveBytes) return pop('Save exceeds 16 MiB.', 'CircleAlert');
    const source = pageEl();
    const contents = await file.text();
    if (!source?.isConnected) return;
    const imported = JSON.parse(contents);
    if (imported?.version === 5) {
      const result = await checkCareer(imported);
      if (!result) return;
      if (!result.career) {
        const back = S ? 'settings' : 'mares';
        panel('invalid', 'Unverified career', 'Import cancelled',
          '<p>' + result.reason + ' The save was not loaded.</p>',
          { back, foot: btn(back, 'Back', 'ChevronLeft') });
        return;
      }
      confirmData = result.career;
    } else confirmData = G.validated(imported);
    confirm(
      'Load ' + confirmData.stable + '?',
      (S ? 'Replace the current career with this save from ' : 'Continue this career from ') +
        timing(confirmData.week) +
        (confirmData.version === 5
          ? '? Verified by replaying the complete career.'
          : '? Legacy career. Earlier play cannot be verified.') +
        (confirmData.migrated
          ? ' Version 1 attributes will be rebalanced to fit earned training, genetic ceilings and the shared budget. Keep the original export.'
          : ''),
      'imported',
      'Load save',
      S ? 'settings' : 'mares',
    );
  } catch {
    pop('This is not a valid Heirloom Downs save.', 'CircleAlert');
  }
});

function map(c) {
  let turf = c.surface === 'Turf',
    s = (((250 - c.distance) % 1200) + 1200) % 1200,
    path = 'M 77 114 H 227 A 47.746 47.746 0 0 0 227 18 H 77 A 47.746 47.746 0 0 0 77 114Z';
  let q = s % 600,
    a = ((q - 300) / 300) * Math.PI,
    p = q <= 300 ? [77 + q * 0.5, 114] : [227 + 48 * Math.sin(a), 66 + 48 * Math.cos(a)];
  if (s >= 600) p = [304 - p[0], 132 - p[1]];
  return `<div class="trackgraphic"><svg viewBox="0 0 304 136"><path d="${path}" stroke="#ffe4a5" fill="#093025" stroke-width="19"/><path d="${path}" stroke="${turf ? '#528949' : '#99633f'}" fill="none" stroke-width="16"/><path d="${path}" stroke="#fff9" fill="none" stroke-dasharray="4 5" stroke-width="1.3"/><circle cx="${p[0]}" cy="${p[1]}" r="6.5" fill="#fdd382" stroke="#092e26" stroke-width="2"/><path d="M202 124v-27h15v8h-15" stroke="#fff" stroke-width="2.8" fill="#122d22"/><text x="152" y="65" text-anchor="middle" font-family="CG" font-weight="700" font-size="28" fill="#fff6dc">${c.distance} m</text><text x="152" y="83" text-anchor="middle" font-family="DM" font-weight="600" font-size="11" fill="#acd8ba" letter-spacing="2">${c.surface.toUpperCase()}</text></svg></div>`;
}
function raceList(i, when = S.week) {
  const x = h();
  weekView = clamp(when, S.week, S.week + 23);
  const now = weekView === S.week,
    items = G.card(weekView);
  const c = items.find((a) => a.i === i) || G.featured(S, x, weekView);
  selectedCourse = c.i;
  const block = now ? G.cannotRace(S, x, c) : G.requirement(S, x, c, weekView);
  const delay = weekView - S.week,
    base = Math.floor(delay / 6) * 6 + S.week;
  const year = G.year(weekView);
  const leg = G.legs.indexOf(c.i),
    series = G.series(x, weekView);
  const calendar = `<div class="calendar"><div class="between">
 <button class="gold" data-go="courses">${svg('CalendarDays', 17)} Today · W${G.week(S.week)}</button>
 <div class="row">${ic('week.' + Math.max(S.week, base - 6), 'ChevronLeft', 'Previous six weeks', 'icon', 18)}<b>${timing(weekView)}</b>${ic('week.' + Math.min(S.week + 23, base + 6), 'ChevronRight', 'Next six weeks', 'icon', 18)}</div></div>
 <div class="weeks">${Array.from({ length: 6 }, (_, j) => {
   const w = base + j,
     star = G.card(w)[0],
     major = G.legs.includes(star.i) || star.i === 8;
   return `<button class="${w === weekView ? 'selected' : ''} ${major ? 'major' : ''}" data-go="week.${w}" title="${timing(w)} · ${star.title}"><b>${major ? svg('Crown', 14) : ''}W${G.week(w)}</b><small>${star.title}</small></button>`;
 }).join('')}</div></div>`;
  const list = `<div class="fixturelist">${items
    .map((o) => {
      const blocked = G.requirement(S, x, o, weekView);
      return `<button class="course ${c.i === o.i ? 'on' : ''}" data-go="course.${o.i}"><span class="post">${svg(G.legs.includes(o.i) || o.i === 8 ? 'Crown' : 'Flag', 16)}</span><span class="grow"><strong>${o.title}</strong><small>${o.distance} m · ${o.going} · ${o.grade}</small></span>${blocked ? svg('LockKeyhole', 15) : arrow()}</button>`;
    })
    .join('')}</div>`;
  const seriesInfo = `<div class="crownline"><strong class="gold">${svg('Crown', 16)} Year ${year} · Triple Crown</strong><small>${G.legs.every((id) => series[id] === 1) ? x.name + ' won the Triple Crown. Crown Fire is now hereditary.' : 'Win all three on ' + x.name + ' for 6,000 coins and Crown Fire.'}</small>
 <div class="legs">${[6, 12, 18]
   .map((n, j) => {
     const id = G.legs[j],
       w = (year - 1) * 24 + n - 1;
     return `<button class="${series[id] === 1 ? 'gold' : ''}" data-go="leg.${w}" ${w < S.week || w > S.week + 23 ? 'disabled' : ''} title="${courses[id].title}">W${n} · ${series[id] ? rank(series[id]) : w < S.week ? 'Missed' : 'View'}</button>`;
   })
   .join('')}</div></div>`;
  const rule =
    c.i === 8
      ? 'Annual final · Three podiums including a graded podium.'
      : leg >= 0
        ? 'Triple Crown leg ' + (leg + 1) + ' of 3 · Seasonal championship.'
        : c.i === 11
          ? 'Winter championship.'
          : c.grade === 'Open'
            ? 'Open every week. Any finish earns drills.'
            : 'Scheduled fixture · Free entry.';
  const resting = G.resting(S), rescueBlock = resting ? G.allocationStop(S) : '';
  const action = resting
    ? btn('rescue', 'Claim free runner', 'Sprout', 'primary', !!rescueBlock)
    : now
      ? btn('entry', 'Enter race', 'Flag', 'primary', !!block)
      : btn('waitweek', 'Rest ' + delay + ' wk', 'Moon', 'primary', G.retired(S, x, weekView));
  panel(
    'courses',
    'Race calendar',
    x.name + ' • ' + x.podiums + (x.podiums === 1 ? ' podium • ' : ' podiums • ') +
      gradeLabel(gradeEvidence(S, x)) + ' graded' + (S.journal ? '' : ' · Legacy estimate'),
    calendar +
      `<div class="raceentry">
 <div class="stack">${list}${seriesInfo}</div><div class="entryside">
 <div class="between"><div><h3>${c.title}</h3><small>${c.venue} · ${c.distance} m · ${c.going}</small></div>${tag(c.grade)}</div>${map(c)}
 ${row(`<span class="row gold">Winner ${coin(c.purse)}</span>`, tag('Field ' + c.level + ' OVR'))}
 <div class="between"><b>${mean(x)} OVR · ${x.preferred}</b><small>${x.energy}% energy · ${x.fatigue}% fatigue</small></div>
 <p class="${block ? 'warning' : ''}">${rescueBlock || block || rule} ${!now ? 'Preview only.' : !block && x.fatigue >= 50 ? 'Fatigue reduces race pace.' : ''}</p>
 </div></div>`,
    {
      size: 'large racecard',
      foot:
        `<small class="grow wideonly">${resting ? (rescueBlock || 'No active runners. A free mare is available.') : now ? (G.hired(S, 2) ? 'Finish · +2 drills, −27 energy, +20 fatigue' : 'Finish · +2 drills, −35 energy, +25 fatigue') : delay + (delay === 1 ? ' week' : ' weeks') + ' ahead · Rest skips intervening events.'}</small>` +
        btn('close', 'Stable', 'ChevronLeft') +
        action,
    },
  );
}

const bib = (r) =>
  `<span class="bib" style="background:${(G.designs[r.design]?.kit || silks[r.silk])[0]};border-bottom:3px solid ${(G.designs[r.design]?.kit || silks[r.silk])[1]}">${r.number}</span>`;
function entry() {
  const x = h(),
    c = G.meeting(S, selectedCourse);
  if (!c) return raceList();
  const runners = G.lineup(S, x, c),
    r = runners.find((a) => a.player);
  if (weekView !== S.week || G.cannotRace(S, x, c)) return raceList();
  if (!c.hosted) S.selected = c.i;
  save();
  renderStable();
  panel(
    'entry',
    c.title,
    c.venue + ' • ' + c.distance + ' m • ' + c.going,
    `<div class="split"><div><table><tr><th>Gate</th><th>Runner</th><th>Style</th><th>OVR</th></tr>${runners.map((a) => `<tr class="${a.player ? 'you' : ''}"><td>${bib(a)}</td><td>${a.name}</td><td>${a.style}</td><td>${mean(a)}</td></tr>`).join('')}</table></div>
 <div class="stack"><div class="pad">${ctrl()}</div><p><b class="gold">You’re in gate ${r.number}.</b> Your horse runs automatically. ${c.distance <= 1000 ? (touchScreen.matches ? 'Slide up to urge from the gate.' : 'Hold W to urge from the gate.') : 'Save your energy for the last 650 m.'} Wait six seconds between bursts.</p><p class="fine">${advice(x)}</p></div></div>`,
    {
      size: 'wide',
      back: c.hosted ? 'shop.3' : 'courses',
      foot:
        btn(c.hosted ? 'shop.3' : 'courses', c.hosted ? 'Invitational' : 'Race day', 'ChevronLeft') +
        btn('start', 'Start race', 'Play', 'primary'),
    },
  );
}
const input = {},
  held = new Set(),
  touch = new Map(),
  codes = {
    KeyW: 'up',
    KeyS: 'down',
    KeyA: 'left',
    KeyD: 'right',
    ArrowLeft: 'left',
    ArrowRight: 'right',
    ArrowUp: 'up',
    ArrowDown: 'down',
    Space: 'burst',
  };
let tapped = false,
  stick = null;

function moveStick(e) {
  if (!stick || stick.id !== e.pointerId) return;
  const dx = e.clientX - stick.x,
    dy = e.clientY - stick.y,
    scale = stick.radius / Math.max(stick.radius, Math.hypot(dx, dy));
  stick.knob.style.transform = `translate(${dx * scale}px, ${dy * scale}px)`;
  stick.input = stickInput(dx, dy, stick.radius);
  refreshKeys();
}

function releaseStick() {
  if (!stick) return;
  stick.base.style.removeProperty('left');
  stick.base.style.removeProperty('top');
  stick.knob.style.removeProperty('transform');
  stick = null;
  refreshKeys();
}

window.addEventListener('resize', releaseStick);
document.addEventListener('pointermove', moveStick);

function resetKeys() {
  held.clear();
  touch.clear();
  releaseStick();
  tapped = false;
  refreshKeys();
}
function refreshKeys() {
  for (let k of ['left', 'right', 'up', 'down', 'burst']) input[k] = false;
  if (stick) Object.assign(input, stick.input);
  for (let k of held) input[codes[k]] = true;
  for (let k of touch.values()) input[k] = true;
  if (mode === 'race')
    document
      .querySelectorAll('[data-ride]')
      .forEach((b) => b.classList.toggle('pressed', !!input[b.dataset.ride]));
}
const views = ['Chase', 'Wide', 'Jockey', 'Trackside', 'Aerial', 'Flyover', 'TV replay'];
function controls() {
  const arrow = (k, i, n, key) =>
    `<button aria-label="${n}" title="${n}" class="ride" data-ride="${k}">${svg(i, 21)}<b>${key}</b></button>`;
  return `<div class="shade"></div><div class="field"><div class="ribbon"><div id="place"></div><div class="divider"></div><div><strong>${activeRace.c.title}</strong><small id="metres"></small></div></div><div class="poslist" id="poslist"></div></div>
 <div class="racebar"><div id="progress"><i></i></div><div class="sprintflag">${flag}</div><div id="remaining"></div></div>
 <div class="racetools">${ic('cam', 'Camera', 'Change camera (C)', 'viewbtn')}${ic('pause', 'Pause', 'Pause (Esc)', 'viewbtn')}</div>
 <div class="ticker"><div id="bigcount"></div><div id="hint"></div></div>
 <div class="stickzone"><div class="stickbase"><i></i></div></div>
 <div class="racedash"><div class="dpad">${arrow('left', 'ArrowLeft', 'Steer left', 'A')}${arrow('right', 'ArrowRight', 'Steer right', 'D')}</div>
 <div class="instrument"><div class="speed"><strong id="kmh">0</strong><span class="cap">km/h</span></div>
 <div class="gauges"><div class="between"><span class="cap" id="pace">Cruise</span><b id="power"></b></div><div class="energy"><i></i></div><div class="between"><div class="charges"><i></i><i></i><i></i></div><span id="charging">Burst ready</span></div></div></div>
 <div class="dpad accel">${arrow('down', 'ArrowDown', 'Ease off', 'S')}${arrow('up', 'ArrowUp', 'Urge forward', 'W')}<button class="ride spark" data-ride="burst" aria-label="Burst">${svg('Zap', 21)}<b>Burst <span>· Space</span></b><span class="burstlights charges"><i></i><i></i><i></i></span></button></div></div>`;
}
function start() {
  const x = h(),
    c = G.meeting(S, selectedCourse);
  if (!c) return raceList();
  if (G.cannotRace(S, x, c)) return raceList();
  const race = makeRace(S, x, c);
  close();
  resetKeys();
  audio.mode('pause');
  betweenScenes('Saddling up at ' + c.venue + '…', () => {
    world.race(c, race.runners);
    const A = (activeRace = {
      ...race,
      clock: -3.1,
      accum: 0,
      playerIndex: race.sim.player.index,
      cam: S.options.camera,
      seen: 0,
      samples: [],
      end: null,
      record: null,
      lastCount: 0,
      lastHUD: -1,
      readout: '',
      lastPlace: null,
      order: '',
      playerAt: 0,
    });
    mode = 'race';
    frames = 0;
    slow = 0;
    game.innerHTML = controls();
    audio.mode('race');
    snapshot(A);
    drawRace(0);
    hud(A);
  });
}
function snapshot(A) {
  A.samples.push(A.sim.horses.map((a) => [a.d, a.lane, a.vx, a.turn, a.speed, a.effort, a.surge]));
}
function sample(A) {
  let t = A.playtime * 15,
    n = clamp(Math.floor(t), 0, A.samples.length - 1),
    f = t - n;
  return A.samples[n].map((current, index) => {
    const next = A.samples[n + 1]?.[index] || current;
    let [d, lane, vx, turn, speed, effort, surge] = current.map((v, k) => v + (next[k] - v) * f);
    return { index, d, lane, vx, turn, speed, effort, surge };
  });
}
function tick(dt) {
  const A = activeRace;
  if (!A) return;
  if (mode === 'replay') {
    if (!A.stopped) {
      A.playtime += dt * A.rate;
      if (A.playtime >= A.duration) {
        A.playtime = A.duration;
        togglePlay(true);
      }
    }
    $('#seek').value = A.playtime;
    $('#videoTime').textContent = clockTime(A.playtime);
    return;
  }
  if (mode !== 'race') return;
  const { sim } = A,
    p = sim.player;
  if (A.clock < 0) {
    A.clock += dt;
    const n = Math.ceil(-A.clock);
    if (n !== A.lastCount && n <= 3 && n > 0) {
      audio.fx('countdown');
      A.lastCount = n;
    }
    if (A.clock < 0) {
      hud(A);
      return;
    }
    audio.fx('gate');
    A.clock = 0;
    A.accum = 0;
  }
  A.accum += dt * (A.end !== null ? 0.56 : 1);
  while (A.accum >= 1 / 60) {
    A.accum -= 1 / 60;
    const bursts = p.bursts;
    ride(A, { ...input, burst: tapped || input.burst });
    tapped = false;
    if (p.bursts !== bursts) audio.fx('burst');
    A.clock = sim.time;
    if (p.activated.length > A.seen) {
      const names = p.activated.slice(A.seen).map((id) =>
        (known(h(), id) ? '' : 'Discovered · ') + talents[id][0],
      );
      A.seen = p.activated.length;
      pop(names.join(' · '), 'Sparkles', 2200);
    }
    if (A.steps % 4 === 0) snapshot(A);
    if (p.finish !== null && A.end === null) {
      A.end = p.finish;
      A.playerAt = sim.order.indexOf(p) + 1;
      A.record = finishRace(S, h(), A);

      save();
      audio.fx('finish');
      resetKeys();
    }
    if (A.end !== null && sim.time - A.end > 1.5) {
      A.duration = (A.samples.length - 1) / 15;
      for (let j = 0; j < 60 * 90 && sim.order.at(-1).finish === null; j++) sim.step(1 / 60);
      results();
      return;
    }
  }
  if (A.clock - A.lastHUD > 0.05 || A.clock < 0.5) {
    A.lastHUD = A.clock;
    hud(A);
  }
}
function drawRace(dt) {
  const A = activeRace,
    replay = mode === 'replay';
  if (!A || (!replay && mode !== 'race')) return;
  let horses = replay ? sample(A) : A.sim.horses,
    clock = replay ? A.playtime : A.clock;
  const p = horses[A.playerIndex],
    d = A.c.distance - p.d;
  world.draw(dt, {
    horses,
    playerIndex: A.playerIndex,
    clock,
    time: clock + 3.1,
    camIndex:
      replay && A.cam === 6
        ? d < 48
          ? 3
          : d < 104
            ? 5
            : [0, 4, 3, 2, 5][Math.floor(clock / 4) % 5]
        : A.cam,
    ending: !replay && A.end !== null,
    replay,
  });
  audio.step({
    speed: replay && A.stopped ? 0 : p.speed,
    effort: p.effort,
    surface: A.c.surface,
    crowd: clamp(1 - (d % 1200) / 320, 0, 1),
    nearby: horses.filter((q) => q !== p && Math.abs(q.d - p.d) < 8).length,
  });
}
function hud(A) {
  const { sim, c, clock } = A,
    p = sim.player,
    dist = Math.max(0, Math.ceil(c.distance - p.d)),
    pos = sim.order.indexOf(p) + 1;
  let cue = '',
    sub = '';
  if (clock < 0) {
    cue = clock < -3 ? '' : Math.ceil(-clock);
    sub = 'Gate ' + (p.index + 1) + '   ·   ' + h().name;
  } else if (A.end !== null) {
    cue = rank(A.playerAt);
    sub = clockTime(A.end) + '   ·   Finish';
  } else if (clock < 0.85) {
    cue = 'Go!';
  } else if (p.blocked) sub = 'Boxed in · Move into space';
  else if (p.surge > 0) sub = 'Burst!';
  else if (p.drafting) sub = 'Drafting · Saving energy';
  else if (S.options.tips) {
    if (p.energy < 10 && dist > 170) sub = 'Ease off to recover';
    else if (clock < 5)
      sub =
        c.distance <= 1000
          ? touchScreen.matches
            ? 'Slide up to urge · Tap Burst'
            : 'Hold ↑ to urge · Space to burst'
          : 'Settle in · Save energy for the finish';
    else if (dist > 180 && p.turn > 0.5 && p.lane > 2) sub = 'Save ground on the inside';
    else if (dist < p.pressMeters && !input.up) sub = 'Urge to the line!';
    else if (dist < 190 && p.cooldown === 0 && p.bursts) sub = 'Final stretch · Burst now!';
    else if (p.trapped) sub = 'No room on that side';
  }
  $('.ticker').classList.toggle('counting', !!cue);
  if ($('#bigcount').textContent != cue) $('#bigcount').textContent = cue;
  if ($('#hint').textContent !== sub) $('#hint').textContent = sub;
  $('#place').innerHTML = clock < 0 ? '–' : `${pos}<sup>${rank(pos).slice(-2)}</sup>`;
  $('#metres').textContent = clockTime(Math.max(0, clock)) + '  /  ' + c.distance + ' m';
  const order = sim.order.map((o) => o.index).join('');
  if (A.order !== order) {
    A.order = order;
    $('#poslist').innerHTML = sim.order
      .map(
        (o, i) =>
          `<div class="${o === p ? 'mine' : ''}"><span>${i + 1}</span>${bib(A.runners[o.index])}<strong>${o.name}</strong><small class="behind"></small></div>`,
      )
      .join('');
  }
  if (clock > 0)
    document.querySelectorAll('.behind').forEach((e, i) => {
      const gap = sim.order[0].d - sim.order[i].d;
      e.textContent = i ? '+' + (gap / 2.5).toFixed(1) + 'L' : '';
    });
  $('#remaining').textContent = dist + ' m to go';
  $('#progress i').style.width = (1 - dist / c.distance) * 100 + '%';
  $('#kmh').textContent = Math.round(p.speed * 3.6);
  $('#power').textContent = 'Energy ' + Math.ceil(p.energy) + '%';
  $('.energy i').style.width = p.energy + '%';
  $('.energy i').style.background = p.energy < 25 ? '#ff9f74' : '';
  $('#pace').textContent =
    clock < 0 ? 'Ready' : p.surge ? 'Burst' : input.down ? 'Easing' : input.up ? 'Urging' : 'Cruising';
  $('#charging').textContent = !p.bursts
    ? 'Bursts spent'
    : p.cooldown > 0
      ? 'Ready in ' + p.cooldown.toFixed(1) + ' s'
      : 'Burst ready';
  document.querySelectorAll('.charges').forEach((row) => {
    row.querySelectorAll('i').forEach((e, i) => e.classList.toggle('lit', i < p.bursts));
  });
  $('.spark').classList.toggle('spent', !p.bursts || p.cooldown > 0);
}

function results() {
  let A = activeRace,
    { sim, c, runners, record: r } = A,
    win = r.place === 1;
  mode = 'results';
  audio.mode('results');
  game.innerHTML = '';
  let headline = win ? (c.i === 8 ? 'Gold Cup champion!' : 'Victory!') : rank(r.place) + ' place';
  const msg = c.hosted
    ? 'Estate prestige · ' + S.book.stars + ' stars'
    : r.crown
      ? 'Triple Crown · 6,000 bonus'
      : G.retired(S, h())
        ? 'Final start · Retired'
        : h().wins === 3 && win
          ? 'Three wins! Found a bloodline from the horse profile.'
          : win
            ? 'First across the line'
            : r.place <= 3
              ? 'On the podium'
              : 'Every finish counts';
  panel(
    'results',
    headline,
    c.title + ' • Official result',
    `<div class="split"><div class="stack"><div class="pad center">
 <div class="gold">${svg(win ? 'Trophy' : r.place <= 3 ? 'Medal' : 'Flag', 47, 1.5)}</div><h3>${h().name}</h3>
 <div class="serif gold" style="margin:6px 0">${clockTime(r.time)}</div>
 ${r.pb ? tag('Personal best') : ''}<div class="row" style="justify-content:center;margin-top:15px"><strong class="row gold">${c.hosted ? svg('Star', 20) + ' +' + r.stars + ' stars' : coin(r.prize) + ' earned'}</strong></div><small>${c.hosted ? 'Sponsored Invitational' : r.first ? 'Includes 250 for a first win' : 'Race purse'}</small>
 </div><div class="notes">${info(r.crown ? 'Crown' : 'Award', msg, c.hosted ? 'Your finish is recorded in the estate roll of honour.' : r.crown ? 'Crown Fire unlocked for this horse and future descendants.' : retirementNotice(h()))}
 ${r.discoveries.map((id) => info('Sparkles', 'Discovered · ' + talents[id][0], talents[id][1])).join('')}
 ${info('Dumbbell', (r.earned ? '+' + r.earned + (r.earned === 1 ? ' drill' : ' drills') : 'Drills full') + ' · ' + h().sessions + '/3 ready', 'Energy ' + h().energy + '% · Fatigue ' + h().fatigue + '% · ' + G.form(h()))}</div></div>
 <div><table><tr><th>Pos.</th><th>Runner</th><th>Time</th></tr>${sim.order.map((o, i) => `<tr class="${o === sim.player ? 'you' : ''}"><td>${rank(i + 1)}</td><td>${bib(runners[o.index])} &nbsp;${o.name}</td><td>${clockTime(o.finish)}</td></tr>`).join('')}</table></div></div>`,
    {
      size: 'wide',
      back: 'return',
      foot:
        `<small class="grow wideonly">${h().energy}% energy · ${h().bond}% bond</small>` +
        btn('replay', 'Replay', 'RotateCcw') +
        btn('return', 'To stable', 'ArrowRight', 'primary'),
    },
  );
}
function pauseMenu() {
  if (!activeRace || activeRace.end !== null) return;
  mode = 'paused';
  audio.mode('pause');
  resetKeys();
  panel(
    'pause',
    'Race paused',
    activeRace.c.title,
    box(
      ctrl() +
        `<div class="line">${btn('mute', S.options.muted ? 'Sound off' : 'Sound on', S.options.muted ? 'VolumeX' : 'Volume2')}<div class="grow"></div><button class="subtle danger" data-go="leave">Leave race</button></div>`,
    ),
    {
      back: 'resume',
      foot: btn('restart', 'Restart', 'RotateCcw') + btn('resume', 'Resume', 'Play', 'primary'),
    },
  );
}
function replay() {
  const A = activeRace;
  close();
  resetKeys();
  mode = 'replay';
  audio.mode('race');
  A.playtime = Math.max(0, A.end - 7.5);
  A.cam = 6;
  A.rate = 0.5;
  A.stopped = false;
  game.innerHTML = `<div class="shade"></div><div class="field"><div class="ribbon"><span class="gold">${svg('CircleDot', 22)}</span> <div><strong>Race replay</strong><small id="repcam">TV replay</small></div></div></div>
 <div class="racetools">${ic('cam', 'Camera', 'Change camera', 'viewbtn')}${ic('results', 'X', 'Close replay', 'viewbtn')}</div>
 <div class="timeline">${ic('play', 'Pause', 'Play or pause', 'viewbtn')}<span id="videoTime"></span><input id="seek" type="range" min="0" step=".01" max="${A.duration}" aria-label="Race time" value="${A.playtime}">${btn('rate', '0.5×', '', 'rate') + btn('results', 'Results', 'ArrowRight', 'primary')}</div>`;
  $('#seek').addEventListener('input', (e) => {
    A.playtime = +e.target.value;
    togglePlay(true);
  });
}
function togglePlay(stop) {
  const A = activeRace;
  A.stopped = stop ?? !A.stopped;
  if (!A.stopped && A.playtime >= A.duration) A.playtime = 0;
  $('[data-go="play"]').innerHTML = svg(A.stopped ? 'Play' : 'Pause');
  audio.mode(A.stopped ? 'pause' : 'race');
}
function raceAction(k, id, n) {
  const A = activeRace;
  switch (k) {
    case 'courses':
      raceList();
      break;
    case 'course':
      raceList(n, weekView);
      break;
    case 'week':
      raceList(undefined, n);
      break;
    case 'leg':
      raceList(G.legs[[6, 12, 18].indexOf(G.week(n))], n);
      break;
    case 'waitweek': {
      const retiring = S.horses.filter((z) => !G.retired(S, z) && G.retired(S, z, weekView));
      confirm(
        'Rest until week ' + G.week(weekView) + '?',
        weekView -
          S.week +
          (weekView - S.week === 1 ? ' week passes' : ' weeks pass') +
          ' for every horse. Intervening races will be missed. ' +
          (retiring.length
            ? 'Retiring during this break · ' + retiring.map((z) => z.name).join(', ')
            : ''),
        'skip',
        'Rest',
        'calendar',
      );
      break;
    }
    case 'calendar':
      raceList(selectedCourse, weekView);
      break;
    case 'skip':
      while (S.week < weekView) G.rest(S, h());
      save();
      renderStable();
      raceList(selectedCourse);
      break;
    case 'entry':
      entry();
      break;
    case 'start':
      start();
      break;
    case 'pause':
      if (mode === 'race') pauseMenu();
      break;
    case 'resume':
      close();
      mode = 'race';
      audio.mode('race');
      last = performance.now();
      break;
    case 'restart':
      confirm(
        'Restart the race?',
        'Return to the starting gate with no change to your career.',
        'start',
        'Restart',
        'pausemenu',
      );
      break;
    case 'pausemenu':
      pauseMenu();
      break;
    case 'leave':
      confirm(
        'Leave this race?',
        'No prize will be paid and no week will pass.',
        'return',
        'Leave race',
        'pausemenu',
      );
      break;
    case 'return':
      close();
      betweenScenes('Returning to ' + S.stable + '…', home);
      break;
    case 'cam':
      if (!A || (A.clock < 0 && mode !== 'replay'))
        return pop('Camera available when the gates open.', 'Camera', 1200);
      A.cam = (A.cam + 1) % (mode === 'replay' ? 7 : 5);
      if (mode === 'race') {
        S.options.camera = A.cam;
        save();
      }
      if (mode === 'replay') $('#repcam').textContent = views[A.cam];
      else pop(views[A.cam] + ' camera', 'Camera', 950);
      break;
    case 'replay':
      replay();
      break;
    case 'results':
      results();
      break;
    case 'play':
      togglePlay();
      break;
    case 'rate':
      A.rate = { '.25': 0.5, 0.25: 0.5, 0.5: 1, 1: 2, 2: 0.25 }[A.rate];
      $('.rate').textContent = A.rate + '×';
      break;
  }
}
document.addEventListener('keydown', (e) => {
  if (busy) return;
  const k = e.code;
  if (k === 'Tab' && game.inert) {
    const controls = overlay.querySelectorAll('button:enabled, input:enabled, select:enabled');
    const first = controls[0], last = controls[controls.length - 1];
    const edge = e.shiftKey ? first : last;
    if (last && (document.activeElement === edge || (e.shiftKey && e.target.tabIndex === -1))) {
      e.preventDefault();
      (e.shiftKey ? last : first).focus();
    }
    return;
  }
  if (e.target.matches('input:not([type=range]),select') && k !== 'Escape') return;
  if (k === 'Escape') {
    e.preventDefault();
    if (e.repeat) return;
    if (world.tour && !page) {
      if ($('.tour').classList.contains('hidden')) $('.tour').classList.remove('hidden');
      else handle($('.tourhead .btn').dataset.go);
    } else if (page) {
      const back = pageEl().dataset.shade;
      if (back) handle(back);
    } else if (mode === 'race') pauseMenu();
    else if (mode === 'replay') results();
    else if (mode === 'view' || mode === 'groom') home();
    return;
  }
  if (k === 'Space' && page === 'drill') {
    e.preventDefault();
    if (!e.repeat) strike();
    return;
  }
  if (page) return;
  if (world.tour && !world.tour.current.stop.preview && ['ArrowLeft', 'ArrowRight'].includes(k)) {
    e.preventDefault();
    if (e.repeat) return;
    const { stops, current } = world.tour;
    const step = k === 'ArrowLeft' ? -1 : 1;
    visitStop((stops.indexOf(current.stop) + step + stops.length) % stops.length);
    return;
  }
  if (k === 'KeyC' && (mode === 'race' || mode === 'replay')) {
    if (!e.repeat) handle('cam');
    return;
  }
  if (mode === 'replay' && k === 'Space') {
    e.preventDefault();
    if (!e.repeat) togglePlay();
    return;
  }
  if (mode === 'race' && codes[k]) {
    e.preventDefault();
    if (e.repeat && held.has(k)) return;
    if (codes[k] === 'burst') tapped = true;
    held.add(k);
    refreshKeys();
  }
});
document.addEventListener('keyup', (e) => {
  if (held.delete(e.code)) refreshKeys();
});
document.addEventListener('pointerdown', (e) => {
  if (mode !== 'race' || page) return;
  const zone = e.target.closest('.stickzone');
  if (zone && !stick) {
    e.preventDefault();
    zone.setPointerCapture(e.pointerId);
    const base = zone.firstElementChild,
      bounds = zone.getBoundingClientRect();
    base.style.left = e.clientX - bounds.left + 'px';
    base.style.top = e.clientY - bounds.top + 'px';
    stick = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      radius: base.offsetWidth * 0.36,
      base,
      knob: base.firstElementChild,
    };
    moveStick(e);
    return;
  }
  const t = e.target.closest('[data-ride]');
  if (!t) return;
  e.preventDefault();
  t.setPointerCapture(e.pointerId);
  touch.set(e.pointerId, t.dataset.ride);
  if (t.dataset.ride === 'burst') tapped = true;
  refreshKeys();
});
for (const k of ['pointercancel', 'lostpointercapture', 'pointerup'])
  document.addEventListener(k, (e) => {
    if (stick?.id === e.pointerId) releaseStick();
    if (touch.delete(e.pointerId)) refreshKeys();
  });
window.addEventListener('blur', () => {
  if (mode === 'race') pauseMenu();
  if (mode === 'replay') togglePlay(true);
  resetKeys();
});
document.addEventListener('visibilitychange', () => {
  if (document.hidden) {
    if (mode === 'race') pauseMenu();
    if (mode === 'replay') togglePlay(true);
    audio.mode('silent');
  } else
    audio.mode(
      mode === 'home' || mode === 'view'
        ? 'stable'
        : mode === 'results'
          ? 'results'
          : mode === 'race'
            ? 'race'
            : 'pause',
    );
});

function lineTags(x) {
  return (x.lines || [])
    .map((i) => {
      const l = S.lines[i];
      return `<span class="tag">${svg('Crown', 14)} ${l.name} · +3 ${labels[stats.indexOf(l.stat)]}</span>`;
    })
    .join(' ');
}
function heritage(x) {
  const founder = S.lines.find((l) => l.id === x.id);
  const label = founder
    ? `<small>Founder of the ${founder.name} line. Every future descendant inherits this bonus at birth.</small>`
    : x.wins >= 3
      ? btn('found', 'Found a bloodline', 'Crown')
      : `<small>${x.wins} of 3 wins to found a bloodline.</small>`;
  return `<div class="stack">${lineTags(x)}${label}</div>`;
}
function found() {
  panel(
    'found',
    'Found a bloodline',
    h().name + ' • ' + h().wins + ' wins',
    box(`<p>Your champion can pass down a permanent +3 bonus to a chosen attribute. Descendants gain up to six starting points per skill from bloodlines. Each line also adds 8 percentage points to their training rate for the final ${G.finalPoints} points, up to 100%.</p>
 <div><label for="line">Bloodline name</label><input id="line" maxlength="18" value="${h().name}"></div>
 <div><label for="gift">Inherited strength</label><select id="gift">${stats.map((k, i) => `<option value="${k}" ${h()[k] === Math.max(...stats.map((z) => h()[z])) ? 'selected' : ''}>${labels[i]}</option>`).join('')}</select></div>
 <p class="fine">A horse can establish one bloodline. The name and inherited strength are permanent.</p>`),
    { foot: btn('line', 'Found bloodline', 'Crown', 'primary') },
  );
}
function groom() {
  close();
  mode = 'groom';
  world.showcase = true;
  world.face = -0.22;
  world.grooming = true;
  world.zoomTo = innerWidth < innerHeight ? 1 : 0.86;
  world.angle = world.face;
  world.zoom = world.zoomTo;
  groomSpots = [
    [-0.19, 1.59, -0.8],
    [-0.32, 1.17, -0.47],
    [-0.34, 1.3, 0.07],
    [-0.29, 1.22, 0.67],
  ];
  game.innerHTML = `<div class="shade"></div><div class="field"><div class="ribbon">${svg('Paintbrush', 21)}<div><strong>Groom ${h().name}</strong><small id="bcount">0 / 4 brushed</small></div></div></div><div class="racetools">${ic('home', 'X', 'Back to stable', 'viewbtn')}</div>
 ${groomSpots.map((q, i) => `<button class="brushspot" data-go="brush.${i}" aria-label="Brush spot ${i + 1}">${svg('Sparkles', 20)}</button>`).join('')}
 <div class="groomfoot"><div><strong>Tap or brush across the gold spots</strong><small>Complete all four for +6 bond</small></div>${btn('quickbrush', 'Quick groom +3', 'Heart')}</div>`;
  world.draw(0);
  placeSpots();
}
function placeSpots() {
  groomSpots.forEach((pt, i) => {
    if (!pt) return;
    let button = $('[data-go="brush.' + i + '"]'),
      xy = world.project(...pt);
    if (button) {
      button.style.left = xy[0] + 'px';
      button.style.top = xy[1] + 'px';
    }
  });
}
function brush(i) {
  if (!groomSpots[i] || mode !== 'groom') return;
  const b = $('[data-go="brush.' + i + '"]');
  b.classList.add('touched');
  b.innerHTML = svg('Heart', 26);
  audio.fx('feed');
  groomSpots[i] = null;
  let left = groomSpots.filter(Boolean).length;
  $('#bcount').textContent = 4 - left + ' / 4 brushed';
  world.nuzzle = 1.75;
  if (!left) {
    $('[data-go="quickbrush"]').disabled = true;
    let current = groomSpots;
    setTimeout(() => {
      if (mode === 'groom' && current === groomSpots) finishBrush(6);
    }, 430);
  }
}
function finishBrush(add) {
  let x = h(),
    b = x.bond;
  if (!G.groom(S, x, add)) return home();

  audio.fx('reward');
  home();
  world.nuzzle = 1.75;
  save(x.name + ' is gleaming · Bond +' + (x.bond - b) + ' · Fatigue ' + x.fatigue + '%', 'Heart');
}
document.addEventListener('pointermove', (e) => {
  if (mode !== 'groom' || !e.buttons) return;
  groomSpots.forEach((pt, i) => {
    if (!pt) return;
    let xy = world.project(...pt);
    if (Math.hypot(xy[0] - e.clientX, xy[1] - e.clientY) < 31) brush(i);
  });
});

// Hold display selections only while the archive or its preview remains open.
let archive;
function newArchive() {
  const index = archiveIndex(S, family?.model || familyRecords(S));
  return { ...index, career: S, availablePage: 0, ownedPage: 0 };
}
function openArchive(kind, subject, founder, position) {
  if (archive?.career !== S) archive = newArchive();
  if (page === 'family') archive.returnTo = rememberPanel();
  if (kind || !archive.selected) {
    archive.selected = archive.select(kind || 'family', subject, founder);
    const i = archive.candidates[archive.selected.kind].findIndex((c) =>
      c.subjectId === archive.selected.subjectId && c.founderId === archive.selected.founderId);
    archive.availablePage = Math.max(0, Math.floor(i / 20));
  }
  estate(7);
  if (position) restorePanel(position);
}

function archiveReturn(id) {
  if (family) {
    const { returnTo } = archive;
    if (family.caller.page !== 'archive') archive = null;
    if (id && (family.view.key !== 'horse' || family.view.ids[0] !== id)) {
      family.trail.push({ ...returnTo, view: family.view });
      family.view = { key: 'horse', ids: [id], pages: {} };
      renderFamily();
    } else renderFamily(returnTo);
  } else openFamily(id);
}

function previewArchive() {
  const { entry, offer } = archive.display(archive.selected);
  archive.position = rememberPanel();
  close(true);
  mode = 'view';
  world.previewArchive(S, entry, archive.model);
  game.innerHTML = `<section class="tour preview" aria-label="Archive preview">
    <div class="tourhead">${btn('archive.back', 'Archive', 'ArrowLeft')}
      <h1>${entry.sample ? 'Sample only' : 'Free preview'}</h1>
      <div class="row">${ic('hidehud', 'EyeOff', 'Hide controls', 'viewbtn')}</div></div>
    <div class="tourfoot"><div class="preview-text">
      ${archive.caption(entry)}
      <small>${pricing(S, entry)}${entry.sample ? ' · ' + escapeText(offer.reason) : ''}</small></div>
      <div class="preview-actions">
        ${ic('far', 'Minus', 'Zoom out', 'viewbtn')}${ic('near', 'Plus', 'Zoom in', 'viewbtn')}
        ${btn('archive.review', 'Review order', '', 'primary', !offer.ok)}
        ${btn('archive.records', 'Back to records')}
      </div>
    </div></section>`;
  $('.tourhead .btn').focus({ preventScroll: true });
}

// Back should dismiss a pending order even in a standalone file. Never
// navigate away to cancel, and never restore an old quote on Forward.
window.addEventListener('popstate', () => {
  if (page === 'archive-review' && !history.state?.archiveReview) handle('archive.cancel');
});
function leaveReview() {
  if (history.state?.archiveReview) history.back();
}

function reviewArchive() {
  const { offer } = archive.display(archive.selected);
  if (!offer?.ok) return;
  archive.review = offer;
  archive.reviewPosition = rememberPanel();
  try {
    if (!history.state?.archiveReview) history.pushState({ archiveReview: true }, '');
  } catch {
    // Embedded readers can disable history. In-page Cancel and Escape still work.
  }
  const label = offer.slot ? 'Additional bay' : 'Furnished wing with first display';
  panel('archive-review', 'Review order', label,
    box(`<div class="archive-mount">${archive.caption(offer.entry)}</div>
      <p>The inscription is permanent. Names and results are fixed today, even after renaming or retirement.
      This decoration has no effect on races. Older versions cannot verify this purchase.</p>
      <div id="archive-error" role="alert"></div>`),
    {
      size: 'mid book', back: 'archive.cancel',
      foot: `<div class="review-balance">Balance ${money(offer.balance)}<br>
        <strong class="gold">Leaves ${money(offer.balance - offer.price)}</strong></div>` +
        btn('archive.cancel', 'Cancel', 'ArrowLeft') +
        btn('archive.confirm', 'Confirm · ' + money(offer.price), 'Check', 'primary'),
    });
}

function commitArchive() {
  if (page !== 'archive-review' || !archive.review) return;
  const result = G.persistArchive(S, archive.review);
  if (!result.ok) {
    $('#archive-error').innerHTML = `<p class="warning">${escapeText(result.reason)} Export your existing career before retrying.</p>
      ${btn('export', 'Export save', 'Download')}`;
    $('#archive-error').scrollIntoView({ block: 'nearest' });
    return;
  }
  // persistArchive already validated, awarded milestones and saved exactly once.
  const { slot } = archive.review;
  const { selected, returnTo } = archive;
  leaveReview();
  S = result.career;
  if (dam) dam = find(dam.id);
  if (sire) sire = find(sire.id);
  confirmData = null;
  if (family) Object.assign(family, { career: S, model: familyRecords(S) });
  home(true);
  archive = { ...newArchive(), returnTo, receipt: slot, ownedPage: Math.floor(slot / 20) };
  openArchive(selected.kind, selected.subjectId, selected.founderId);
  $('.archive-mount button[data-go^="archive.visit."]').focus();
  pop('Bay ' + (slot + 1) + ' saved', 'BookOpen');
}

function archiveAction(key, ...args) {
  if (key === 'pick') {
    const [kind, id, founder] = args;
    return openArchive(kind, +id, founder ? +founder : null);
  }
  if (key === 'horse' && world.tour) {
    return betweenScenes('Opening family records…', () => {
      home(true);
      openArchive();
      archiveReturn(+args[0]);
    });
  }
  if (archive?.career !== S) return;
  switch (key) {
    case 'kind':
      return openArchive(args[0], null, null, rememberPanel());
    case 'page': {
      const [list, number] = args;
      archive[list + 'Page'] = +number;
      estate(7);
      const group = $(`[data-list="${list}"]`);
      group.tabIndex = -1;
      group.focus({ preventScroll: true });
      group.scrollIntoView({ block: 'start' });
      return;
    }
    case 'visit':
      archive.position = rememberPanel();
      return tour(7, +args[0]);
    case 'preview':
      if (page === 'estate') return previewArchive();
      break;
    case 'back':
      home(true);
      return openArchive(null, null, null, archive.position);
    case 'records':
    case 'horse':
      if (world.tour) {
        home(true);
        openArchive(null, null, null, archive.position);
      }
      return archiveReturn(+args[0]);
    case 'review':
      if (page !== 'archive-review') return reviewArchive();
      break;
    case 'cancel': {
      if (page !== 'archive-review') return;
      leaveReview();
      archive.review = null;
      if (world.tour) {
        close(true);
        $('.preview-actions [data-go="archive.review"]').focus();
      } else openArchive(null, null, null, archive.reviewPosition);
      return;
    }
    case 'confirm':
      return commitArchive();
  }
}

// Estate market, racing colours, staff and honours
const tabs = [
  ['Sales', 'Gem'],
  ['Staff', 'BriefcaseBusiness'],
  ['Colours', 'Palette'],
  ['Invitational', 'Trophy'],
  ['Buildings', 'Castle'],
  ['Ledger', 'ScrollText'],
  ['Legends', 'Award'],
  ['Archive', 'BookOpen'],
];
let breedingPlan = 0,
  showTier = 0,
  modelId = 0,
  alloy = 0;
const seasonLeft = () => 6 - (S.week % 6);
const balance = () => `<span class="bal">${coin(S.funds)}</span>`;
const medal = (n, size = 23) =>
  `<span class="prizecup" style="color:${['#e2a472', '#d4e5ec', '#ffd680'][n]}">${svg('Trophy', size, 1.6)}</span>`;
function tour(tab, slot) {
  if (tab === 7 && slot == null) archive.position = rememberPanel();
  betweenScenes('Visiting ' + S.stable + '…', () => {
    close(tab === 7);
    mode = 'view';
    if (S.book.archive && !archive) archive = newArchive();
    world.estate(S, archive?.model);
    if (slot != null) world.tour.visit(world.tour.stops.findIndex((stop) => stop.type === 'archive'), slot);
    game.innerHTML = `<section class="tour" aria-label="Estate tour">
      <div class="tourhead">
        ${btn('endtour.' + tab, 'Estate', 'ArrowLeft')}
        <div class="tourtitle"><small>${seasons[Math.floor(S.week / 6) % 4]} · Year ${G.year(S.week)}</small>
          <h1>${escapeText(S.stable)} Estate</h1></div>
        <div class="row">${ic('hidehud', 'EyeOff', 'Hide controls', 'viewbtn')}${ic('full', 'Maximize', 'Full screen', 'viewbtn')}</div>
      </div>
      <div class="tourfoot">
        <div class="tourhint">${svg('Rotate3d', 18)} Drag to rotate</div>
        <div class="tourcenter"><div class="touritem" aria-live="polite"></div>
          <nav aria-label="Views of your estate">${world.tour.stops.map(({ name, icon }, i) =>
            `<button data-go="visit.${i}" title="${name}" aria-label="${name}">${svg(icon, 18)}<span>${name}</span></button>`).join('')}</nav>
        </div>
        <div class="row">${ic('far', 'Minus', 'Zoom out', 'viewbtn')}${ic('near', 'Plus', 'Zoom in', 'viewbtn')}</div>
      </div>
    </section>`;
    showStop();
    $('.tourhead .btn').focus({ preventScroll: true });
  });
}
function showStop() {
  const { stop, index, item, metal } = world.tour.current;
  document.querySelectorAll('.tour nav button').forEach((button, i) => {
    button.setAttribute('aria-pressed', String(stop === world.tour.stops[i]));
  });
  const many = item && stop.items.length > 1;
  $('.tour').classList.toggle('in-archive', stop.type === 'archive');
  if (stop.type === 'archive') {
    $('.touritem').innerHTML = `
      ${many ? ic('subject.-1', 'ChevronLeft', 'Previous bay', 'viewbtn') : ''}
      <div class="bay-copy"><small>Bay ${index + 1} / ${stop.items.length} · ${date(item.week)}</small>
      ${archive.caption(item, true)}</div>
      ${many ? ic('subject.1', 'ChevronRight', 'Next bay', 'viewbtn') : ''}`;
    return;
  }
  const detail = item && (metal || (ready(item) ? coats[item.color][0] + ' · ' + age(item) : 'Foal'));
  $('.touritem').innerHTML = !item ? '' : `
    ${many ? ic('subject.-1', 'ChevronLeft', 'Previous ' + (metal ? 'sculpture' : 'horse'), 'viewbtn') : ''}
    <div><b>${escapeText(item.name)}</b><small>${detail} &nbsp; · &nbsp; ${index + 1} / ${stop.items.length}</small></div>
    ${many ? ic('subject.1', 'ChevronRight', 'Next ' + (metal ? 'sculpture' : 'horse'), 'viewbtn') : ''}`;
}
function visitStop(id, step = 0) {
  const tour = world.tour, { index, stop } = tour.current;
  const n = stop.items?.length || 1;
  tour.visit(id, step ? (index + step + n) % n : 0);
  world.face = 0;
  world.zoomTo = 1;
  showStop();
  if (step) $('.touritem [data-go="subject.' + step + '"]')?.focus({ preventScroll: true });
}
function estate(tab = 0) {
  const nav = `<div class="eshopnav">${tabs.map(([label, icon], i) => `<button data-go="shop.${i}" aria-pressed="${tab === i}" class="${tab === i ? 'sel' : ''}">${svg(icon, 16)}${label}</button>`).join('')}</div>`;
  if (tab !== 7) family = archive = null;
  const content = tab === 7 ? archiveView(S, archive, { btn, portrait, svg }) :
    [sales, staff, styles, showRoom, buildings, ledger, legends][tab]();
  panel('estate', escapeText(S.stable) + ' Estate', timing(), nav + content, { size: 'large shop', back: tab === 7 && family ? 'archive.records' : 'close' });
  const head = $('.modalhead .grow');
  head.insertAdjacentHTML(
    'afterend',
    btn('tour.' + tab, 'View estate', 'Camera', 'primary tourlink') +
      `<button class="shopmoney" data-go="shop.5" title="Estate ledger">${balance()}</button>`,
  );
}
function sales() {
  const remaining = seasonLeft();
  return `<div class="shopintro"><div><h3>Thoroughbred sale</h3><p>Three new two-year-olds every season. Inspect their potential or bid on form.</p></div>${tag(svg('Clock', 14) + ' New lots in ' + remaining + (remaining === 1 ? ' week' : ' weeks'))}</div>
 <div class="lotgrid">${[0, 1, 2]
   .map((i) => {
     const l = G.lot(S, i),
       x = l.x;
     return `<article class="lot tone${i}"><div class="lotimg">${portrait(x)}<span class="cap">Lot 0${i + 1} · ${G.tiers[i]}</span><strong>${mean(x)}<small>OVR</small></strong></div>
 <div class="lotcopy"><h3>${x.name}</h3><small>${coats[x.color][0]} · ${x.sex} · ${x.preferred}</small>
 <div class="between">${tag(x.style)}<span>${labels[l.specialty]} ${x[stats[l.specialty]]}</span></div>
 <div class="between price"><small>${l.sold ? (l.sold.won ? 'Won by you' : 'Sold to rival') : 'Reserve'}</small><b class="row">${coin(l.sold?.price ?? l.reserve)}</b></div>
 ${l.sold ? (l.sold.won ? btn('showhorse.' + l.sold.horse, 'View horse', 'Eye') : btn('close', 'Sale closed', 'LockKeyhole', '', true)) : btn('lot.' + l.id, l.scouted ? 'View report' : 'View lot', 'ArrowRight', 'lotbtn')}</div></article>`;
   })
   .join(
     '',
   )}</div><div class="shopbottom">${svg('Info', 16)} One sealed bid per lot. No resale. All purchases start with two drills and the usual career limits.</div>`;
}
function lotDetail(id) {
  const l = G.lot(S, id % 3);
  if (!l || l.id !== id || l.sold) return estate();
  const x = l.x,
    limit = Math.min(l.top, l.reserve + l.step * Math.floor((S.funds - l.reserve) / l.step));
  const stop = G.allocationStop(S);
  const locked = !!stop || limit < l.reserve || S.horses.filter((a) => !G.retired(S, a)).length >= 200;
  panel(
    'market',
    x.name,
    'Lot 0' + (l.i + 1) + ' • ' + G.tiers[l.i] + ' • ' + money(S.funds) + ' coins',
    `<div class="split"><div class="stack"><div class="row"><div class="saleportrait">${portrait(x)}</div><div><strong>${coats[x.color][0]} ${x.sex.toLowerCase()}</strong><p>${x.style} · ${x.preferred} · Age 2</p></div></div>
 ${statrow(labels.map((n, i) => [n, x[stats[i]]]))}
 <div class="pad stack"><b class="row gold">${svg('ScrollText', 18)} Inspection report</b>
 ${l.scouted ? `<p>${x.curve} development · ${x.limit} total potential<br>${coatGene(x)}</p>${stats.map((k, i) => `<div class="ceiling"><span>${labels[i]}</span><div><i style="width:${x.caps[i]}%"></i><b style="width:${x[k]}%"></b></div><strong>${x[k]} / ${x.caps[i]}</strong></div>`).join('')}<p><b>${talents[x.ability][0]}</b> · ${talents[x.ability][1]}</p>` : `<p>Reveal inherited talent, coat genes, development curve and exact ceilings before bidding. The inspection fee is nonrefundable.</p>${btn('inspectlot.' + id, 'Inspect ' + coin(350), 'Eye', '', !!stop || S.funds < 350)}`}
 </div></div><div class="stack lotbid">
 <h3>Set your maximum</h3><p>One rival has submitted a sealed bid. Ties go to the rival. Win for one increment above their bid, or the reserve if higher. A losing bid costs nothing.</p>
 ${row('Reserve', tag(coin(l.reserve)))}${row('Increment', tag(coin(l.step)))}
 ${locked ? `<p class="warning">${stop || (limit < l.reserve ? 'You need ' + money(l.reserve - S.funds) + ' more coins to bid.' : 'All racing stalls are full.')}</p>` : `<label for="bidlimit">Maximum bid</label><div class="between bidset">${ic('lessbid', 'Minus', 'Decrease bid')}<b id="offer">${coin(l.reserve)}</b>${ic('morebid', 'Plus', 'Increase bid')}</div><input id="bidlimit" type="range" min="${l.reserve}" max="${limit}" step="${l.step}" value="${l.reserve}"><p class="fine" id="remainder">At least ${money(S.funds - l.reserve)} coins left after purchase.</p>`}
 </div></div>`,
    {
      size: 'wide',
      back: 'estate',
      foot:
        btn('estate', 'Sale ring', 'ArrowLeft') +
        btn('bid.' + id, 'Review bid', 'Check', 'primary', locked),
    },
  );
}
function bidReadout() {
  const n = +$('#bidlimit').value;
  $('#offer').innerHTML = coin(n);
  $('#remainder').textContent = 'At least ' + money(S.funds - n) + ' coins left after purchase.';
}
document.addEventListener('input', (e) => {
  if (e.target.id === 'bidlimit') bidReadout();
});
function staff() {
  return `<div class="shopintro"><div><h3>Six-week contracts</h3><p>Staff work across the stable. Pay once upfront. Contracts expire without renewal.</p></div>${tag(2 - G.availableJobs(S) + ' / 2 hired')}</div>
 <div class="stack">${G.crew
   .map(([name, icon, cost, effect], i) => {
     const active = G.hired(S, i),
       weeks = S.book.staff[i] - S.week;
     return `<div class="pad staffrow"><span class="tint">${svg(icon, 26)}</span><div class="grow"><b>${name}</b><p>${effect}</p></div>${active ? tag(weeks + ' wk left · Active') : btn('hire.' + i, 'Hire ' + coin(cost), '', '', !G.availableJobs(S) || S.funds < cost)}</div>`;
   })
   .join('')}</div>
 <div class="shopbottom">${svg('CalendarDays', 16)} Weeks pass when you train, race, breed or rest. Previewing future weeks is free.</div>`;
}
function styles() {
  return `<div class="shopintro"><div><h3>Estate collections</h3><p>Preview the barn, fencing, leg wraps and matching race silks. Owned sets switch freely.</p></div>${tag(svg('Star', 14) + ' ' + S.book.stars + ' stars')}</div>
 <div class="collections">${G.designs
   .map(
     (d, i) => `<button class="scheme ${i === S.book.style ? 'active' : ''}" data-go="look.${i}">
 <div class="sample" style="--wall:${d.colors[0]};--roof:${d.colors[1]};--wood:${d.colors[2]};--metal:${d.colors[3]}">
 <svg viewBox="0 0 180 86" width="100%" height="83" aria-hidden="true"><path d="M17 36H163V86H17Z" fill="var(--wall)"/><path d="M28 11H152L174 37H6Z" fill="var(--roof)"/><path d="M60 15H120L131 30V86H49V30Z" fill="var(--wall)"/><path d="M42 32L59 10H121L138 32H129L116 16H64L51 32Z" fill="var(--metal)"/><path d="M65 38H115V86H65ZM25 46H41V63H25ZM139 46H155V63H139Z" fill="var(--wood)"/><path d="M65 38L115 86M115 38L65 86M90 38V86" stroke="var(--metal)" stroke-width="3"/></svg></div>
 <b>${d.name}</b><small>${i === S.book.style ? 'Equipped' : S.book.styles.includes(i) ? 'Owned' : (d.stars ? d.stars + ' ★ · ' : '') + money(d.cost) + ' coins'}</small><span>${svg('Eye', 16)} Preview</span></button>`,
   )
   .join('')}</div>
 <p class="fine">Choose Rosehill to use your custom silks from Buildings. Collections are permanent and cosmetic.</p>`;
}
function previewStyle(i) {
  close();
  mode = 'view';
  world.stable(h(), i, S.silk);
  world.showcase = true;
  const d = G.designs[i],
    owned = S.book.styles.includes(i),
    err = G.designStop(S, i);
  game.innerHTML = `<div class="shade"></div><div class="field"><div class="ribbon"><span class="gold">${svg('Palette', 22)}</span><div><strong>${d.name}</strong><small>Preview · Drag to rotate</small></div></div></div><div class="racetools">${ic('endlook', 'X', 'Close preview', 'viewbtn')}</div>
 <div class="groomfoot designfoot"><div><strong>${err || d.text}</strong><small>${owned ? 'Owned' : money(d.cost) + ' coins · Balance ' + money(S.funds)}</small></div>${btn('wear.' + i, owned ? 'Equip' : 'Buy & equip', 'Check', 'primary', !!err)}</div>`;
}
function buildings() {
  return `<div class="shopintro"><div><h3>Stable improvements</h3><p>Permanent upgrades for all your horses.</p></div></div>
 <div class="split"><div>${box(G.facilities.map(([n, d, i, c], idx) => tile('buy.' + idx, i, n, d, S.upgrades[idx] ? tag('Built') : tag(coin(c)), !!S.upgrades[idx] || S.funds < c)).join(''))}</div>
 <div class="stack"><div><label for="estateName">Estate name</label><input id="estateName" maxlength="18" value="${S.stable}"></div>
 <div><label>Jockey silks · Rosehill</label><div class="silks">${silks.map(([a, b], i) => `<button aria-label="Silks ${i + 1}" data-go="silk.${i}" class="silk ${S.silk === i ? 'on' : ''}" style="--s1:${a};--s2:${b}">${S.silk === i ? svg('Check') : ''}</button>`).join('')}</div></div><p class="fine">Applying custom silks switches to the Rosehill collection.</p>
 ${btn('saveestate', 'Apply changes', 'Check', 'primary')}</div></div>`;
}
function ledger() {
  const b = S.book,
    annual = b.yearlies[G.year(S.week)] || { earned: 0, spent: 0 },
    net = annual.earned - annual.spent;
  return `<div class="shopintro"><div><h3>Year ${G.year(S.week)} accounts</h3><p>Estate balance at upgrade or opening · ${money(b.opening)}. Lifetime income ${money(b.earned)}, spending ${money(b.spent)}.</p></div></div>
 ${statrow([
   ['Income', money(annual.earned)],
   ['Spending', money(annual.spent)],
   ['Net', money(net)],
   ['Balance', money(S.funds)],
 ])}
 ${cap('Latest transactions')}${b.ledger.length ? `<table class="accounts"><tr><th>Date</th><th>Detail</th><th>Coins</th><th>Balance</th></tr>${b.ledger.map((e) => `<tr><td>Y${G.year(e.week)} W${G.week(e.week)}</td><td>${e.label}</td><td class="${e.amount > 0 ? 'mint' : 'gold'}">${e.amount > 0 ? '+' : ''}${money(e.amount)}</td><td>${money(e.balance)}</td></tr>`).join('')}</table>` : '<p>Race prizes, achievements and purchases will appear here. The book keeps the latest 80 transactions.</p>'}`;
}

function showRoom() {
  const b = S.book,
    booked = G.hosted(S),
    tier = booked ? booked.tier : showTier;
  const d = G.shows[tier],
    c = G.showCourse(S, tier, booked?.title || S.stable.slice(0, 14) + ' Cup');
  const block = G.stop(S, h()) || (h().energy < 45 ? 'Your horse needs 45 energy.' : '');
  const hall = b.honours
    .map(
      (e) =>
        `<div class="line">${medal(e.tier)}<span class="grow"><strong>${e.title}</strong><small>${e.name} · ${e.venue} · Y${G.year(e.week)} W${G.week(e.week)}</small></span><b>${rank(e.place)}</b>${tag('+' + e.stars + ' ★')}</div>`,
    )
    .join('');
  return `<div class="shopintro"><div><h3>Host an Invitational</h3><p>Put your name on the track. Earn stars instead of a purse, once per season.</p></div>${tag(svg('Star', 15) + b.stars + ' stars')}</div>
 <div class="split"><div class="stack">
 ${
   booked
     ? `<div class="pad row">${medal(tier, 32)}<div><b>${booked.title}</b><small>${d[0]} · ${booked.done ? 'Completed' : 'Booked · ' + seasonLeft() + ' wk remaining'}</small></div></div>`
     : `<div class="choice">${G.shows.map(([n], i) => `<button class="${i === tier ? 'on' : ''}" data-go="division.${i}">${n}</button>`).join('')}</div>
 <div><label for="eventName">Race name</label><input id="eventName" maxlength="18" value="${c.title}"></div>`
 }
 <div class="pad stack"><div class="between"><strong>${c.venue}</strong>${tag(c.level + ' OVR')}</div>
 <p>${c.distance} m · ${c.going} · ${d[0]} field</p>${statrow([
   ['Finish', d[3] + ' ★'],
   ['2nd or 3rd', d[3] * 2 + ' ★'],
   ['Victory', d[3] * 3 + ' ★'],
 ])}
 <p class="fine">12 stars unlock Imperial Night and silver sculptures. At 30, commission gold sculptures. Stars are permanent.</p></div>
 ${!booked?.done ? `<p class="${block ? 'warning' : 'fine'}">${block || h().name + ' · ' + mean(h()) + ' OVR · ' + h().energy + '% energy'}<br>Race before the season ends in ${seasonLeft()} wk. Sponsorship is nonrefundable.</p>` : ''}
 ${booked ? (booked.done ? '<p>Next booking opens in ' + seasonLeft() + ' wk.</p>' : btn('showentry', 'Enter your race', 'Flag', 'primary', !!block)) : btn('sponsor', 'Sponsor ' + coin(d[1]), 'Crown', 'primary', !!block || S.funds < d[1])}</div>
 <div><div class="between"><b>Roll of honour</b>${tag(b.champions + ' wins · ' + b.shows + (b.shows === 1 ? ' start' : ' starts'))}</div>
 ${hall ? `<div class="roll">${hall}</div>` : `<div class="pad center blankcup">${medal(tier, 64)}<h3>Your first trophy</h3><p>Choose a field and name a race. Every finish earns drills and a place in your estate’s history. The venue changes each season.</p></div>`}</div></div>`;
}
let pendingName = '';
function legends() {
  const horses = S.horses.filter(ready);
  if (!horses.some((x) => x.id === modelId)) modelId = h().id;
  const x = find(modelId),
    reason = G.artStop(S, x, alloy),
    item = G.metals[alloy];
  return `<div class="shopintro"><div><h3>Hall of Legends</h3><p>Commission a 3D sculpture of any retiree or three-time winner. Each plaque preserves their record at casting.</p></div>${tag(svg('Star', 14) + S.book.stars + ' stars')}</div>
 <div class="split"><div class="stack">
 <div><label for="model">Horse</label><select id="model">${horses.map((o) => `<option value="${o.id}" ${o.id === modelId ? 'selected' : ''}>${o.name} · ${o.wins} wins${G.retired(S, o) ? ' · Retired' : ''}</option>`).join('')}</select></div>
 ${G.metals.map(([label, price, req], i) => `<button class="course ${i === alloy ? 'on' : ''}" data-go="alloy.${i}">${medal(i)}<span class="grow">${label}<small>${req ? req + ' stars required' : 'Open commission'}</small></span>${tag(G.artStop(S, x, i) === 'Owned' ? 'Owned' : coin(price))}</button>`).join('')}
 ${btn('sculpture.' + x.id + '.' + alloy, reason === 'Owned' ? 'View sculpture' : 'Preview in 3D', 'Eye', 'primary')}</div>
 <div><b>Collection · ${S.book.art.length}</b><div class="roll">${
   S.book.art
     .slice()
     .reverse()
     .map(
       (a) =>
         `<button class="tile" data-go="sculpture.${a.horse}.${a.metal}">${medal(a.metal)}<span class="grow">${a.name}<small>${G.metals[a.metal][0]} · ${a.wins} wins</small></span>${arrow()}</button>`,
     )
     .join('') ||
   `<div class="pad center blankcup">${medal(alloy, 57)}<h3>${item[0]}</h3><p>${reason || 'Ready to commission'}</p><small>Preview any horse for free. Earn stars by hosting Invitationals.</small></div>`
 }</div></div></div>`;
}
document.addEventListener('change', (e) => {
  if (e.target.id === 'model') {
    modelId = +e.target.value;
    estate(6);
  }
});
function viewArt() {
  close();
  mode = 'view';
  const x = find(modelId),
    record = S.book.art.find((a) => a.horse === modelId && a.metal === alloy);
  world.exhibit(x, S.book.style, S.silk, alloy, record);
  const reason = G.artStop(S, x, alloy),
    item = G.metals[alloy];
  game.innerHTML = `<div class="shade"></div><div class="field"><div class="ribbon">${medal(alloy)}<div><strong>${record?.name || x.name}</strong><small>${item[0]} · Drag to rotate</small></div></div></div><div class="racetools">${ic('gallery', 'X', 'Return to gallery', 'viewbtn')}</div>
 <div class="groomfoot designfoot"><div><strong>${record ? 'Hall of Legends' : reason || 'Ready to cast'}</strong><small>${record ? timing(record.week) : money(item[1]) + ' coins · Balance ' + money(S.funds)}</small></div>${record ? btn('gallery', 'Collection', 'ArrowLeft') : btn('castart', 'Commission', 'Award', 'primary', !!reason)}</div>`;
}
function shopAction(k, n, arg) {
  let b = S.book;
  switch (k) {
    case 'tour':
      tour(n);
      break;
    case 'endtour':
      betweenScenes('Returning to the stables…', () => {
        home(n === 7);
        if (n === 7) openArchive(null, null, null, archive.position);
        else estate(n);
      });
      break;
    case 'visit':
      visitStop(n);
      break;
    case 'subject':
      visitStop(world.tour.stops.indexOf(world.tour.current.stop), n);
      break;
    case 'hidehud':
      $('.tour').classList.add('hidden');
      break;
    case 'shop':
      if (n === 7) return openArchive();
      if (n === 6) {
        modelId = h().id;
        alloy = 0;
      }
      estate(n);
      break;
    case 'gallery':
      home();
      estate(6);
      break;
    case 'alloy':
      alloy = n;
      estate(6);
      break;
    case 'sculpture':
      modelId = n;
      alloy = +arg;
      viewArt();
      break;
    case 'castart':
      confirm(
        'Commission this sculpture?',
        G.metals[alloy][0] +
          ' · ' +
          money(G.metals[alloy][1]) +
          ' coins. The plaque preserves ' +
          find(modelId).name +
          '’s current name and record.',
        'orderart',
        'Commission',
        'sculpture.' + modelId + '.' + alloy,
      );
      break;
    case 'orderart':
      if (G.cast(S, find(modelId), alloy)) {
        save();
        audio.fx('reward');
        viewArt();
      }
      break;
    case 'lot':
      lotDetail(n);
      break;
    case 'inspectlot':
      if (G.inspect(S, n)) {
        save();
        renderStable();
        lotDetail(n);
      }
      break;
    case 'lessbid':
    case 'morebid':
      if (k === 'lessbid') $('#bidlimit').stepDown();
      else $('#bidlimit').stepUp();
      bidReadout();
      break;
    case 'bid': {
      let max = +$('#bidlimit').value,
        l = G.lot(S, n % 3);
      confirm(
        'Bid for ' + l.x.name + '?',
        'Your limit is ' +
          money(max) +
          ' coins. This is your only bid. A win adds this horse to your stable immediately.',
        'commitbid.' + n + '.' + max,
        'Submit bid',
        'lot.' + n,
      );
      break;
    }
    case 'commitbid': {
      const l = G.lot(S, n % 3),
        result = G.bid(S, n, +arg);
      if (!result) {
        estate();
        break;
      }
      if (result.won) audio.fx('reward');
      save();
      renderStable();
      panel(
        'purchased',
        result.won ? 'Welcome, ' + h().name : 'Outbid',
        G.tiers[l.i] + ' • Lot 0' + (l.i + 1),
        box(
          `<div class="row"><div class="saleportrait">${portrait(l.x)}</div><div><h3>${money(result.price)} coins</h3><p>${result.won ? 'Your new horse is ready to race.' : l.x.name + ' went to a rival. Your bid cost nothing.'}</p></div></div>${row('Balance', balance())}`,
        ),
        {
          back: 'estate',
          foot:
            btn('estate', 'Sale ring', 'ChevronLeft') + btn('close', 'Stable', 'ArrowRight', 'primary'),
        },
      );
      break;
    }
    case 'hire':
      confirm(
        'Hire ' + G.crew[n][0].toLowerCase() + '?',
        G.crew[n][3] + ' Pay ' + money(G.crew[n][2]) + ' now for six weeks. No automatic renewal.',
        'contract.' + n,
        'Hire',
        'shop.1',
      );
      break;
    case 'contract':
      if (G.hire(S, n)) {
        save();
        renderStable();
        audio.fx('reward');
      }
      estate(1);
      break;
    case 'look':
      previewStyle(n);
      break;
    case 'endlook':
      home();
      estate(2);
      break;
    case 'wear':
      if (b.styles.includes(n)) {
        handle('equip.' + n);
        break;
      }
      confirm(
        'Buy ' + G.designs[n].name + '?',
        'Pay ' +
          money(G.designs[n].cost) +
          ' coins to permanently own this estate and its racing colours.',
        'equip.' + n,
        'Buy & equip',
        'look.' + n,
      );
      break;
    case 'equip':
      if (G.equip(S, n)) {
        audio.fx('reward');
        save(G.designs[n].name + ' equipped', 'Palette');
      }
      home();
      break;
    case 'division': {
      const name = $('#eventName')?.value;
      showTier = n;
      estate(3);
      if (name) $('#eventName').value = name;
      break;
    }
    case 'sponsor':
      pendingName = clean($('#eventName').value);
      if (!pendingName) return pop('Enter a race name first.', 'Info');
      confirm(
        'Host ' + pendingName + '?',
        'Pay ' +
          money(G.shows[showTier][1]) +
          ' coins now. Race before the season ends in ' +
          seasonLeft() +
          ' wk or forfeit the fee. This race pays stars instead of prize money.',
        'book.' + showTier,
        'Sponsor race',
        'shop.3',
      );
      break;
    case 'book':
      if (G.commission(S, h(), n, pendingName)) {
        save();
        renderStable();
        audio.fx('reward');
      }
      estate(3);
      break;
    case 'showentry':
      if (G.hosted(S) && !G.hosted(S).done) {
        weekView = S.week;
        selectedCourse = 13 + G.hosted(S).tier;
        entry();
      }
      break;
    default:
      return false;
  }
}

init();
