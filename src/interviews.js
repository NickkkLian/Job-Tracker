const Interviews = (() => {
  const FAMILY = {
    admin: 'admin|assistant|office|secretar|reception|clerk|executive|chief of staff|personal assistant|coordinator',
    accounting: 'account|bookkeep|payroll|audit|tax\\b|\\bcpa|finance|financial analyst|invoice|payable|fund',
    advisor: 'financial services|client advis|advisor|banker|banking|teller|insurance|broker|bank associate',
    sales: 'sales|business development|account manager|bdr|retail associate|telesales|sponsorship|fundrais|development officer|leasing',
    support: 'support|help ?desk|\\bit\\b|technician|implementation|customer success|onboarding',
    data: '\\bdata|analyst|analytics|\\bbi\\b|business intelligence|research|risk',
    software: 'software|developer|engineer|programmer|\\bai\\b|full stack|\\bqa\\b',
    lead: 'supervisor|manager|lead\\b|team lead|head of',
    supply: 'logistic|supply|purchas|buyer|procure|import|export|freight|warehouse|inventory|customs|sourcing|vendor',
    marketing: 'marketing|event|communication|content|social media|media|brand|public relations|\\bpr\\b',
    service: 'server|cashier|barista|host|customer service|store|shop|crew|restaurant|front desk|food service|retail',
    project: 'project|estimat|production|program|property|construction',
  };
  const word = '[\\p{L}\\p{N}_]';
  const boundary = '(?:' + '(?<=' + word + ')(?!' + word + ')|(?<!' + word + ')(?=' + word + '))';
  const familyPatterns = Object.entries(FAMILY).map(([key, rx]) => [
    key, new RegExp(rx.replace(/\\b/g, boundary).replace(/i/g, '[iİı]'), 'iu'),
  ]);
  const families = role => familyPatterns.filter(([, rx]) => rx.test(role)).map(([key]) => key);

  const RELATED = [
    'banking wealth insurance fintech accounting corporate_finance',
    'software_ai it_services games_animation data_roles telecom fintech',
    'agencies_media ecommerce nonprofit_arts games_animation',
    'federal bc_public_service city crown_corp post_secondary schools_education health_care',
    'assistant_admin law_immigration real_estate_property staffing_agency',
    'construction manufacturing mining_energy logistics_customs wholesale_trade',
    'food_service retail hotels_tourism',
  ].map(group => new Set(group.split(' ')));
  const KNOW = {
    finance_knowledge: ['accounting'], trade_knowledge: [], data_tools: ['data', 'software', 'accounting'],
    it_support: ['support'], work_task: ['admin', 'data', 'software', 'support', 'marketing'],
    selling: ['sales', 'advisor'], leading: ['lead'],
  };
  const near = (i, industry) => {
    if (i === industry) return 1;
    if (RELATED.some(group => group.has(i) && group.has(industry))) return .5;
    return i === 'any' || i === 'assistant_admin' ? .3 : 0;
  };
  const place = (row, industry, size) => Math.max(...row.where.map(([i, s]) =>
    4 * near(i, industry) + 2 * (s === size ? 1 : s === 'any' ? .5 : .1)));
  const byId = (a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  const hasIndustry = (row, industry) => row.where.some(([i]) => i === industry);

  function choose(rows, industry, size, role, employer = '', n = 12) {
    const fam = new Set(families(role));
    const must = Object.keys(KNOW).filter(topic => KNOW[topic].some(f => fam.has(f)));
    if (['accounting', 'corporate_finance', 'wealth', 'insurance'].includes(industry)
        && !fam.has('admin') && !must.includes('finance_knowledge')) must.push('finance_knowledge');

    const pool = [];
    for (const row of rows) {
      if (row.type !== 'question' || ['closing', 'private'].includes(row.topic)) continue;
      if (row.named && !employer.toLowerCase().includes(row.named.toLowerCase())) continue;
      const where = place(row, industry, size);
      const fields = row.families || [];
      const same = fields.some(f => fam.has(f)) ? 1 : !fields.length ? .4 : -.4;
      const topic = row.topic;
      if (Object.hasOwn(KNOW, topic)) {
        const exact = hasIndustry(row, industry);
        const wanted = must.includes(topic);
        if (!(wanted && (exact || (same === 1 && where >= 2.5)))
          && !(exact && same === 1 && ['trade_knowledge', 'data_tools'].includes(topic))) continue;
      }
      pool.push({ score: where + 3 * same + row.weight, row });
    }
    pool.sort((a, b) => b.score - a.score || byId(a.row, b.row));

    const out = new Set();
    const count = new Map();
    function take(ok = () => true, known = 0) {
      let best, bestScore = -Infinity;
      for (const { score, row } of pool) {
        const times = count.get(row.topic) || 0;
        if (out.has(row) || !ok(row) || times >= 2 + Number(Object.hasOwn(KNOW, row.topic))) continue;
        const ranked = score - 2.2 * times + known * row.n;
        if (ranked > bestScore) {
          best = row;
          bestScore = ranked;
        }
      }
      if (!best) return false;
      out.add(best);
      count.set(best.topic, (count.get(best.topic) || 0) + 1);
      return true;
    }
    take(row => row.topic === 'about_you', .8);
    take(row => row.topic === 'why_us', .3);
    for (const topic of must.slice(0, 3)) {
      if (!take(row => row.topic === topic && hasIndustry(row, industry))) take(row => row.topic === topic);
    }
    while (out.size < Math.min(n, pool.length) && take()) {}
    return [...out];
  }

  const BANK_PATH = 'data/interview-bank.json';
  const PRACTICE_PATH = 'data/interview-practice.json';
  const practiceMaps = ['apps', 'marks', 'answers'];
  const object = value => value && typeof value === 'object' && !Array.isArray(value);
  const emptyPractice = () => ({ version: 1, apps: {}, marks: {}, answers: {} });
  const TYPES = ['question', 'process', 'difference', 'ask', 'rule'];

  function parseBank(text) {
    const value = JSON.parse(text);
    const rows = value?.rows;
    const valid = row => row && typeof row.id === 'string' && TYPES.includes(row.type)
      && typeof row.text === 'string' && Array.isArray(row.sources) && row.sources.every(object)
      && Array.isArray(row.where) && row.where.length && row.where.every(pair =>
        Array.isArray(pair) && pair.length === 2 && pair.every(item => typeof item === 'string'))
      && (row.type !== 'question' || ((row.families === undefined || Array.isArray(row.families))
        && Number.isFinite(row.weight) && Number.isFinite(row.n)))
      && (row.type !== 'process' || (Array.isArray(row.steps) && row.steps.every(step => typeof step?.name === 'string')));
    if (value?.version !== 1 || !Array.isArray(rows) || !rows.every(valid)
      || new Set(rows.map(row => row.id)).size !== rows.length) throw new Error('Invalid interview bank');
    return rows;
  }

  function parsePractice(text) {
    if (text == null) return emptyPractice();
    const value = JSON.parse(text);
    if (value?.version !== 1 || practiceMaps.some(key => Object.hasOwn(value, key) && !object(value[key]))) {
      throw new Error('Invalid interview practice file');
    }
    return { ...emptyPractice(), ...value };
  }

  function entry(doc, map, id) {
    return Object.hasOwn(doc[map], id) ? doc[map][id] : undefined;
  }

  function update(doc, map, id, patch) {
    const value = { ...entry(doc, map, id), ...patch };
    return { ...doc, [map]: { ...doc[map], [id]: value } };
  }

  function mergePractice(merge3, base, theirs, ours, options) {
    return merge3(base, theirs, ours, {
      ...options, emptyBase: path => path.length === 2 && practiceMaps.includes(path[0]),
    });
  }

  const industryWords = {
    banking: /\bbanks?\b|\bcredit union\b|\bteller\b/i,
    accounting: /\baccounting\b|\bbookkeeping\b|\bcpa firm\b/i,
    insurance: /\binsurance\b|\bunderwriter\b/i,
    wealth: /\bwealth management\b|\bfinancial planner\b/i,
    fintech: /\bfintech\b/i,
    corporate_finance: /\bcorporate finance\b|\btreasury\b/i,
    software_ai: /\bsoftware\b|\bmachine learning\b|\bartificial intelligence\b/i,
    it_services: /\bit services\b|\bmanaged services\b|\bhelp desk\b/i,
    data_roles: /\bdata (?:scientist|analyst|engineer|lab)\b|\banalytics\b|\bbusiness intelligence\b/i,
    telecom: /\btelecom(?:munications)?\b/i,
    ecommerce: /\be[- ]?commerce\b/i,
    agencies_media: /\bmedia agency\b|\bmarketing agency\b|\badvertising agency\b/i,
    games_animation: /\bgames\b|\banimation\b/i,
    assistant_admin: /\bexecutive assistant\b|\bpersonal assistant\b/i,
    federal: /\bfederal government\b|\bgovernment of canada\b/i,
    bc_public_service: /\bbc public service\b|\bprovince of british columbia\b/i,
    city: /\bcity of\b|\bmunicipality\b/i,
    crown_corp: /\bcrown corporation\b/i,
    post_secondary: /\buniversit(?:y|ies)\b|\bcollege\b/i,
    schools_education: /\bschool board\b|\bschool district\b/i,
    health_care: /\bhospital\b|\bclinic\b|\bhealth(?: care|care| authority)?\b/i,
    nonprofit_arts: /\bnon[- ]?profit\b|\bcharity\b/i,
    law_immigration: /\blaw firm\b|\blegal\b|\bimmigration\b/i,
    real_estate_property: /\breal estate\b|\bproperty management\b/i,
    consulting_research: /\bconsulting\b|\bresearch institute\b/i,
    food_service: /\brestaurant\b|\bcafé\b|\bcafe\b|\bbarista\b/i,
    retail: /\bretail\b|\bretail store\b/i,
    hotels_tourism: /\bhotels?\b|\btourism\b/i,
    logistics_customs: /\blogistics\b|\bfreight\b|\bcustoms broker\b/i,
    wholesale_trade: /\bwholesale\b|\bimport.export\b/i,
    manufacturing: /\bmanufacturing\b|\bfactory\b/i,
    construction: /\bconstruction\b/i,
    mining_energy: /\bmining\b|\boil and gas\b|\benergy\b/i,
    staffing_agency: /\bstaffing agency\b|\brecruitment agency\b/i,
  };
  const sizeWords = {
    startup: /\bstart[- ]?up\b/i,
    small: /\bsmall (?:firm|business|company|agency)\b|\bunder 50 employees\b/i,
    mid: /\bmid[- ]?siz(?:e|ed)\b/i,
    large: /\blarge (?:company|employer|bank)\b|\bover 1,000 employees\b/i,
    public: /\b(?:public service|public body|health authority|school board|school district|federal government|crown corporation|city of)\b/i,
  };
  function clearMatch(patterns, text) {
    const found = Object.keys(patterns).filter(key => patterns[key].test(text));
    return found.length === 1 ? found[0] : '';
  }
  function details(doc, job) {
    const saved = entry(doc, 'apps', job.id);
    return {
      industry: clearMatch(industryWords, job.company || '') || clearMatch(industryWords, job.role || ''),
      size: clearMatch(sizeWords, [job.company, job.role].join(' ')),
      at: '', how: '', step: '', ...saved,
    };
  }
  const matches = (row, industry, size) => row.where.some(([i, s]) =>
    (!industry || i === industry) && (!size || s === 'any' || s === size));
  const plainName = name => String(name || '').toLowerCase().replace(/\(.*?\)/g, ' ').replace(/[^\p{L}\p{N}]+/gu, ' ').trim();
  // "RBC" and "RBC Dominion Securities" are one employer; "Vancouver" and "Vancouver Coastal Health" are not
  function sameEmployer(one, two) {
    const [short, long] = [plainName(one), plainName(two)].sort((a, b) => a.length - b.length);
    return !!short && (short === long || (long.startsWith(short + ' ') && (short.includes(' ') || short.length <= 5)));
  }
  function nearby(rows, type, industry, size, company = '') {
    const all = rows.filter(row => row.type === type);
    const own = all.filter(row => sameEmployer(row.employer, company));
    const candidates = all.filter(row => !own.includes(row));
    const exact = candidates.filter(row => matches(row, industry, size));
    const ranked = list => list.map(row => ({ row, score: place(row, industry, size) }))
      .sort((a, b) => b.score - a.score || Number(!!a.row.only_step) - Number(!!b.row.only_step));
    if (exact.length) return { own, exact: true, rows: ranked(exact).map(({ row }) => row) };
    const fallback = ranked(candidates);
    return { own, exact: false, rows: fallback.filter(item => item.score === fallback[0].score).map(({ row }) => row) };
  }
  const markOf = (doc, id) => entry(doc, 'marks', id)?.mark;
  function round(rows, doc) {
    const again = rows.filter(row => markOf(doc, row.id) === 'again');
    const fresh = rows.filter(row => !markOf(doc, row.id));
    return [...again, ...fresh].length ? [...again, ...fresh] : rows;
  }

  return { choose, families, BANK_PATH, PRACTICE_PATH, emptyPractice, parseBank, parsePractice, mergePractice,
    entry, update, details, matches, nearby, sameEmployer, markOf, round };
})();
