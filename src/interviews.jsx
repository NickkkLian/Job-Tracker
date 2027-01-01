const INTERVIEW_ICONS = {
  banking: <><path d="M10 18v-7"/><path d="M11.119 2.205a2 2 0 0 1 1.762 0l7.84 3.846A.5.5 0 0 1 20.5 7h-17a.5.5 0 0 1-.22-.949z"/><path d="M14 18v-7"/><path d="M18 18v-7"/><path d="M3 22h18"/><path d="M6 18v-7"/></>,
  accounting: <><rect width="16" height="20" x="4" y="2" rx="2"/><line x1="8" x2="16" y1="6" y2="6"/><line x1="16" x2="16" y1="14" y2="18"/><path d="M16 10h.01"/><path d="M12 10h.01"/><path d="M8 10h.01"/><path d="M12 14h.01"/><path d="M8 14h.01"/><path d="M12 18h.01"/><path d="M8 18h.01"/></>,
  insurance: <><path d="M12 13v7a2 2 0 0 0 4 0"/><path d="M12 2v2"/><path d="M20.992 13a1 1 0 0 0 .97-1.274 10.284 10.284 0 0 0-19.923 0A1 1 0 0 0 3 13z"/></>,
  wealth: <><path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="m19 9-5 5-4-4-3 3"/></>,
  fintech: <><rect width="20" height="14" x="2" y="5" rx="2"/><line x1="2" x2="22" y1="10" y2="10"/><path d="M6 14h2"/></>,
  data_roles: <><path d="M3 3v16a2 2 0 0 0 2 2h16"/><path d="M18 17V9"/><path d="M13 17V5"/><path d="M8 17v-3"/></>,
  telecom: <><path d="M4.9 16.1C1 12.2 1 5.8 4.9 1.9"/><path d="M7.8 4.7a6.14 6.14 0 0 0-.8 7.5"/><circle cx="12" cy="9" r="2"/><path d="M16.2 4.8c2 2 2.26 5.11.8 7.47"/><path d="M19.1 1.9a9.96 9.96 0 0 1 0 14.1"/><path d="M9.5 18h5"/><path d="m8 22 4-11 4 11"/></>,
  ecommerce: <><path d="m2.05 2.05 1.099-.028a1 1 0 0 1 1.008.815l2.69 14.347A1 1 0 0 0 7.83 18H18"/><path d="M4.563 5h16.435a1 1 0 0 1 .981 1.204l-1.026 6.226A2 2 0 0 1 18.962 14H6.25"/><circle cx="18" cy="20" r="2"/><circle cx="8" cy="20" r="2"/></>,
  agencies_media: <><path d="M11 6a13 13 0 0 0 8.4-2.8A1 1 0 0 1 21 4v12a1 1 0 0 1-1.6.8A13 13 0 0 0 11 14H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2z"/><path d="M6 14a12 12 0 0 0 2.4 7.2 2 2 0 0 0 3.2-2.4A8 8 0 0 1 10 14"/><path d="M8 6v8"/></>,
  assistant_admin: <><path d="M8 2v3"/><path d="M16 2v3"/><rect x="3" y="3" width="18" height="18" rx="2"/><path d="M3 9h18"/><path d="m9 15 2 2 4-4"/></>,
  federal: <><path d="M12 3v18"/><path d="m19 8 3 8a5 5 0 0 1-6 0zV7"/><path d="M3 7h1a17 17 0 0 0 8-2 17 17 0 0 0 8 2h1"/><path d="m5 8 3 8a5 5 0 0 1-6 0zV7"/><path d="M7 21h10"/></>,
  bc_public_service: <path d="m8 3 4 8 5-5 5 15H2L8 3z"/>,
  city: <><path d="M12 10h.01"/><path d="M12 14h.01"/><path d="M12 6h.01"/><path d="M16 10h.01"/><path d="M16 14h.01"/><path d="M16 6h.01"/><path d="M8 10h.01"/><path d="M8 14h.01"/><path d="M8 6h.01"/><path d="M9 22v-3a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v3"/><rect x="4" y="2" width="16" height="20" rx="2"/></>,
  crown_corp: <path d="M15.914 4a1.5 1.5 0 00-2.474-1.561l-9 9A1.5 1.5 0 005.5 14h4.002a.5.5 0 01.471.666L8.086 20a1.5 1.5 0 002.475 1.56l9-9A1.5 1.5 0 0018.5 10h-3.997a.5.5 0 01-.472-.667z"/>,
  post_secondary: <><path d="M21.42 10.922a1 1 0 0 0-.019-1.838L12.83 5.18a2 2 0 0 0-1.66 0L2.6 9.08a1 1 0 0 0 0 1.832l8.57 3.908a2 2 0 0 0 1.66 0z"/><path d="M22 10v6"/><path d="M6 12.5V16a6 3 0 0 0 12 0v-3.5"/></>,
  schools_education: <><path d="M14 21v-3a2 2 0 0 0-4 0v3"/><path d="M18 4.933V21"/><path d="m4 6 7.106-3.79a2 2 0 0 1 1.788 0L20 6"/><path d="m6 11-3.52 2.147a1 1 0 0 0-.48.854V19a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-5a1 1 0 0 0-.48-.853L18 11"/><path d="M6 4.933V21"/><circle cx="12" cy="9" r="2"/></>,
  health_care: <><path d="M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5"/><path d="M3.22 13H9.5l.5-1 2 4.5 2-7 1.5 3.5h5.27"/></>,
  nonprofit_arts: <><path d="M11 14h2a2 2 0 0 0 0-4h-3c-.6 0-1.1.2-1.4.6L3 16"/><path d="m14.45 13.39 5.05-4.694C20.196 8 21 6.85 21 5.75a2.75 2.75 0 0 0-4.797-1.837.276.276 0 0 1-.406 0A2.75 2.75 0 0 0 11 5.75c0 1.2.802 2.248 1.5 2.946L16 11.95"/><path d="m2 15 6 6"/><path d="m7 20 1.6-1.4c.3-.4.8-.6 1.4-.6h4c1.1 0 2.1-.4 2.8-1.2l4.6-4.4a1 1 0 0 0-2.75-2.91"/></>,
  law_immigration: <><path d="m14 13-8.381 8.38a1 1 0 0 1-3.001-3l8.384-8.381"/><path d="m16 16 6-6"/><path d="m21.5 10.5-8-8"/><path d="m8 8 6-6"/><path d="m8.5 7.5 8 8"/></>,
  real_estate_property: <><path d="M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8"/><path d="M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/></>,
  consulting_research: <><path d="M2 3h20"/><path d="M21 3v11a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V3"/><path d="m7 21 5-5 5 5"/></>,
  food_service: <><path d="M3 2v7c0 1.1.9 2 2 2h4a2 2 0 0 0 2-2V2"/><path d="M7 2v20"/><path d="M21 15V2a5 5 0 0 0-5 5v6c0 1.1.9 2 2 2h3Zm0 0v7"/></>,
  retail: <><path d="M15 21v-5a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v5"/><path d="M17.774 10.31a1.12 1.12 0 0 0-1.549 0 2.5 2.5 0 0 1-3.451 0 1.12 1.12 0 0 0-1.548 0 2.5 2.5 0 0 1-3.452 0 1.12 1.12 0 0 0-1.549 0 2.5 2.5 0 0 1-3.77-3.248l2.889-4.184A2 2 0 0 1 7 2h10a2 2 0 0 1 1.653.873l2.895 4.192a2.5 2.5 0 0 1-3.774 3.244"/><path d="M4 10.95V19a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8.05"/></>,
  hotels_tourism: <><path d="M2 20v-8a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2v8"/><path d="M4 10V6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v4"/><path d="M12 4v6"/><path d="M2 18h20"/></>,
  logistics_customs: <><path d="M14 18V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v11a1 1 0 0 0 1 1h2"/><path d="M15 18H9"/><path d="M19 18h2a1 1 0 0 0 1-1v-3.65a1 1 0 0 0-.22-.624l-3.48-4.35A1 1 0 0 0 17.52 8H14"/><circle cx="17" cy="18" r="2"/><circle cx="7" cy="18" r="2"/></>,
  wholesale_trade: <><path d="M12 2v2"/><path d="M12 9.189V13"/><path d="M19 12V6a2 2 0 00-2-2H7a2 2 0 00-2 2v6"/><path d="M19.38 19A11.6 11.6 0 0021 13l-8.188-3.639a2 2 0 00-1.624 0L3 13.001a11.6 11.6 0 002.81 7.76"/><path d="M2 20c.6.5 1.2 1 2.5 1 2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1s1.2 1 2.5 1c2.5 0 2.5-2 5-2 1.3 0 1.9.5 2.5 1"/></>,
  manufacturing: <><path d="M12 16h.01"/><path d="M16 16h.01"/><path d="M3 19a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V8.5a.5.5 0 0 0-.769-.422l-4.462 2.844A.5.5 0 0 1 15 10.5v-2a.5.5 0 0 0-.769-.422L9.77 10.922A.5.5 0 0 1 9 10.5V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2z"/><path d="M8 16h.01"/></>,
  construction: <><path d="M10 10V5a1 1 0 0 1 1-1h2a1 1 0 0 1 1 1v5"/><path d="M14 6a6 6 0 0 1 6 6v3"/><path d="M4 15v-3a6 6 0 0 1 6-6"/><rect x="2" y="15" width="20" height="4" rx="1"/></>,
  mining_energy: <><path d="m14 13-8.381 8.38a1 1 0 0 1-3.001-3L11 9.999"/><path d="M15.973 4.027A13 13 0 0 0 5.902 2.373c-1.398.342-1.092 2.158.277 2.601a19.9 19.9 0 0 1 5.822 3.024"/><path d="M16.001 11.999a19.9 19.9 0 0 1 3.024 5.824c.444 1.369 2.26 1.676 2.603.278A13 13 0 0 0 20 8.069"/><path d="M18.352 3.352a1.205 1.205 0 0 0-1.704 0l-5.296 5.296a1.205 1.205 0 0 0 0 1.704l2.296 2.296a1.205 1.205 0 0 0 1.704 0l5.296-5.296a1.205 1.205 0 0 0 0-1.704z"/></>,
  staffing_agency: <><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><path d="M16 3.128a4 4 0 0 1 0 7.744"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><circle cx="9" cy="7" r="4"/></>,
  any: <><circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20"/><path d="M2 12h20"/></>,
  corporate_finance: <><path d="M16 20V4a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/><rect width="20" height="14" x="2" y="6" rx="2"/></>,
  software_ai: <><path d="m16 18 6-6-6-6"/><path d="m8 6-6 6 6 6"/></>,
  it_services: <><rect width="20" height="8" x="2" y="2" rx="2" ry="2"/><rect width="20" height="8" x="2" y="14" rx="2" ry="2"/><line x1="6" x2="6.01" y1="6" y2="6"/><line x1="6" x2="6.01" y1="18" y2="18"/></>,
  games_animation: <><line x1="6" x2="10" y1="11" y2="11"/><line x1="8" x2="8" y1="9" y2="13"/><line x1="15" x2="15.01" y1="12" y2="12"/><line x1="18" x2="18.01" y1="10" y2="10"/><path d="M17.32 5H6.68a4 4 0 0 0-3.978 3.59c-.006.052-.01.101-.017.152C2.604 9.416 2 14.456 2 16a3 3 0 0 0 3 3c1 0 1.5-.5 2-1l1.414-1.414A2 2 0 0 1 9.828 16h4.344a2 2 0 0 1 1.414.586L17 18c.5.5 1 1 2 1a3 3 0 0 0 3-3c0-1.545-.604-6.584-.685-7.258-.007-.05-.011-.1-.017-.151A4 4 0 0 0 17.32 5z"/></>,
  again: <><path d="M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8"/><path d="M3 3v5h5"/></>,
  mic: <><path d="M12 19v3"/><path d="M19 10v2a7 7 0 0 1-14 0v-2"/><rect x="9" y="2" width="6" height="13" rx="3"/></>,
  clock: <><circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/></>,
  pause: <><rect x="14" y="3" width="5" height="18" rx="1"/><rect x="5" y="3" width="5" height="18" rx="1"/></>,
  play: <path d="M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z"/>,
};

