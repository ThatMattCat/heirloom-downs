import * as G from './career.js';
import { familyRecords } from './family.js';

// Only generated action names and numeric IDs go in data-go. Treat all labels as text.
export const escapeText = (value) => String(value).replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');
export const date = (week) => week == null ? 'Date unknown' : 'Y' + G.year(week) + ' · W' + G.week(week);
const origin = {
  founder: 'Estate founder', auction: 'Auction purchase', foal: 'Homebred',
  rescue: 'Rescue', unknown: 'Origin unknown',
};

// The profile has no open book. Read the validated registration directly
// without walking the action history. Older saves need the book's provenance rules.
export function profileOrigin(s, id) {
  const source = s.journal
    ? s.journal.origins.find(o => o.id === id)?.source
    : familyRecords(s).facts.get(id)?.source;
  return origin[source] ?? origin.unknown;
}

const section = (text) => `<h4 class="cap gold">${text}</h4>`;
export const suffix = (count, noun) => escapeText(count) + ' ' + noun + (count === 1 ? '' : 's');
export const gradeLabel = ({ graded, gradeUnknown }) => graded == null ? 'Unknown' : gradeUnknown ? '1+' : graded;

export function pages(items, number, render, action, label) {
  const last = Math.ceil(items.length / 20) - 1;
  const start = number * 20;
  const content = items.slice(start, start + 20).map((v, i) => render(v, start + i)).join('');
  if (last < 1) return content;
  return content + `<nav class="book-pager" aria-label="${label}">
    <button class="btn" data-go="${action}.${number - 1}" ${number ? '' : 'disabled'}>Previous</button>
    <span role="status">${number + 1} / ${last + 1}</span>
    <button class="btn" data-go="${action}.${number + 1}" ${number < last ? '' : 'disabled'}>Next</button>
  </nav>`;
}

