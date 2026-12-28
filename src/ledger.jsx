function stateName(state) {
  return ({yours:T('轮到你','Your turn'),ready:T('待发送','Ready to send'),saved:T('已收藏','Saved'),sent:T('已投递','Sent'),quiet:T('未回复','No reply'),talking:T('沟通中','Talking'),offer:T('已获 Offer','Offer'),working:T(cecShown()?'在职·计工时':'在职',cecShown()?'Working (CEC hours)':'Working'),closed:T('已结束','Closed')})[state] || state;
}
function kitHref(kit, step) {
  return `#apply/${encodeURIComponent(kit.id)}${step == null ? '' : `?step=${encodeURIComponent(step)}`}`;
}
function useApplyDesk(connectionKey) {
  const [kits,setKits]=useState([]),[progress,setProgress]=useState([]),[loading,setLoading]=useState(true),[error,setError]=useState(null);
  const [attempt,setAttempt]=useState(0),[busy,setBusy]=useState(false),[saveError,setSaveError]=useState('');
  const latest=useRef(progress),retrySave=useRef(null);latest.current=progress;
  useEffect(()=>holdFile('applyProgress',()=>latest.current,setProgress),[]);
  useEffect(()=>{
    let cancelled=false;setLoading(true);setError(null);
    if(DEMO){const sample=sampleApplyDesk();setKits(sample.kits);setProgress(sample.progress);setLoading(false);return;}
    if(!ghConfigured()){setKits([]);setProgress([]);setLoading(false);return;}
    Promise.all([ghRead(ApplyKits.path),loadJsonStrict('applyProgress')]).then(([text,records])=>{
      const rows=ApplyKits.validate(text?JSON.parse(text):[]);ApplyKits.validateProgress(records);
      if(!cancelled){setKits(ApplyKits.sort(rows));setProgress(records);setLoading(false);}
    }).catch(e=>{if(!cancelled){setError(e);setLoading(false);}});
    return()=>{cancelled=true;};
  },[connectionKey,attempt]);
  const update=async(id,transform,options={})=>HubSettingsRuntime.track(async()=>{
    if(busy||error||loading||!DEMO&&!ghConfigured())return false;
    setBusy(true);setSaveError('');retrySave.current=()=>update(id,transform,options);
    const rows=latest.current,previous=rows.find(r=>r.id===id)||{id},record=transform(previous);
    const next=rows.some(r=>r.id===id)?rows.map(r=>r.id===id?record:r):[...rows,record];
    const kit=kits.find(k=>k.id===id),status=options.jobStatus||Ledger.linkedStatus(record,previous);
    const datePatch=record.appliedAt!==previous.appliedAt||status==='interested'?{appliedAt:record.appliedAt||null}:{};
    const sync=kit?.jobRef&&status&&(options.jobStatus||record.appliedAt!==previous.appliedAt||record.outcome!==previous.outcome);
    let attemptedWrite=false;
    try {
      if(DEMO){
        setProgress(ApplyKits.validateProgress(next));
        if(sync){const holder=fileHolders[keyToPath(`${kit.jobRef.region}:jobs`)];if(holder)holder.set(holder.get().map(j=>String(j.id)===String(kit.jobRef.id)?{...j,...options.jobPatch,...Ledger.jobStatusPatch(j,status),...datePatch}:j));}
      } else if(sync) {
        if(!REGION_BY[kit.jobRef.region])throw Object.assign(new Error('Unknown linked region'),{deskCode:'linked-region'});
        const jobPath=keyToPath(`${kit.jobRef.region}:jobs`);
        if(!(jobPath in baseCache))await ghRead(jobPath);
        const current=fileHolders[jobPath]?.get()||baseCache[jobPath];
        if(!Array.isArray(current)||!current.some(j=>String(j.id)===String(kit.jobRef.id)))throw Object.assign(new Error('Linked job missing'),{deskCode:'linked-job'});
        const jobs=current.map(j=>String(j.id)===String(kit.jobRef.id)?{...j,...options.jobPatch,...Ledger.jobStatusPatch(j,status),...datePatch}:j);
        const files=[{path:ApplyKits.progressPath,value:next},{path:jobPath,value:jobs}];
        attemptedWrite=true;
        const saved=await ghWriteLinked(files);
        ApplyKits.validateProgress(saved[0]);
      } else {
        attemptedWrite=true;const saved=await ghWrite(ApplyKits.progressPath,next);setProgress(ApplyKits.validateProgress(saved.data));
      }
      return true;
    } catch(e){if(!DEMO&&!attemptedWrite){const rev=jobSaveStatus.pending(ApplyKits.progressPath,()=>update(id,transform,options)),token=jobSaveStatus.start(ApplyKits.progressPath,rev);jobSaveStatus.fail(token,e);}console.warn('Application save failed',e);setSaveError(e.deskCode||'failed');return false;}
    finally{setBusy(false);}
  });
  return {kits,progress,loading,error,busy,saveError,update,retry:()=>setAttempt(n=>n+1),retrySave:()=>retrySave.current?.()};
}