function InterviewIcon({name, size = 18}) {
  return <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2"
    strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">{INTERVIEW_ICONS[name]}</svg>;
}

const INTERVIEW_GROUPS = [
  ['金融', 'Finance', [
    ['banking', '银行', 'Banking'], ['accounting', '会计', 'Accounting'], ['insurance', '保险', 'Insurance'],
    ['wealth', '财富管理', 'Wealth management'], ['fintech', '金融科技', 'Fintech'], ['corporate_finance', '企业财务', 'Corporate finance'],
  ]],
  ['科技与媒体', 'Tech and media', [
    ['software_ai', '软件与人工智能', 'Software and AI'], ['it_services', 'IT 服务', 'IT services'], ['data_roles', '数据分析', 'Data and analytics'],
    ['telecom', '电信', 'Telecom'], ['ecommerce', '电商', 'E-commerce'], ['agencies_media', '营销机构', 'Marketing agencies'],
    ['games_animation', '游戏与动画', 'Games and animation'],
  ]],
  ['公共与专业机构', 'Public and professional', [
    ['federal', '联邦政府', 'Federal government'], ['bc_public_service', '卑诗省公共服务', 'BC Public Service'], ['city', '市政府', 'Cities'],
    ['crown_corp', '国有公司', 'Crown corporations'], ['post_secondary', '高校', 'Universities'], ['schools_education', '学区', 'School boards'],
    ['health_care', '医疗机构', 'Health authorities'], ['nonprofit_arts', '非营利机构', 'Non-profits'], ['law_immigration', '律所与移民服务', 'Law and immigration'],
    ['real_estate_property', '房地产', 'Property'], ['consulting_research', '咨询与研究', 'Consulting and research'],
    ['assistant_admin', '行政助理', 'Administrative support'],
  ]],
  ['商贸与工业', 'Shops, trade and industry', [
    ['food_service', '餐饮', 'Food service'], ['retail', '零售', 'Retail'], ['hotels_tourism', '酒店与旅游', 'Hotels and tourism'],
    ['logistics_customs', '物流与报关', 'Logistics and customs'], ['wholesale_trade', '批发与进出口', 'Import and export'],
    ['manufacturing', '制造业', 'Manufacturing'], ['construction', '建筑', 'Construction'], ['mining_energy', '采矿与能源', 'Mining and energy'],
    ['staffing_agency', '招聘机构', 'Staffing agencies'], ['any', '通用', 'Every employer'],
  ]],
];
const INTERVIEW_INDUSTRIES = Object.fromEntries(INTERVIEW_GROUPS.flatMap(([, , group]) =>
  group.map(([id, zh, en]) => [id, [zh, en]])));
