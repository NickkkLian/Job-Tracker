// The demo's resumes: an invented person, invented things on them. Built for the demo's own applications.
const ResumesSample = (() => {
  const things = {
    throughput: { name: 'Throughput report', full: 'Weekly throughput report at Harbourline Logistics', when: 'Since Apr 2026', say: ['Rebuilt it in SQL and Looker', 'The review went from two hours to thirty minutes'], never: ['that the team was cut', 'the carriers’ names'], now: [] },
    dock: { name: 'Dock scheduling', full: 'Dock scheduling model in Python', when: '2026', say: ['Peak-hour truck waits fell by a fifth', 'I built the model; the shift leads chose the new times'], never: ['“fully automated”'], now: ['dock_now'] },
    survey: { name: 'Housing survey', full: 'Survey for a policy brief at Saltmarsh Policy Lab', when: 'Jul to Sep 2026', say: ['Cleaned and documented 12,000 answers'], never: ['the brief’s conclusions'] },
    tides: { name: 'Tide table', full: 'Tide table for a kayak club', when: '2025', say: ['A page that members open before they paddle'], never: [] },
    desk: { name: 'Help desk', full: 'Campus help desk, part-time', when: '2023 to 2024', say: ['Answered questions in English and Mandarin'], never: ['the number of tickets'] },
    school: { name: 'Education', full: 'Example College', when: '2025', say: [], never: ['grades'], basic: true },
    skills: { name: 'Skills', full: 'Skills', when: '', say: [], never: ['a tool that is not on the page'], basic: true },
  };
  const facts = { version: 1, things, changed: [['by a quarter', 'Peak-hour truck waits fell by a fifth', 'dock']], letter: [['by a quarter', 'by a fifth']] };
  const lines = {
    throughput: ['Harbourline Logistics, Operations Analyst', 'Apr 2026 to present', ['Rebuilt the weekly throughput report in SQL and Looker; the operations review went from two hours to thirty minutes']],
    dock: ['Dock scheduling model', '2026', ['Modelled dock scheduling in Python, so the busiest hours were spread over the day', 'Truck waits at peak hours fell by a fifth']],
    dockOld: ['Dock scheduling model', '2026', ['Modelled dock scheduling in Python and cut truck waits at peak hours by a quarter']],
    survey: ['Saltmarsh Policy Lab, Research Assistant', 'Jul 2026 to Sep 2026', ['Cleaned and documented a 12,000-row housing survey so that others could repeat the results']],
    tides: ['Tide table for a kayak club', '2025', ['Published a page that shows safe launch times for the next seven days']],
    desk: ['Campus help desk', '2023 to 2024', ['Answered questions at the counter in English and Mandarin and wrote the guide for new staff']],
  };
  const skills = { data: 'Tools: SQL, Python (pandas), Looker, Tableau', software: 'Programming: Python, SQL, JavaScript', coordinator: 'Office: Excel, Word, shared calendars', support: 'Support: ticket systems, clear guides, SQL', bilingual: 'Languages: English, Mandarin' };
  const orders = {
    data: ['skills', 'throughput', 'dock', 'survey', 'school'], software: ['skills', 'dock', 'tides', 'throughput', 'school'],
    coordinator: ['survey', 'throughput', 'desk', 'skills', 'school'], support: ['desk', 'skills', 'tides', 'throughput', 'school'], bilingual: ['desk', 'survey', 'throughput', 'skills', 'school'],
  };
  const plan = [   // company, role in sampleJobs, kind of resume, old words, letter
    ['Pine Bay Transit', 'Operations Analyst', 'data', true, true], ['Cascade Health', 'Business Intelligence Analyst', 'data', false, true], ['Fathom Robotics', 'Junior Software Engineer', 'software', true, false],
    ['Maple Coast Bank', 'Client Advisor', 'bilingual', false, true], ['Clearwater Supply', '', 'data', true, false], ['Westport Research', '', 'coordinator', false, true], ['Bayside Housing', '', 'support', false, false], ['Harrow & Vale', '', 'data', false, false],
    ['Seabrook Housing', '', 'coordinator', false, true], ['Kittiwake Freight', '', 'data', false, true],
  ];
  const does = { data: 'Runs its planning on weekly reports and wants them on time.', software: 'Builds tools for its own operations team.', coordinator: 'A small office that runs many programs at once.', support: 'Helps tenants and staff by phone, mail and at the counter.', bilingual: 'Serves clients in English and Mandarin.' };

  // rows with their places in thousandths of the page, as the printed page would give them; text holds each printed line
  function page(kind, old) {
    const rows = [], geo = [], text = []; let y = 60;
    const put = (row, words, size = 16, x = 100, bold = false) => {
      const at = Math.floor((800 - (x - 100)) / (size * .56)), parts = []; let rest = words;
      while (rest.length > at) { const cut = rest.lastIndexOf(' ', at); parts.push(rest.slice(0, cut)); rest = rest.slice(cut + 1); }
      parts.push(rest);
      const top = y;
      for (const p of parts) { geo.push([x, y, Math.min(900, Math.round(x + p.length * size * .56)), y + size]); text.push({ t: p, size, x, y, bold }); y += size + 5; }
      if (row) rows.push({ ...row, b: [x, top, 900, y - 5] });
    };
    put(null, 'Sam Example', 28, 100, true); y += 4; put(null, 'Vancouver, BC   sam@example.com   example.com/sam', 14); y += 18;
    for (const id of orders[kind]) {
      if (id === 'skills') { put({ t: 'Skills', kind: 'sec', th: 'skills' }, 'Skills', 18, 100, true); put({ t: skills[kind], kind: 'skill', th: 'skills' }, skills[kind]); }
      else if (id === 'school') { put({ t: 'Education', kind: 'sec' }, 'Education', 18, 100, true); put({ t: 'Example College', d: '2025', kind: 'head', th: 'school' }, 'Example College', 16, 100, true); put({ t: 'Diploma in Business Analytics', kind: 'sub', th: 'school' }, 'Diploma in Business Analytics'); }
      else {
        const [head, when, list] = lines[id === 'dock' && old ? 'dockOld' : id];
        put({ t: head, d: when, kind: 'head', th: id }, head, 16, 100, true);
        text.push({ t: when, size: 16, x: 900, y: y - 21, right: true });
        list.forEach((t, i) => put({ t, kind: 'line', th: id, ...(id === 'dock' && !old && i ? { f: 'dock_now' } : {}) }, t, 16, 122));
      }
      y += 14;
    }
    return { rows, geo, text };
  }
  const clean = t => t.replace(/&/g, '&amp;').replace(/</g, '&lt;');
  const picture = text => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1000 1294"><rect width="1000" height="1294" fill="#fff"/>${text.map(l =>
    `<text x="${l.x}" y="${Math.round((l.y + l.size * .8) * 1.294)}" font-family="Georgia,serif" font-size="${Math.round(l.size * 1.15)}"${l.bold ? ' font-weight="700"' : ''}${l.right ? ' text-anchor="end"' : ''}>${clean(l.t)}</text>`).join('')}</svg>`);

  function make(jobs) {
    const files = new Map(), items = [], at = new Map(), wordLines = [], pages = {}, used = new Set();
    plan.forEach(([company, role, kind, old, letter], n) => {
      const job = jobs.find(j => !used.has(j) && j.company === company && (!role || j.role === role)); if (!job) return;
      used.add(job);
      const k = `demo-version-${n}`, isSent = !['interested', undefined].includes(job.status), day = new Date(job.appliedAt || job.dateAdded);
      const sent = isSent ? `${localISO(day)} ${String(day.getHours()).padStart(2, '0')}:${String(day.getMinutes()).padStart(2, '0')}` : null;
      const p = page(kind, old), lead = p.rows.find(r => r.kind === 'head' && !things[r.th].basic).th;
      items.push({ k, emp: job.company, title: job.role, url: job.postingUrl || '', sent, kind, lead, rev: '1', does: does[kind],
        qa: [['What did your report change?', 'The weekly review went from two hours to thirty minutes, because everyone read the same numbers.'], ['Have you worked with our tools?', 'I use SQL, Python and Looker every week. I would learn yours from the first task.']],
        ask: 'What does a good first month look like?' });
      files.set(Resumes.versionPath(k), { version: 1, k, emp: job.company, title: job.role, sent, ls: letter ? isSent ? 'sent' : 'draft' : 'none', rows: p.rows, geo: p.geo,
        letter: letter ? `Dear hiring team,\n\nI am applying for the ${job.role} role. At Harbourline Logistics I rebuilt the weekly throughput report, and the review it feeds now takes thirty minutes.\n\nI also modelled the dock schedule${old ? ', and truck waits fell by a quarter' : ''}. I would like to bring the same care to ${job.company}.` : '',
        ans: [['Earliest start', 'Two weeks after an offer'], ['Work arrangement', 'Hybrid, in Vancouver']] });
      files.set(Resumes.pagePath(k), picture(p.text));
      pages[k] = { geo: p.geo, rows: p.rows.filter(r => r.th && r.kind !== 'sec').map(r => { if (!at.has(r.t)) { at.set(r.t, wordLines.length); wordLines.push([r.t, r.f || '']); } return [r.th, r.kind, at.get(r.t), r.b[1], r.b[3]]; }) };
    });
    files.set(Resumes.INDEX, { version: 1, items });
    files.set(Resumes.FACTS, facts);
    files.set(Resumes.WORDS, { version: 1, lines: wordLines, pages });
    return files;
  }
  return { make };
})();