function ghWriteLinked(changes,retryFiles=null) {
  const files=changes.map((f,i)=>({...f,base:SafeMerge.snapshot(retryFiles?.[i].base??baseCache[f.path]??[]),before:SafeMerge.snapshot(fileHolders[f.path]?.get()??baseCache[f.path]??[])}));
  const queues=files.map(f=>saveQueues[f.path]||(saveQueues[f.path]={chain:Promise.resolve(),waiting:null}));
  const blockers=queues.map(q=>q.chain);
  queues.forEach(q=>{q.waiting=null;});
  files.forEach(f=>UnsavedCopy.keep(unsavedKey(f.path),f.base,f.value,SafeMerge.sent(shaCache[f.path])));
  const revisions=files.map(f=>jobSaveStatus.pending(f.path,()=>ghWriteLinked(changes,files)));
  const task=Promise.all(blockers).then(async()=>{
    const tokens=files.map((f,i)=>jobSaveStatus.start(f.path,revisions[i]));
    const {repo,token}=ghCfg();
    const request=async(suffix,method='GET',body)=>{
      const r=await fetch(`https://api.github.com/repos/${repo}${suffix}`,{method,headers:ghHdrs(token),cache:'no-store',signal:AbortSignal.timeout(120000),...(body?{body:JSON.stringify(body)}:{})});
      if(!r.ok){const e=new Error(`GitHub ${r.status}`);e.status=r.status;throw e;}return r.json();
    };
    try {
      const values=await saveLinkedFiles({files,request,read:async(path,head)=>{
        try {const f=await request(`/contents/${path}?ref=${head}&t=${Date.now()}`);let content=f.content;if(!content&&f.sha&&f.size>0)content=(await request(`/git/blobs/${f.sha}`)).content;if(!content&&f.size>0)throw new Error('File content missing');return parseFile(path,frB64(content||''));}
        catch(e){if(e.status===404)return [];throw e;}
      },merge:SafeMerge.merge3,ask:conflicts=>SafeMerge.ask(conflicts,T)});
      files.forEach((f,i)=>{
        baseCache[f.path]=SafeMerge.snapshot(values[i]);delete shaCache[f.path];
        const holder=fileHolders[f.path],q=queues[i];
        if(q.waiting){q.waiting.value=SafeMerge.rebase(f.before,values[i],q.waiting.value);jobLatestWrites.set(f.path,{value:SafeMerge.snapshot(q.waiting.value),opts:q.waiting.opts});}
        if(holder)holder.set(SafeMerge.rebase(f.before,values[i],holder.get()));
        if(q.waiting)UnsavedCopy.keep(unsavedKey(f.path),baseCache[f.path],q.waiting.value);else UnsavedCopy.drop(unsavedKey(f.path));
        jobFailedPaths.delete(f.path);jobSaveStatus.succeed(tokens[i],new Date());
      });
      return values;
    }catch(e){files.forEach((f,i)=>{jobFailedPaths.add(f.path);jobSaveStatus.fail(tokens[i],e);});throw e;}
  });
  queues.forEach(q=>{q.chain=task.catch(()=>{});});
  return task;
}