const INTERVIEW_SIZES = [
  ['startup', '初创', 'Startup', '初创，少于 50 人', 'Startup, under 50'],
  ['small', '小型', 'Small', '小型，少于 50 人', 'Small, under 50'],
  ['mid', '中型', 'Mid', '中型，50 至 1,000 人', 'Mid, 50 to 1,000'],
  ['large', '大型', 'Large', '大型，超过 1,000 人', 'Large, over 1,000'],
  ['public', '公共', 'Public', '公共机构', 'Public body'],
];
const INTERVIEW_FORMATS = [
  ['phone', '电话', 'Phone'], ['video', '视频', 'Video'], ['in_person', '现场', 'In person'], ['recorded', '录制回答', 'Recorded'],
];
const INTERVIEW_TOPICS = {
  about_you: ['自我介绍', 'About you'], why_us: ['求职动机', 'Why us'], the_job: ['职位理解', 'The role'],
  strengths: ['优势与成果', 'Strengths'], plans: ['职业规划', 'Plans'], work_style: ['工作方式', 'Work style'],
  customers: ['客户', 'Customers'], selling: ['销售', 'Selling'], teamwork: ['团队合作', 'Your team'],
  leading: ['领导力', 'Leadership'], priorities: ['优先事项', 'Priorities'], problem_solving: ['解决问题', 'Judgement'],
  change_learning: ['改变与学习', 'Learning'], initiative: ['主动性', 'Initiative'], mistakes: ['失误', 'Mistakes'],
  accuracy: ['准确性', 'Accuracy'], integrity: ['诚信与保密', 'Honesty'], communication: ['沟通', 'Communication'],
  finance_knowledge: ['金融与会计', 'Finance'], trade_knowledge: ['行业知识', 'Trade knowledge'],
  data_tools: ['数据与工具', 'Tools'], it_support: ['IT 支持', 'IT support'], work_task: ['任务与测试', 'Work task'],
  practical: ['入职安排', 'Practical details'], pay: ['薪酬', 'Pay'], private: ['隐私', 'Private questions'],
  closing: ['收尾', 'Closing'], ai_use: ['人工智能', 'AI use'],
};
const interviewIndustry = id => INTERVIEW_INDUSTRIES[id] ? T(...INTERVIEW_INDUSTRIES[id]) : String(id || '');
const interviewSize = id => {
  const size = INTERVIEW_SIZES.find(([key]) => key === id);
  return size ? T(size[1], size[2]) : T('各种规模', 'Any size');
};
const interviewTopic = id => INTERVIEW_TOPICS[id] ? T(...INTERVIEW_TOPICS[id]) : T('面试', 'Interview');
const interviewCount = n => countOf(n, '道题', 'question');
const interviewHash = (page, id) => id == null ? '' : '#' + page + '/' + encodeURIComponent(id);
function interviewHref(hash = '', region = regionNow) {
  const params = new URLSearchParams(tabHref('interviews').slice(1));
  if (region !== regionFromUrl()) params.set('region', region);
  return '?' + params.toString() + hash;
}
function interviewRoute(hash) {
  const match = /^#(application|employer|practise)\/([^/]+)$/.exec(hash);
  if (!match) return {};
  try { return { page: match[1], id: decodeURIComponent(match[2]) }; } catch { return {}; }
}

function useInterviews(generation, repo) {
  const [, refresh] = useState(0);
  const store = useMemo(() => DEMO ? {
    bank: { rows: InterviewsSample.rows }, practice: { value: InterviewsSample.practice() },
  } : { bank: {}, practice: {} }, [generation, repo]);
  const connection = jobConnection;
  useEffect(() => holdFile('interviewPractice', () => store.practice.value, value => {
    store.practice = { value };
    refresh(n => n + 1);
  }), [store]);

  const load = async (kind, retry = false) => {
    if (DEMO || !repo || store[kind].loading || (!retry && (store[kind].rows || store[kind].value || store[kind].error))) return;
    store[kind] = { loading: true };
    refresh(n => n + 1);
    try {
      if (kind === 'bank') {
        const file = await ghFetchFile(Interviews.BANK_PATH);
        store.bank = file ? { rows: Interviews.parseBank(file.text) } : { error: 'missing' };
      } else {
        store.practice = { value: Interviews.parsePractice(await ghRead(Interviews.PRACTICE_PATH)) };
      }
    } catch {
      store[kind] = { error: 'read' };
    }
    refresh(n => n + 1);
  };
  const open = () => { void load('bank'); void load('practice'); };
  const update = (map, id, patch, delay = 0) => {
    if (!store.practice.value || (!DEMO && (connection !== jobConnection || repo !== ghCfg().repo))) return;
    const value = Interviews.update(store.practice.value, map, id, patch);
    if (SafeMerge.same(value, store.practice.value)) return;
    store.practice = { value };
    refresh(n => n + 1);
    if (!DEMO) ghWrite(Interviews.PRACTICE_PATH, value, { interviewConnection: connection, delay }).catch(dispatchSaveErr);
  };
  return { ...store, open, update, retry: kind => load(kind, true), read: kind => load(kind), connected: Boolean(repo) || DEMO };
}

