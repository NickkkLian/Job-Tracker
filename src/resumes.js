// Papers > Resumes: which version of the resume each employer holds. The files are written outside the app and only read here.
const Resumes = (() => {
  const FOLDER = 'data/resumes/', INDEX = FOLDER + 'index.json', FACTS = FOLDER + 'facts.json', WORDS = FOLDER + 'words.json';
  const versionPath = key => `${FOLDER}${key}.json`, pagePath = key => `${FOLDER}pages/${key}.webp`;
  const KEY = /^[a-z0-9][a-z0-9_-]*$/i;
  const isObject = v => !!v && typeof v === 'object' && !Array.isArray(v);
  const words = v => String(v || '').toLowerCase().replace(/[\W_]+/g, ' ').trim();

  // A file that is not what the page expects stops here, so half a file never looks like an empty list
  function parse(path, text) {
    const d = JSON.parse(text), ok = isObject(d) && d.version === 1 && (
      path === INDEX ? Array.isArray(d.items) && d.items.every(x => isObject(x) && KEY.test(x.k || '') && x.emp != null)
      : path === FACTS ? isObject(d.things) && Array.isArray(d.changed) && Array.isArray(d.letter)
      : path === WORDS ? Array.isArray(d.lines) && isObject(d.pages)
      : Array.isArray(d.rows) && Array.isArray(d.geo));
    if (!ok) throw new Error('Not a resume file: ' + path);
    if (path === FACTS) [...d.changed, ...d.letter].forEach(rule => new RegExp(rule[0]));
    return d;
  }

  function linkOf(url) {
    let u; try { u = new URL(String(url || '').trim()); } catch { return ''; }
    const q = u.search.slice(1).split('&').filter(x => x && !x.startsWith('utm_')).join('&');
    return u.host.toLowerCase().replace(/^www\./, '') + u.pathname.replace(/\/+$/, '') + (q ? '?' + q : '');
  }
  // version key -> application. The posting link decides, with the title where one link has several; employer and title come last.
  function match(items, jobs) {
    const found = new Map(), used = new Set();
    const same = (x, j) => words(x.emp) === words(j.company) && words(x.title) === words(j.role);
    const take = test => { for (const x of items) if (!found.has(x.k)) { const j = jobs.find(j => !used.has(j) && test(x, j)); if (j) { found.set(x.k, j); used.add(j); } } };
    const links = new Map(jobs.map(j => [j, [j.postingUrl, j.url, j.applyMethod].map(linkOf).filter(Boolean)]));
    const linked = (x, j) => { const u = linkOf(x.url); return !!u && links.get(j).includes(u); };
    take((x, j) => linked(x, j) && same(x, j));
    take(linked);
    take(same);
    return found;
  }

  const thing = (facts, id) => facts?.things[id] || { name: id || '', say: [], never: [] };
  // ids of the things that have a page of their own; the basic ones (school, skills) stand on every resume
  const named = facts => Object.keys(facts?.things || {}).filter(id => !facts.things[id].basic);
  const sayOf = (facts, row) => row.kind === 'sec' ? '' : (facts?.changed || []).find(rule => new RegExp(rule[0]).test(row.t))?.[1] || '';
  const neverOf = (facts, id, rows) => { const f = thing(facts, id); return [...f.never, ...(f.neverIf && rows.some(r => r.t.includes(f.neverIf[0])) ? [f.neverIf[1]] : [])]; };

  // the page as entries: each thing on it with its lines
  function entries(rows) {
    const out = []; let cur = null;
    for (const r of rows) {
      if (r.kind === 'head' || r.kind === 'sec' && r.th) out.push(cur = { th: r.th, head: r, lines: [] });
      else if (r.kind === 'sec') cur = null;
      else if (cur) cur.lines.push(r);
    }
    return out;
  }
  // the letter in pieces: plain text, and [printed words, words to use now]
  function letterParts(facts, text) {
    let parts = [text];
    for (const [pattern, say] of facts?.letter || []) parts = parts.flatMap(p => {
      if (typeof p !== 'string') return [p];
      const out = []; let at = 0;
      for (const m of p.matchAll(new RegExp(pattern, 'g'))) if (m[0]) { out.push(p.slice(at, m.index), [m[0], say]); at = m.index + m[0].length; }
      return [...out, p.slice(at)];
    });
    return parts.filter(p => p.length);
  }

  function find(items, { sent, kind = '', q = '' }) {
    const parts = q.trim().toLowerCase().split(/\s+/).filter(Boolean);
    return items.filter(x => !!x.sent === sent && (!kind || x.kind === kind) && parts.every(w => `${x.emp} ${x.title} ${x.head || ''}`.toLowerCase().includes(w)))
      .sort((a, b) => String(b.sent || '').localeCompare(String(a.sent || '')) || a.emp.localeCompare(b.emp));
  }
  // the same employer and title twice: the branch tells them apart
  const twins = (items, x) => !!x.branch && items.some(y => y !== x && y.emp === x.emp && y.title === x.title);

  // rows of one thing on one page, as words.json stores them: [thing, kind, line, top, bottom]
  const rowsOf = (wordsFile, key, id) => (wordsFile.pages[key]?.rows || []).filter(r => r[0] === id)
    .map(([th, kind, line, top, bottom]) => ({ th, kind, t: wordsFile.lines[line]?.[0] || '', f: wordsFile.lines[line]?.[1] || '', top, bottom }));
  function count(facts, wordsFile, items, id) {
    const has = items.filter(x => x.sent).map(x => rowsOf(wordsFile, x.k, id)).filter(rows => rows.length);
    return { sent: has.length, old: has.filter(rows => rows.some(r => sayOf(facts, r))).length };
  }
  // The pages that carry a thing, grouped by how it is worded: old words first, then the most sent. Wordings on few pages share one group.
  function wordings(facts, wordsFile, items, id) {
    const now = thing(facts, id).now || [], groups = new Map();
    for (const item of items) {
      const rows = rowsOf(wordsFile, item.k, id); if (!rows.length) continue;
      const lines = rows.filter(r => r.kind === 'line'), bad = rows.find(r => r.kind !== 'head' && sayOf(facts, r)), head = rows.find(r => r.kind === 'head' && sayOf(facts, r));
      const page = { item, rows, lines, bad, head, top: rows[0].top };
      const key = bad ? 'old ' + sayOf(facts, bad) : lines.some(r => now.includes(r.f)) ? 'now' : 'line ' + (lines[0]?.f || lines[0]?.t || '');
      if (!groups.has(key)) groups.set(key, { key, old: !!bad, pages: [] });
      groups.get(key).pages.push(page);
    }
    const sentIn = g => g.pages.filter(p => p.item.sent).length;
    let list = [...groups.values()];
    const few = list.filter(g => !g.old && g.key !== 'now' && g.pages.length < 10);
    if (few.length > 1) list = [...list.filter(g => !few.includes(g)), { key: 'few', old: false, wordings: few.length, pages: few.flatMap(g => g.pages) }];
    for (const g of list) {
      g.pages.sort((a, b) => a.top - b.top); g.sent = sentIn(g);
      const often = new Map(); g.pages.forEach(p => { if (p.bad) often.set(p.bad.t, (often.get(p.bad.t) || 0) + 1); });
      const most = [...often].sort((a, b) => b[1] - a[1]);
      g.different = most.length;
      g.say = g.old ? sayOf(facts, g.pages[0].bad) : '';
      g.heads = [...new Set(g.pages.filter(p => p.head).map(p => p.head.t))].map(t => [t, sayOf(facts, { kind: 'head', t })]);   // a heading in old words stands beside the wording, it does not make a group
      const longest = g.pages.reduce((a, b) => b.lines.length > a.lines.length ? b : a);
      g.text = g.old ? most[0][0] : g.key === 'now' ? longest.lines.map(r => r.t).join('\n') : g.key === 'few' ? '' : g.pages[0].lines[0]?.t || thing(facts, id).full || '';
      g.first = g.pages.filter(p => p.item.sent && p.item.lead === id).length;
    }
    return list.sort((a, b) => (a.key === 'few') - (b.key === 'few') || b.old - a.old || b.sent - a.sent);
  }
  return { FOLDER, INDEX, FACTS, WORDS, KEY, versionPath, pagePath, parse, linkOf, match, thing, named, sayOf, neverOf, entries, letterParts, find, twins, rowsOf, count, wordings };
})();

// Copies kept on this device, so an employer can be looked up without a connection. One copy per file and repository.
const ResumeCopies = (() => {
  const place = (repo, path) => `https://kept.invalid/${encodeURIComponent(repo)}/${path}`;
  const shelf = async () => typeof caches === 'undefined' ? null : caches.open('jobapp-resumes').catch(() => null);
  return {
    async get(repo, path) {
      try {
        const r = await (await shelf())?.match(place(repo, path));
        return r ? { blob: await r.blob(), rev: r.headers.get('x-rev') || '', at: r.headers.get('x-at') || '' } : null;
      } catch { return null; }
    },
    async put(repo, path, blob, rev, at) {
      try { await (await shelf())?.put(place(repo, path), new Response(blob, { headers: { 'x-rev': rev || '', 'x-at': at } })); } catch (e) { console.warn('Resume copy not kept', e); }
    },
  };
})();