function DeskError({desk,openSettings}) {
  return <>{desk.error&&<ErrorCard title={T('没能读取申请材料，未保存任何更改','Couldn’t read application kits; no changes saved')} error={desk.error} onRetry={desk.retry} openSettings={openSettings}/>}{desk.saveError&&<p className="field-err kit-save-error" role="alert">{T('未保存，刚才的更改没有记录。','Not saved. The last change was not recorded.')} {desk.saveError==='linked-job'?T('找不到关联职位，请核对材料包。','The linked job is missing. Check the kit’s job reference.'):desk.saveError==='linked-region'?T('材料包关联的地区不受支持。','The kit links to an unsupported region.'):''} <button className="btn" onClick={desk.retrySave}>{T('重试','Retry')}</button></p>}</>;
}
function DeskSkeleton() {
  return <div className="desk-skeleton" aria-busy="true"><span className="sr-only">{T('正在读取申请材料…','Loading application kits…')}</span>{[1,2,3].map(n=><span className="skel" key={n}/>)}</div>;
}
function useListMovement(selector,signature) {
  const before=useRef(new Map());
  React.useLayoutEffect(()=>{
    const next=new Map();
    document.querySelectorAll(selector).forEach(node=>{
      const key=node.dataset.handoff||node.dataset.job,rect=node.getBoundingClientRect(),previous=before.current.get(key);
      next.set(key,rect);
      if(previous&&!matchMedia('(prefers-reduced-motion:reduce)').matches){
        const distance=previous.top-rect.top;
        if(Math.abs(distance)>1)node.animate([{transform:`translateY(${distance}px)`},{transform:'translateY(0)'}],{duration:200,easing:'cubic-bezier(.23,1,.32,1)'});
      }
    });
    before.current=next;
  },[signature]);
}
function ShortcutsHelp({kind}) {
  return <details className="keyboard-help"><summary>{T('快捷键','Keyboard shortcuts')} <kbd>?</kbd></summary><p>{kind==='kit'?T('J / K 切换答案，C 复制，空格勾选步骤，G 然后 N 返回今天。','J / K move between answers, C copies, Space checks a step, G then N opens Today.'):T('J / K 切换申请，Enter 打开，D 完成，H 明天再办。','J / K move between applications, Enter opens, D finishes, H hides until tomorrow.')}</p></details>;
}
let ghostAddedDates=false,ghostMissingLinks=0;
function prefillGhost(jobs) {
  ghostAddedDates=true;
  ghostMissingLinks=0;
  ghostDraft=jobs.map(j=>{
    const link=j.postingUrl||j.url||(ApplyKits.url(j.applyMethod)?j.applyMethod:'')||String(j.jdText||'').match(/https:\/\/[^\s<>]+/)?.[0];
    if(!ApplyKits.url(link)){ghostMissingLinks++;return '';}
    return `${link} | company: ${j.company||''} | title: ${j.role||''} | posted: ${String(j.dateAdded||'').slice(0,10)} | date-source: added`;
  }).filter(Boolean).join('\n');
}