function InterviewReadStatus({ iv, kind }) {
  const status = iv[kind];
  if (!iv.connected) return <p className="hint">{T('连接私有仓库以读取面试资料。', 'Connect your private repo to read interview material.')}</p>;
  if (!status.error) return <p className="hint" role="status">{T('正在读取面试资料…', 'Loading interview material…')}</p>;
  const message = kind === 'practice' ? T('无法读取你的面试练习。', 'Couldn’t read your interview practice.')
    : status.error === 'missing' ? T('私有仓库里没有面试题库。', 'The interview bank is missing from your private repo.')
    : T('无法读取面试题库。', 'Couldn’t read the interview bank.');
  return <div className="iv-read"><p role="alert">{message}</p>
    <button type="button" className="btn btn-sm" onClick={() => iv.retry(kind)}>{T('重试', 'Retry')}</button>
  </div>;
}

function InterviewLink({ go, page, id, tab = 'interviews', region, className, children, ...rest }) {
  const hash = interviewHash(page, id);
  return <a href={tab === 'interviews' ? interviewHref(hash, region) : tabHref(tab)} className={className} {...rest} onClick={event => {
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    go(tab, { hash, region });
  }}>{children}</a>;
}

function InterviewBack({ children, ...props }) {
  return <InterviewLink className="back-link iv-back" {...props}>
    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="m15 6-6 6 6 6"/></svg>{children}
  </InterviewLink>;
}

function useInterviewHeading(...deps) {
  const heading = useRef(null);
  useEffect(() => {
    window.scrollTo(0, 0);
    heading.current?.focus({ preventScroll: true });
  }, deps);
  return heading;
}

function InterviewSources({ row }) {
  const kinds = {
    candidate: T('候选人自述', 'A candidate’s own report'),
    employer: T('雇主页面', 'An employer’s page'),
    guide: T('求职指南', 'A career guide'),
    official: T('机构指引', 'An official resource'),
    sample: T('虚构示例', 'Fictional example'),
  };
  return <p className="iv-source">{row.sources.map((source, index) => {
    const yearPattern = /^(?:19|20)\d{2}/;
    const year = (yearPattern.exec(source.date || '') || yearPattern.exec(source.year || ''))?.[0];
    const label = (kinds[source.evidence] || T('来源', 'Source')) + (year ? T(`，${year} 年`, `, ${year}`) : '');
    const unchecked = source.checked && source.checked !== 'opened';
    return <span key={index}>{/^https?:\/\//i.test(source.url || '') ?
      <a href={source.url} target="_blank" rel="noreferrer" title={source.employer || undefined}>
        {label}<Icon name="open" size={12}/>
      </a> : label}{unchecked && T('（链接未经核实）', ' (link unverified)')}</span>;
  })}{!row.sources.length && <span>{T('未标注来源', 'Source unspecified')}</span>}</p>;
}

function InterviewAnswer({ row, source = true }) {
  return <>
    {(row.shows || row.sinks) && <div className="weigh">
      {row.shows && <div className="yes"><Icon name="check"/><span><span className="sr-only">{T('好的回答体现：', 'A good answer shows: ')}</span>{row.shows}</span></div>}
      {row.sinks && <div className="no"><Icon name="x"/><span><span className="sr-only">{T('容易失分：', 'What goes wrong: ')}</span>{row.sinks}</span></div>}
    </div>}
    {row.model && <p className="say"><span className="sr-only">{T('回答示例：', 'Sample answer: ')}</span>{row.model}</p>}
    {source && <InterviewSources row={row}/>}
  </>;
}

function InterviewQuestions({ rows, doc, kinds = false, sources = false, context }) {
  const [open, setOpen] = useState(null);
  const list = React.useId();
  return <ul className={`qs${kinds ? ' wide-kind' : ''}`}>
    {rows.map(row => {
      const expanded = open === row.id, mark = doc && Interviews.markOf(doc, row.id);
      const panel = list + '-' + row.id;
      const markName = mark === 'good' ? T('已练好', 'Good') : mark === 'again' ? T('再练一次', 'Say again') : T('还没练习', 'Not practised');
      return <li key={row.id} data-question={row.id}>
        <button type="button" className="q" aria-expanded={expanded} aria-controls={panel} onClick={() => setOpen(expanded ? null : row.id)}>
          <span className={`mk ${mark || ''}`} title={markName}><span className="sr-only">{markName}</span>
            {mark === 'good' && <Icon name="check" size={13}/>}
            {mark === 'again' && <InterviewIcon name="again" size={18}/>}
          </span>
          <span className="kind">{kinds ? interviewIndustry(row.industry) : interviewTopic(row.topic)}</span>
          <b>{row.text} <Icon name="chevron" size={14}/></b>
        </button>
        {context?.(row) && <p className="iv-row-context">{context(row)}</p>}
        {sources && <div className="iv-row-source"><InterviewSources row={row}/></div>}
        <div id={panel} className="open-q" hidden={!expanded}>{expanded && <InterviewAnswer row={row} source={!sources}/>}</div>
      </li>;
    })}
  </ul>;
}

function InterviewBars({ rows, doc, current }) {
  if (!rows.length) return null;
  return <div className="bars" aria-hidden="true">{rows.map(row => <i key={row.id}
    className={`${Interviews.markOf(doc, row.id) || ''}${row.id === current ? ' now' : ''}`}/>)}</div>;
}

function InterviewTally({ rows, doc }) {
  if (!rows.length) return null;
  const good = rows.filter(row => Interviews.markOf(doc, row.id) === 'good').length;
  const again = rows.filter(row => Interviews.markOf(doc, row.id) === 'again').length;
  const fresh = rows.length - good - again;
  return <p className="tally">
    {good > 0 && <span>{T(`${good} 道已练好`, `${good} good`)}</span>}
    {again > 0 && <span>{T(`${again} 道要再练`, `${again} to say again`)}</span>}
    {fresh > 0 && <span>{T(`${fresh} 道还没练`, `${fresh} new`)}</span>}
  </p>;
}

function InterviewSizeFilter({ size, setSize }) {
  return <div className="seg sizes" role="group" aria-label={T('雇主规模', 'Size of employer')}>
    {[['', '全部', 'All'], ...INTERVIEW_SIZES].map(([key, zh, en]) =>
      <button key={key} type="button" aria-pressed={key === size} onClick={() => setSize(key)}>{T(zh, en)}</button>)}
  </div>;
}

function interviewDate(value, weekday) {
  const date = new Date(value || NaN);
  if (!Number.isFinite(+date)) return '';
  return new Intl.DateTimeFormat(T('zh-CN', 'en-CA'), {
    weekday, month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', hourCycle: 'h23',
  }).format(date);
}

// "Interview Wed, Mar 3, 14:30" for an application whose interview is still to come, else ''
function meetingOf(iv, id) {
  const at = iv.practice.value && Interviews.entry(iv.practice.value, 'apps', id)?.at;
  return at && +new Date(at) >= Date.now() ? T('面试 ', 'Interview ') + interviewDate(at, 'short') : '';
}
// the same, for a page that has not read the practice file yet; it reads only when someone is talking
function useMeeting(iv, talking, id) {
  useEffect(() => { if (talking) void iv.read('practice'); }, [talking, iv.connected]);
  return talking ? meetingOf(iv, id) : '';
}