// One cursor per visible list. The journal index is shared across detail pages and search.
export function familyView(s, records, view, { svg, portrait, statrow, btn, labels, links }) {
  const { horses, facts, lines } = records;
  const list = (key, title, items, render, empty = '') => `<section class="book-list" data-list="${key}">
    ${section(title)}${items.length
      ? pages(items, view.pages[key] || 0, render, 'family.page.' + key, title)
      : `<p>${empty}</p>`}</section>`;
  const skill = (line) => labels[G.stats.indexOf(line.stat)];
  const name = (id) => escapeText(horses.get(id).name);
  const state = (h) => G.retired(s, h) ? 'Retired' : s.week < h.available ? 'Foal in waiting' : 'Active';
  const champion = (id) => facts.get(id).champion
    ? `<span class="book-rosette">${svg('Award', 19)} Gold Cup winner</span>` : '';
  const runner = (id, role = '') => {
    const h = horses.get(id);
    if (!h) return `<p class="pad">Hired sire · ${escapeText(G.studs.find((x) => x.id === id)?.name)}</p>`;
    const f = facts.get(id);
    return `<button class="tile" data-go="family.horse.${id}">${portrait(h)}
      <span class="grow">${role ? `<small class="gold">${role}</small>` : ''}
        ${name(id)} <small>#${id} · Gen ${escapeText(h.generation)} · ${origin[f.source]} · ${state(h)} · ${suffix(h.wins, 'win')}</small>
        ${champion(id)}</span>${svg('ChevronRight', 17)}</button>`;
  };
  const lineLink = (line) => `<button class="tile" data-go="family.line.${line.index}">
    <span class="tint">${svg('GitFork')}</span><span class="grow">${escapeText(line.name)} · ${skill(line)}
    <small>Founded by ${name(line.id)} · ${suffix(line.carriers.length, 'carrier')} · ${suffix(line.winners.length, 'winner')}</small>
    </span>${svg('ChevronRight', 17)}</button>`;
  const pathLink = (id, founder, line, text) => btn(
    'family.path.' + id + '.' + founder + (line == null ? '' : '.' + line), text, 'GitFork',
  );

  function results() {
    const { filter, query, retired } = view;
    const search = query.trim().toLowerCase();
    const matches = (id, byLine = false) => {
      const h = horses.get(id);
      const f = facts.get(id);
      return (!retired || G.retired(s, h)) && (!search ||
        f.aliases.some((n) => String(n).toLowerCase().includes(search)) ||
        (byLine && h.lines.some((i) => lines[i].name.toLowerCase().includes(search))));
    };
    if (filter === 'lines') {
      const found = lines.filter((l) => matches(l.id) ||
        ((!retired || G.retired(s, horses.get(l.id))) && l.name.toLowerCase().includes(search)));
      return list('index', 'Named lines · ' + found.length, found, lineLink, lines.length
        ? 'No lines match this search. Retired filters by the line founder.'
        : 'No named lines yet. Win three races with one horse to found a line from its profile.');
    }
    const found = s.horses.filter((h) => matches(h.id, true) &&
      (filter !== 'winners' || h.wins > 0) &&
      (filter !== 'founders' || facts.get(h.id).founder || lines.some((l) => l.id === h.id)));
    return list('index', 'Horses · ' + found.length, found, (h) => runner(h.id), 'No horses match these filters.');
  }

  function index() {
    return `<div class="stack">
      <p>Free for every generation. ${s.totals.foals ? 'Choose a horse to follow its family or racing career.'
        : 'No foals yet. You can already explore the founding stock.'}</p>
      <div class="choice book-filters" role="group" aria-label="Find records">
        ${['All', 'Founders', 'Lines', 'Winners'].map((label) => {
          const key = label.toLowerCase(), on = key === view.filter;
          return `<button class="${on ? 'on' : ''}" aria-pressed="${on}" data-go="family.filter.${key}">${label}</button>`;
        }).join('')}
      </div>
      <div class="book-find"><div><label for="family-name">Current, former or line name</label>
        <input id="family-name" type="search" value="${escapeText(view.query)}" maxlength="100" autocomplete="off"></div>
        <label><input type="checkbox" id="family-retired" ${view.retired ? 'checked' : ''}> Retired only</label></div>
      <div id="family-results" aria-live="polite">${results()}</div>
    </div>`;
  }

  function horse(id) {
    const h = horses.get(id), f = facts.get(id);
    const race = records.eligible('racing', id);
    const choices = records.choices(id, false);
    const pairs = choices.filter((c) => c.kind === 'family');
    const linesHere = lines.filter((l) => l.id === id || f.inherited.includes(l.index));
    const grade = gradeLabel(f);
    const first = f.firstWin;
    const title = first?.course == null ? '' : ' · ' + (G.courses[first.course]?.title || 'Invitational');
    const entry = !G.cannotRace(s, h, G.meeting(s, 8));
    const arrival = f.arrived == null ? '' : ' · Joined ' + date(f.arrived);
    return `<div class="stack">
      <div class="book-hero">${portrait(h)}<div>
        <div class="cap gold">#${id} · Gen ${escapeText(h.generation)} · ${state(h)}</div>
        <h3>${name(id)}</h3><p>${origin[f.source]}${arrival} · ${escapeText(h.sex)}</p>
        ${f.registered ? `<p>Registered as ${escapeText(f.registered)}</p>` : ''}
        ${h.available > s.week ? `<p>Ready ${date(h.available)}</p>` : ''}${champion(id)}
      </div></div>
      <div class="split">
        <div class="stack">
          ${list('parents', 'Parents', h.parents, (p, i) => runner(p, i ? 'Sire' : 'Dam'), 'No parents on file.')}
          ${pairs.length ? list('pairs', 'Family display earned', pairs, (c) =>
            pathLink(id, c.founderId, c.line, 'Trace to ' + name(c.founderId) +
              (c.line == null ? '' : ' · ' + escapeText(lines[c.line].name)))) : ''}
          ${list('lines', 'Bloodlines', linesHere, lineLink, 'No named line recorded.')}
          ${list('children', 'Direct offspring · ' + f.children.length, f.children, (child) => runner(child), 'No foals yet.')}
        </div>
        <div class="stack">
          ${section('Lifetime record')}
          ${statrow([['Starts', h.starts], ['Wins', h.wins], ['Podiums', h.podiums], ['Graded', grade]])}
          <p>${escapeText(G.money(h.prizes ?? 0))} in prizes · ${h.wins ? 'First win · ' + date(first?.week) + title : 'No wins yet'}</p>
          <div class="pad"><strong class="gold">${race.ok ? 'Racing display earned' : 'Racing display'}</strong>
            <p>${race.ok ? 'Three podiums including a graded podium achieved.' :
              'Earn three podiums with this horse, including one graded podium.'}</p>
            ${f.gradeUnknown ? '<p>Earlier graded count unknown. ' +
              (f.graded ? 'At least one graded podium recorded since upgrade.' : 'Earn a new graded podium to confirm.') + '</p>' : ''}
            <p>${entry ? 'Cup entry available this week' : 'Gold Cup · Week 24'}</p>
            ${entry && f.gradeUnknown && !f.graded
              ? '<p>Legacy entry rules allow this start. The display still needs a recorded graded podium.</p>' : ''}
          </div>
          ${links ? links(s, records, choices, id, list, btn) : ''}
          ${list('cup', s.journal ? 'Gold Cup results' : 'First recorded Cup win', f.cups,
            (x) => `<div>${date(x.week)} · ${G.rank(x.place)}</div>`,
            s.journal ? 'No Cup starts.' : 'No victory recorded since upgrade.')}
          ${f.renames.length ? list('renames', 'Name changes', f.renames,
            (x) => `<div>${date(x.week)} · ${escapeText(x.name)}</div>`) : ''}
        </div>
      </div>
    </div>`;
  }

  function line(i) {
    const l = lines[i];
    return `<div class="stack"><div><h3>${escapeText(l.name)}</h3>
      <p>${skill(l)} bloodline · Founded ${date(l.week)}</p></div>
      ${runner(l.id, 'Line founder')}
      ${statrow([['Inherited', l.carriers.length], ['Winners', l.winners.length], ['Deepest winner', l.deepest ? 'Gen ' + l.deepest : '—']])}
      ${list('carriers', 'Inherited carriers', l.carriers, (id) => `<div class="book-carrier">
        ${runner(id)}${pathLink(id, l.id, i, 'Trace ancestry<span class="book-sr"> of ' + name(id) + ' #' + id + '</span>')}</div>`, 'No inherited carriers yet.')}
    </div>`;
  }

  function branch(id, founder, i) {
    const path = records.path(id, founder, i);
    return `<div class="stack"><div><h3>${name(id)} to ${name(founder)}</h3>
      <p>${i == null ? 'Founding family' : escapeText(lines[i].name) + ' bloodline'}</p></div>
      ${list('branch', 'Ancestry', path, (p, j) => runner(p, !j ? 'Heir' :
        (horses.get(path[j - 1]).parents[0] === p ? 'Dam' : 'Sire') + ' of ' + name(path[j - 1])))}
    </div>`;
  }

  const legacy = s.journal ? '' : '<p class="warning">Legacy career · Totals may be estimated. Earlier history unavailable.</p>';
  const content = { index, horse, line, path: branch }[view.key];
  return { html: () => legacy + content(...view.ids), results };
}