function HeaderMenu({label,children,className='',onOpen}) {
  const ref=useRef(null),search=useRef(''),lastKey=useRef(0);
  useEffect(()=>{const close=e=>{if(ref.current?.open&&!ref.current.contains(e.target))ref.current.open=false;};document.addEventListener('pointerdown',close);return()=>document.removeEventListener('pointerdown',close);},[]);
  return <details ref={ref} className={`header-menu ${className}`} onToggle={e=>{if(e.currentTarget.open)onOpen?.();}} onKeyDown={e=>{
    const d=e.currentTarget,items=[...d.querySelectorAll('[role="menuitem"]')],index=items.indexOf(document.activeElement);
    if(e.key==='Escape'){e.preventDefault();d.open=false;d.querySelector('summary').focus();return;}
    if(['ArrowDown','ArrowUp','Home','End'].includes(e.key)){e.preventDefault();d.open=true;items[e.key==='Home'?0:e.key==='End'?items.length-1:(index+(e.key==='ArrowDown'?1:-1)+items.length)%items.length]?.focus();}
    if(e.key.length===1&&!e.ctrlKey&&!e.metaKey){search.current=Date.now()-lastKey.current<700?search.current+e.key:e.key;lastKey.current=Date.now();items.find(n=>n.textContent.trim().toLowerCase().startsWith(search.current.toLowerCase()))?.focus();}
  }}><summary>{label}<Icon name="down" size={14}/></summary><div className="header-menu-items" role="menu" onClick={e=>{if(e.target.closest('[role="menuitem"]')){ref.current.open=false;ref.current.querySelector('summary').focus();}}}>{children}</div></details>;
}
function AboutTab({go,openSettings}) {
  const code=path=>`https://github.com/NickkkLian/Job-Tracker/blob/main/${path}`;
  const labels=[T('职位提醒','Job alert'),T('筛选','Triage'),T('投递材料包','Apply kit'),T('轮到你','Your turn'),T('已投递','Sent'),T('回复或未回复','Reply or no reply')];
  return <div className="about-view"><PageHead title={T('了解原理','How it works')} sub={T('从一条职位提醒，到一份有记录的申请。','From a job alert to a recorded application.')}/><ol className="system-diagram" aria-label={labels.join(' → ')}>{labels.map((label,i)=><li key={label} className={i===3?'is-yours':''}><GroupStamp group={['want','quiet','ready','yours','sent','talk'][i]} size={36}/><span className={i===3?'your-mark':''}>{label}</span></li>)}</ol>
    <section><h2>{T('数据存在你自己的 GitHub 私有仓库','Your data stays in your own private GitHub repository')}</h2><p>{T('页首会显示正在保存、保存时间，或者未保存的原因和重试按钮。每份文件都有独立的保存队列。','The header shows saving, the saved time, or a plain reason and Retry. Each file has its own save queue.')} <a href={code('test/save-status.test.mjs')}>{T('查看保存测试','Read the save tests')}</a></p></section>
    <section><h2>{T('两处编辑，也能合并','Edits from two places can merge')}</h2><p>{T('保存会比较本页打开时、仓库里现在、本页修改后的三个版本。不同字段的更改都会保留。同一字段改成不同内容时，由你选择。','Saving compares the version you opened, the current repository version, and your edit. Changes to different fields are kept. Different edits to the same field ask you to choose.')} <a href={code('src/index.template.html')}>{T('查看合并代码','Read the merge code')}</a></p>{DEMO&&<button className="btn" onClick={()=>SafeMerge.ask([{path:['Sample application','notes'],ours:T('周四下午面试','Interview Thursday afternoon'),theirs:T('周五上午面试','Interview Friday morning')}],T)}>{T('试试冲突处理','Try it')}</button>}</section>
    <section><h2>{T('把时间留给还在招聘的职位','Check whether a posting is still hiring')}</h2><p>{T('幽灵岗检查使用四条规则，查看页面是否关闭、职位是否过旧、是否重复发布，以及是否是长期人才库。每条结论都附上原因。','Ghost check uses four rules for closed pages, old postings, repeated listings, and evergreen talent pools. Every result includes reasons.')} <a href={code('test/ghost-flags.test.mjs')}>{T('查看规则测试','Read the rule tests')}</a></p><button className="btn" onClick={()=>{ghostDraft=GhostFlags.SAMPLE;ghostAddedDates=false;go('ghost');}}>{T('检查 20 条示例','Check 20 samples')}</button></section>
    {!DEMO&&<section><h2>{T('CEC 工时按每周合计计算','CEC hours use a combined weekly cap')}</h2><p>{T('两份每周各 25 小时的工作，合计每周计入 30 小时。加拿大的数字页保留每份工作的贡献和未计入的工时。','Two jobs of 25 hours each count as 30 hours a week combined. Canada’s Numbers page keeps each job’s contribution and the hours above the cap.')} <a href={code('src/app.jsx')}>{T('查看 cecHours','Read cecHours')}</a></p></section>}
    {DEMO&&<a className="btn btn-primary" href="?tab=now&connect=1">{T('连接自己的数据','Try with your own data')}</a>}
  </div>;
}