function interviewQuestionsFor(rows, job, details) {
  if (!rows || !details.industry || !details.size) return [];
  return Interviews.choose(rows, details.industry, details.size, job.role || '', job.company || '');
}

function InterviewsHome({ iv, applications, go, size, setSize, query, setQuery }) {
  const heading = useInterviewHeading();
  const search = useRef(null);
  const doc = iv.practice.value, rows = iv.bank.rows;
  const questions = useMemo(() => (rows || []).filter(row => row.type === 'question'), [rows]);
  const now = new Date();
  const entries = doc ? applications.map(item => ({ ...item, interview: Interviews.details(doc, item.job) })) : [];
  const upcoming = entries.filter(({ interview, where }) => !['closed', 'withdrawn'].includes(where) && +new Date(interview.at) >= +now)
    .sort((a, b) => new Date(a.interview.at) - new Date(b.interview.at));
  const sent = entries.filter(item => item.group === 'sent');
  const undated = sent.filter(item => !item.interview.at && ['sent', 'talking'].includes(item.where))
    .sort((a, b) => new Date(b.stamp || 0) - new Date(a.stamp || 0));
  const [next, ...later] = upcoming;
  const days = next ? Book.daysBetween(localISO(now), localISO(new Date(next.interview.at))) : null;
  const title = days === 0 ? T('今天有面试', 'Interview today') : days === 1 ? T('明天有面试', 'Interview tomorrow')
    : next ? T(`${days} 天后面试`, `Interview in ${days} days`) : T('面试', 'Interviews');
  const nextQuestions = next ? interviewQuestionsFor(rows, next.job, next.interview) : [];
  const nextLinks = (list, label, dayOf) => list.length > 0 && <div className="nextup">
    <h3>{label}</h3>{list.slice(0, 3).map(item => <InterviewLink className="nx" key={item.job.id} go={go} page="application" id={item.job.id}>
      <span>{dayOf(item)}</span><b>{item.job.company}</b><Icon name="chevron" size={14}/>
    </InterviewLink>)}
  </div>;
  const term = query.trim().toLowerCase();
  const found = term ? questions.filter(row => Interviews.matches(row, '', size) && row.text.toLowerCase().includes(term)) : [];
  const [show, setShow] = useState(40);
  const clear = () => { setQuery(''); setShow(40); search.current?.focus(); };
  const onSearchFocus = () => {
    if (matchMedia('(max-width: 760px)').matches) search.current?.closest('.find')?.scrollIntoView({ block: 'start' });
  };
  return <div className="today iv-page" data-interviews="home">
    <section className="sheet" aria-label={T('你的面试', 'Your interviews')}>
      <h1 ref={heading} tabIndex={-1}>{title}</h1>
      {next && <article className="now-card">
        <p className="kind">{interviewDate(next.interview.at, 'short')}</p>
        <h2>{next.job.company}</h2><p className="role">{next.job.role}</p>
        <InterviewBars rows={nextQuestions} doc={doc}/><InterviewTally rows={nextQuestions} doc={doc}/>
        <div className="acts">
          {nextQuestions.length > 0 && <InterviewLink className="btn" go={go} page="practise" id={next.job.id}>
            <InterviewIcon name="mic" size={16}/>{T('练习', 'Practise')}
          </InterviewLink>}
          <InterviewLink className={nextQuestions.length ? 'btn ghost' : 'btn'} go={go} page="application" id={next.job.id}>{T('查看流程', 'See the steps')}</InterviewLink>
        </div>
      </article>}
      {!doc ? <InterviewReadStatus iv={iv} kind="practice"/> : <>
        {!next && <p className="iv-sheet-empty">{T('还没有安排面试。', 'No interviews scheduled.')}</p>}
        {nextLinks(later, T('之后的面试', 'After that'), item => shortDay(item.interview.at.slice(0, 10)))}
        {nextLinks(undated, T('已投递，日期未定', 'Sent, no date yet'), item => shortDay(item.stamp))}
        <InterviewLink className="allfor" go={go} tab="tracker">{sent.length ? T(`全部 ${sent.length} 份申请`, `All ${sent.length} applications`)
          : T('全部申请', 'All applications')}<Icon name="chevron" size={14}/></InterviewLink>
      </>}
    </section>
    <section className="records" aria-label={T('按雇主类型查题', 'Questions by kind of employer')}>
      {rows ? <>
        <div className="find">
          <label className="field"><Icon name="search"/><span className="sr-only">{T('搜索面试题', 'Search the questions')}</span>
            <input type="search" id="iv-search" ref={search} value={query} onFocus={onSearchFocus}
              placeholder={T(`搜索 ${questions.length} 道题`, `Search ${interviewCount(questions.length)}`)}
              onChange={event => { setQuery(event.target.value); setShow(40); }}/>
          </label>
          <InterviewSizeFilter size={size} setSize={key => { setSize(key); setShow(40); }}/>
        </div>
        {term ? <div id="iv-results">
          <p className="sr-only" role="status">{interviewCount(found.length)}</p>
          {found.length ? <>
            <InterviewQuestions rows={found.slice(0, show)} doc={doc} kinds sources key={term + size}/>
            {found.length > show && <button className="btn iv-more" type="button" onClick={() => setShow(show + 40)}>{T('显示更多题目', 'Show more questions')}</button>}
          </> : <div className="empty"><h2>{T(`没有包含“${query.trim()}”的题目`, `No question has “${query.trim()}”`)}</h2>
            <button type="button" className="btn" onClick={clear}>{T('清除搜索', 'Clear search')}</button>
          </div>}
        </div> : <InterviewKinds rows={rows} size={size} go={go}/>}
      </> : <InterviewReadStatus iv={iv} kind="bank"/>}
    </section>
  </div>;
}

function InterviewKinds({ rows, size, go }) {
  const sections = INTERVIEW_GROUPS.map(([zh, en, group]) => ({
    title: T(zh, en),
    types: group.map(([id]) => {
      const matches = rows.filter(row => Interviews.matches(row, id, size));
      return { id, hasRows: matches.length > 0, count: matches.filter(row => row.type === 'question').length };
    }).filter(type => type.hasRows),
  })).filter(section => section.types.length);
  if (!sections.length) return <p className="hint">{T('没有这个规模的资料。', 'No material for this employer size.')}</p>;
  return sections.map(({ title, types }) => <section className="kinds" key={title}><h2>{title}</h2>
    <ul>{types.map(({ id, count }) => <li key={id}><InterviewLink go={go} page="employer" id={id}>
      <i><InterviewIcon name={id} size={20}/></i><span><b>{interviewIndustry(id)}</b><small>{interviewCount(count)}</small></span>
    </InterviewLink></li>)}</ul>
  </section>);
}

