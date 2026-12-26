// The list's reading of a record: which of the four groups it is in, where it stands and what it asks of the person.
// Three optional fields are read and never written here: prepared (date: the papers are ready, not sent), need (what
// only the person can do) and hold (short text: why it waits). Once a record is sent they stay in it and stop counting.
const Book = (() => {
  const NEEDS = ['account', 'signin', 'code', 'consent', 'check', 'ready'];
  const UNSENT = ['yours', 'ready', 'saved'];
  const text = v => typeof v === 'string' ? v.trim() : '';
  // the written day stays the written day; a full timestamp is shown in this device's zone
  const dayOf = v => {
    if (!v) return '';
    if (/^\d{4}-\d{2}-\d{2}$/.test(String(v))) return String(v);
    const d = new Date(v);
    return isNaN(d) ? '' : `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
  const timeOf = v => {
    if (!v || !/T\d\d:\d\d/.test(String(v))) return '';
    const d = new Date(v);
    return isNaN(d) ? '' : `${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`;
  };
  // state is Ledger.state of the record (with its kit when one is linked)
  // closed says sent only for a record that was sent: one with no status, or withdrawn while still interested, never was
  const group = (job, state) => !UNSENT.includes(state) && (state !== 'closed' || job.status && job.status !== 'interested') ? 'sent' : text(job.hold) ? 'hold' : job.prepared ? 'wait' : 'saved';
  const need = job => { const n = text(job.need); return !n ? '' : NEEDS.includes(n) ? n : 'check'; };
  // where a sent record stands
  const where = (state, outcome) => outcome === 'withdrawn' ? 'withdrawn' : ({talking: 'talking', offer: 'offer', working: 'working', quiet: 'quiet', closed: 'closed'})[state] || 'sent';
  // what waits for the person: one item per employer for an account or a sign-in, one per record otherwise
  function asks(jobs) {
    const map = new Map();
    jobs.forEach(job => {
      const kind = need(job);
      if (!kind || kind === 'ready') return;
      const key = /account|signin/.test(kind) ? `${kind}:${text(job.company).toLowerCase()}` : `${kind}:${job.id}`;
      if (!map.has(key)) map.set(key, {key, kind, company: job.company, jobs: []});
      map.get(key).jobs.push(job);
    });
    return [...map.values()].map(a => {
      a.jobs.sort((x, y) => String(x.applicationDeadline || '9').localeCompare(String(y.applicationDeadline || '9')));
      a.by = a.jobs.map(j => dayOf(j.applicationDeadline)).filter(Boolean).sort()[0] || '';
      a.id = `${a.key}:${a.jobs.map(j => j.id).join(',')}`;
      return a;
    }).sort((x, y) => (x.by || '9').localeCompare(y.by || '9') || String(x.company || '').localeCompare(String(y.company || '')));
  }
  // the Monday of a day, so that older sends fold into weeks
  const weekOf = day => { const [y, m, d] = day.split('-').map(Number); const x = new Date(Date.UTC(y, m - 1, d)); x.setUTCDate(x.getUTCDate() - (x.getUTCDay() + 6) % 7); return x.toISOString().slice(0, 10); };
  // how far apart two written days are
  const daysBetween = (from, to) => Math.round((Date.parse(to + 'T00:00:00Z') - Date.parse(from + 'T00:00:00Z')) / 864e5);
  return {NEEDS, dayOf, timeOf, group, need, where, asks, weekOf, daysBetween};
})();