function interviewPlace(row) {
  return row.where.map(([industry, size]) => `${interviewIndustry(industry)} · ${interviewSize(size)}`).join(T('；', '; '));
}

function interviewStepList(row, step = '') {
  const current = row.steps.findIndex(item => item.name.toLowerCase() === step.trim().toLowerCase());
  return <ol className="steps" data-compact={row.steps.length > 6 ? 'true' : undefined}>
    {row.steps.map(({ name, note }, index) => <li key={index} className={index === current ? 'next' : index < current ? 'past' : ''}
      aria-current={index === current ? 'step' : undefined}><b>{name}</b>{note && <small>{note}</small>}</li>)}
  </ol>;
}

function InterviewProcess({ row, timeline = false, step = '', showPlace = false }) {
  const length = row.length && row.length !== 'not stated' ? row.length : '';
  return <>
    {showPlace && <p className="iv-process-name">{row.employer && `${row.employer} · `}{interviewPlace(row)}</p>}
    {timeline && row.steps.length > 0 ? interviewStepList(row, step) : row.steps.length
      ? <ol>{row.steps.map(({ name, note }, index) => <li key={index}>{name}{note && <small>{note}</small>}</li>)}</ol>
      : <p>{row.text}</p>}
    {length && <p className="iv-process-length">{length}</p>}
    <InterviewSources row={row}/>
  </>;
}

function InterviewFirms({ rows, firstOpen = false, showPlace = false }) {
  return <div className="firms">{rows.map((row, index) => <details key={row.id} open={firstOpen && index === 0 ? true : undefined}>
    <summary>{row.employer || interviewIndustry(row.industry)}
      <small>{showPlace ? interviewPlace(row) : interviewSize(row.size)}</small><Icon name="chevron" size={14}/>
    </summary>
    <InterviewProcess row={row}/>
  </details>)}</div>;
}

function InterviewPlainRows({ rows, sources = true, context }) {
  return <ul className="plain-list">{rows.map(row => <li key={row.id}>
    {row.text}{context?.(row) && <small className="iv-row-context">{context(row)}</small>}
    {sources && <InterviewSources row={row}/>}
  </li>)}</ul>;
}

function InterviewEmployer({ id, iv, size, setSize, go }) {
  const heading = useInterviewHeading(id);
  const doc = iv.practice.value, rows = iv.bank.rows;
  const of = type => (rows || []).filter(row => row.type === type && Interviews.matches(row, id, size));
  const questions = of('question'), process = of('process'), difference = of('difference'), ask = of('ask'), rules = of('rule');
  return <div className="iv-page" data-interviews="employer">
    <InterviewBack go={go}>{T('所有雇主', 'All employers')}</InterviewBack>
    <header className="kind-head"><h1 ref={heading} tabIndex={-1}><i><InterviewIcon name={id} size={24}/></i>{interviewIndustry(id)}</h1>
      <InterviewSizeFilter size={size} setSize={setSize}/>
    </header>
    {rows ? <div className="kind-grid">
      <section><div className="part-h"><h2 className="iv-h">{interviewCount(questions.length)}</h2></div>
        <InterviewQuestions rows={questions} doc={doc} sources key={id + size}/>
      </section>
      <aside>
        {process.length > 0 && <section><h2 className="iv-h">{T('招聘流程', 'How they hire')}</h2>
          <InterviewFirms rows={process} firstOpen key={id + size}/>
        </section>}
        {difference.length > 0 && <section className="part"><h2 className="iv-h">{T('有哪些不同', 'What is different')}</h2><InterviewPlainRows rows={difference}/></section>}
        {ask.length > 0 && <section className="part"><h2 className="iv-h">{T('可以问他们', 'Ask them')}</h2><InterviewPlainRows rows={ask}/></section>}
        {rules.length > 0 && <details className="part"><summary>{T('相关规定', 'Related rules')}</summary><InterviewPlainRows rows={rules}/></details>}
      </aside>
    </div> : <InterviewReadStatus iv={iv} kind="bank"/>}
  </div>;
}

function InterviewMeeting({ details, doc, rows, job, edit, go }) {
  const { at, how, step } = details;
  const format = INTERVIEW_FORMATS.find(([key]) => key === how);
  const left = rows.filter(row => Interviews.markOf(doc, row.id) !== 'good').length;
  const practiceLabel = left && left < rows.length ? T(`练习剩下的 ${left} 道`, `Practise the ${left} left`)
    : T(`练习 ${rows.length} 道题`, `Practise ${interviewCount(rows.length)}`);
  return <section className="meet" aria-label={T('面试安排', 'Interview details')}>
    <h2>{interviewDate(at, 'long') || T('日期未定', 'No date yet')}</h2>
    <p>{[step, format && T(format[1], format[2])].filter(Boolean).join(' · ')}</p>
    {rows.length > 0 && <InterviewLink className="btn" go={go} page="practise" id={job.id}>
      <InterviewIcon name="mic" size={16}/>{practiceLabel}
    </InterviewLink>}
    <InterviewBars rows={rows} doc={doc}/><InterviewTally rows={rows} doc={doc}/>
    <details className="iv-schedule">
      <summary>{at ? T('编辑面试安排', 'Edit interview details') : T('填写面试安排', 'Add interview details')}<Icon name="chevron" size={14}/></summary>
      <div className="iv-when-fields">
        <label>{T('面试日期和时间', 'Interview date and time')}<input type="datetime-local" value={at} onChange={event => edit('at', event.target.value)}/></label>
        <label>{T('面试形式', 'Interview format')}<select value={how} onChange={event => edit('how', event.target.value)}>
          <option value="">{T('选择形式', 'Choose format')}</option>
          {INTERVIEW_FORMATS.map(([key, zh, en]) => <option key={key} value={key}>{T(zh, en)}</option>)}
        </select></label>
        <label>{T('面试阶段', 'Interview step')}<input type="text" value={step} onChange={event => edit('step', event.target.value)}/></label>
      </div>
    </details>
  </section>;
}

function InterviewPreviews({ title, rows, type, industry, size, company }) {
  const result = Interviews.nearby(rows, type, industry, size, company);
  const shown = [...result.own, ...result.rows].slice(0, 3);
  const generic = type === 'ask' && result.exact
    ? rows.filter(row => row.type === 'ask' && Interviews.matches(row, 'any', size) && !shown.includes(row)).slice(0, 3 - shown.length)
    : [];
  return <section><h2 className="iv-h">{title}</h2>
    {!result.exact && !result.own.length && <p className="hint">{shown.length
      ? T('没有匹配的资料，以下是最接近的例子。', 'No matching material. These are the closest examples.')
      : T('还没有这类资料。', 'No material for this yet.')}</p>}
    {shown.length > 0 && <InterviewPlainRows rows={[...shown, ...generic]}
      context={row => Interviews.matches(row, industry, size) || row.where.some(([i]) => i === 'any') ? '' : interviewPlace(row)}/>}
  </section>;
}

function InterviewPanel({ job, iv, go }) {
  useEffect(() => { iv.open(); }, []);
  const doc = iv.practice.value, rows = iv.bank.rows;
  if (!doc) return <div className="iv-panel"><InterviewReadStatus iv={iv} kind="practice"/>
    {iv.bank.error && <InterviewReadStatus iv={iv} kind="bank"/>}
  </div>;
  const details = Interviews.details(doc, job), { industry, size, step } = details;
  const picked = interviewQuestionsFor(rows, job, details);
  const edit = (key, value) => iv.update('apps', job.id, { [key]: value }, 500);
  const result = rows && industry && size ? Interviews.nearby(rows, 'process', industry, size, job.company) : null;
  const ownSteps = (result?.own || []).filter(row => row.steps.length), ownText = ownSteps.length ? null : result?.own[0];
  const [primary, ...other] = [...ownSteps, ...(result?.rows || [])];
  return <div className="iv-panel">
    <InterviewMeeting details={details} doc={doc} rows={picked} job={job} edit={edit} go={go}/>
    <section className="part">
      <div className="part-h"><h2 className="iv-h">{T('面试流程', 'The steps')}</h2>
        <div className="pick">
          <select aria-label={T('雇主行业', 'Kind of employer')} value={industry} onChange={event => edit('industry', event.target.value)}>
            <option value="">{T('选择行业', 'Choose industry')}</option>
            {Object.entries(INTERVIEW_INDUSTRIES).map(([id, labels]) => <option key={id} value={id}>{T(...labels)}</option>)}
          </select>
          <select aria-label={T('雇主规模', 'Size of employer')} value={size} onChange={event => edit('size', event.target.value)}>
            <option value="">{T('选择规模', 'Choose size')}</option>
            {INTERVIEW_SIZES.map(([id, , , zh, en]) => <option key={id} value={id}>{T(zh, en)}</option>)}
          </select>
        </div>
      </div>
      {!rows ? <InterviewReadStatus iv={iv} kind="bank"/> : !result ? <p className="hint">
        {T('选择行业和规模，查看流程和面试题。', 'Choose an industry and size to see steps and questions.')}
      </p> : <>
        {ownText && <div className="iv-own"><InterviewProcess row={ownText}/></div>}
        {!result.exact && !ownSteps.length && <p className="hint">{primary
          ? T('没有匹配的流程，以下是最接近的例子。', 'No matching process. Here is the closest example.')
          : T('还没有面试流程资料。', 'No hiring process is available yet.')}</p>}
        {primary && <InterviewProcess row={primary} timeline step={result.exact || ownSteps.length ? step : ''} showPlace/>}
        {other.length > 0 && <InterviewFirms rows={other.slice(0, 2)} showPlace key={industry + size}/>}
      </>}
    </section>
    {result && <>
      <section className="part">
        <div className="part-h"><h2 className="iv-h">{T(`可能会问的 ${picked.length} 道题`, `${interviewCount(picked.length)} to expect`)}</h2></div>
        {!picked.some(row => Interviews.matches(row, industry, size)) &&
          <p className="hint">{picked.length ? T('没有匹配的题目，以下是相关练习题。', 'No matching questions. These are related practice questions.')
            : T('还没有适合这份申请的题目。', 'No questions for this application yet.')}</p>}
        <InterviewQuestions rows={picked} doc={doc} context={row => Interviews.matches(row, industry, size) || row.where.some(([i]) => i === 'any') ? '' : interviewPlace(row)}
          key={industry + size}/>
      </section>
      <div className="two">
        <InterviewPreviews title={T('有哪些不同', 'What is different')} type="difference" rows={rows} industry={industry} size={size} company={job.company}/>
        <InterviewPreviews title={T('可以问他们', 'Ask them')} type="ask" rows={rows} industry={industry} size={size} company={job.company}/>
      </div>
    </>}
  </div>;
}

function InterviewKitApplication({ item, iv, go }) {
  const heading = useInterviewHeading(item.job.id);
  return <div className="job-detail-sheet" data-interviews="application">
    <InterviewBack go={go}>{T('面试', 'Interviews')}</InterviewBack>
    <div className="jobpage"><div className="job-main">
      <header className="jh"><h1 ref={heading} tabIndex={-1}>{item.job.company}</h1><p className="jh-role">{item.job.role}</p>
        {item.job.location && <p className="facts">{item.job.location}</p>}</header>
      <nav className="jt iv-tabs" aria-label={T('申请详情', 'Application details')}>
        <a aria-current="page" href={tabHref('interviews') + interviewHash('application', item.job.id)}>{T('面试', 'Interview')}</a>
        <a href={kitHref(item.kit)}>{T('投递材料包', 'Apply kit')}</a>
      </nav>
      <InterviewPanel job={item.job} iv={iv} go={go}/>
    </div></div>
  </div>;
}

const interviewClockText = seconds => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
function InterviewRound({ rows, job, iv, go }) {
  const doc = iv.practice.value;
  const [queue, setQueue] = useState(() => Interviews.round(rows, doc));
  const [index, setIndex] = useState(0), [results, setResults] = useState({});
  const [shown, setShown] = useState(false), [paused, setPaused] = useState(false), [seconds, setSeconds] = useState(0);
  const clock = useRef({ start: performance.now(), elapsed: 0 });
  const row = queue[index];
  const heading = useInterviewHeading(index, shown, queue);
  const elapsed = () => clock.current.elapsed + (clock.current.start == null ? 0 : performance.now() - clock.current.start);
  const sampleSeconds = () => Math.floor(elapsed() / 1000);
  useEffect(() => {
    if (!row || shown || paused) return;
    const timer = setInterval(() => setSeconds(sampleSeconds()), 250);
    return () => clearInterval(timer);
  }, [row, shown, paused]);

  const stop = () => {
    clock.current = { start: null, elapsed: elapsed() };
    setSeconds(sampleSeconds());
  };
  const toggle = () => {
    if (paused) clock.current.start = performance.now();
    else stop();
    setPaused(!paused);
  };
  const reveal = () => { stop(); setShown(true); };
  const resetClock = () => {
    clock.current = { start: performance.now(), elapsed: 0 };
    setSeconds(0); setPaused(false); setShown(false);
  };
  const mark = value => {
    if (!shown || !row) return;
    setResults({ ...results, [row.id]: value });
    iv.update('marks', row.id, { mark: value, at: new Date().toISOString() });
    resetClock();
    setIndex(index + 1);
  };
  const back = <InterviewBack go={go} page="application" id={job.id}>{job.company}</InterviewBack>;
  if (!row) {
    const again = queue.filter(item => results[item.id] === 'again');
    const good = queue.filter(item => results[item.id] === 'good');
    return <div className="ask-page done" data-interviews="done">{back}<div className="answered">
      <section className="ask"><div className="ask-top"><InterviewBars rows={rows} doc={doc}/></div>
        <div className="ask-body">
          <h1 ref={heading} tabIndex={-1}>{again.length
            ? T(`${good.length} 道已练好，${again.length} 道要再练`, `${good.length} good, ${again.length} to say again`)
            : T(`${queue.length} 道都练好了`, `All ${queue.length} good`)}</h1>
        </div>
        <div className="acts">{again.length
          ? <button type="button" className="btn" onClick={() => { resetClock(); setResults({}); setQueue(again); setIndex(0); }}>
            {T(`再练 ${again.length} 道`, `Say the ${again.length} again`)}
          </button> : <InterviewLink className="btn" go={go} page="application" id={job.id}>{T('完成', 'Done')}</InterviewLink>}</div>
      </section>
      <section className="paper" aria-label={T('本轮题目', 'Questions from this round')}>
        <InterviewQuestions rows={[...again, ...good]} doc={doc}/>
      </section>
    </div></div>;
  }
  const remaining = queue.length - index;
  const long = row.text.length > 95 ? 'long' : row.text.length > 45 ? 'mid' : '';
  const short = ['pay', 'practical', 'closing'].includes(row.topic);
  const usual = short ? T('通常 30–60 秒', 'Usually 30–60 seconds') : T('通常 1–2 分钟', 'Usually 1–2 minutes');
  const onKey = event => {
    if (event.isDefaultPrevented() || event.repeat || event.nativeEvent.isComposing || event.metaKey || event.ctrlKey || event.altKey ||
      event.target.closest('input,textarea,select,[contenteditable="true"]')) return;
    if (!shown && event.key === ' ' && !event.target.closest('button,a')) { event.preventDefault(); reveal(); }
    if (shown && event.key === '1') mark('again');
    if (shown && event.key === '2') mark('good');
  };
  const card = <section className="ask">
    <div className="ask-top"><InterviewBars rows={rows} doc={doc} current={row.id}/>
      <span>{remaining === 1 ? T('最后一道', 'Last one') : T(`还剩 ${remaining} 道`, `${remaining} left`)}</span>
    </div>
    <div className="ask-body"><div><p className="topic">{interviewTopic(row.topic)}</p>
      <h1 ref={heading} tabIndex={-1} className={long}>{row.text}</h1></div>
      {shown ? <p className="took"><InterviewIcon name="clock" size={16}/>{T(`用时 ${interviewClockText(seconds)}`, `You took ${interviewClockText(seconds)}`)}</p>
        : <div className="iv-timer">
          <button type="button" className="clock" onClick={toggle} aria-label={paused ? T('继续计时', 'Resume timer') : T('暂停计时', 'Pause timer')}>
            <svg className="dial" viewBox="0 0 100 100" aria-hidden="true">
              <circle className="track" cx="50" cy="50" r="46"/>
              {seconds > 0 && <circle className="fill" cx="50" cy="50" r="46" pathLength="100"
                strokeDasharray={`${Math.min(100, seconds * 100 / (short ? 60 : 120))} 100`}/>}
            </svg>
            <time>{interviewClockText(seconds)}</time><i className="ps"><InterviewIcon name={paused ? 'play' : 'pause'}/></i>
          </button>
          <p>{usual}</p>
        </div>}
    </div>
    <div className="acts">{shown ? <>
      <button type="button" className="btn line" aria-keyshortcuts="1" onClick={() => mark('again')}><InterviewIcon name="again"/>{T('再练', 'Again')}</button>
      <button type="button" className="btn" aria-keyshortcuts="2" onClick={() => mark('good')}><Icon name="check"/>{T('练好了', 'Good')}</button>
    </> : <button type="button" className="btn" onClick={reveal}>{T('看一个好回答', 'Show a good answer')}</button>}</div>
  </section>;
  return <div className="ask-page" data-interviews={shown ? 'answer' : 'question'} onKeyDown={onKey}>{back}
    {shown ? <div className="answered">{card}<section className="paper" aria-label={T('回答要点', 'Answer guidance')}>
      <InterviewAnswer row={row}/>
      <div className="mine"><label htmlFor="iv-my-answer">{T('我的回答', 'My answer')}</label>
        <textarea id="iv-my-answer" value={Interviews.entry(doc, 'answers', row.id)?.text || ''}
          onChange={event => iv.update('answers', row.id, { text: event.target.value, at: new Date().toISOString() }, 600)}/>
      </div>
    </section></div> : card}
  </div>;
}

function InterviewPractice({ job, iv, go }) {
  const doc = iv.practice.value, rows = iv.bank.rows;
  const picked = doc && job ? interviewQuestionsFor(rows, job, Interviews.details(doc, job)) : [];
  if (picked.length) return <InterviewRound rows={picked} job={job} iv={iv} go={go} key={job.id}/>;
  return <div className="iv-page">
    <InterviewBack go={go} page="application" id={job?.id}>{job?.company || T('面试', 'Interviews')}</InterviewBack>
    <h1 tabIndex={-1}>{T('练习', 'Practise')}</h1>
    {!doc && <InterviewReadStatus iv={iv} kind="practice"/>}
    {!rows && <InterviewReadStatus iv={iv} kind="bank"/>}
    {doc && rows && <p>{job ? T('请在申请的面试标签中选择行业和规模，查看可练习的题目。', 'Choose an industry and size on the Interview tab to see questions to practise.')
      : T('找不到这份申请。', 'This application could not be found.')}</p>}
  </div>;
}

function InterviewsView({ route, iv, applications, standalone, go, renderJob }) {
  const [size, setSize] = useState(''), [query, setQuery] = useState('');
  useEffect(() => { iv.open(); }, [iv.connected]);
  const item = applications.find(({ job }) => String(job.id) === route.id) || standalone;
  if (route.page === 'practise') return <InterviewPractice job={item?.job} iv={iv} go={go}/>;
  if (route.page === 'employer' && Object.hasOwn(INTERVIEW_INDUSTRIES, route.id)) {
    return <InterviewEmployer id={route.id} iv={iv} size={size} setSize={setSize} go={go}/>;
  }
  if (route.page === 'application') {
    if (item) return item.kitOnly ? <InterviewKitApplication item={item} iv={iv} go={go}/> : renderJob(item.job);
    return <div className="iv-page"><InterviewBack go={go}>{T('面试', 'Interviews')}</InterviewBack>
      <h1 tabIndex={-1}>{T('找不到这份申请', 'Application not found')}</h1>
    </div>;
  }
  return <InterviewsHome iv={iv} applications={applications} go={go} size={size} setSize={setSize} query={query} setQuery={setQuery}/>;
}
