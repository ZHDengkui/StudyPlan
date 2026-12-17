'use strict';
const levels = ['基础','应用','挑战'];
const examItems = questions.flat();
const bank = examItems.concat(lessons.flatMap(l=>l.steps.flatMap(t=>t.slice(1))));
const skillOf = id=>Math.floor((id-examItems.length)/6);
const levelOf = id=>Math.floor((id-examItems.length)%6/2);
const qsubject = id=>id<examItems.length ? Math.floor(id/30) : Math.floor(skillOf(id)/5);
const pair = (topic,lv)=>[0,1].map(n=>examItems.length+topic*6+lv*2+n);
const isFill = id=>Array.isArray(bank[id][2]);
const level = subject=>state.levels?.[subject]??0;
const strand = subject=>Array.from({length:5},(_,i)=>subject*5+i);
let learnerSubject=0, libraryLevel=-1;
const easyBooks='j0 j1 js jex jscore jtime jad jtd c1 c9 c10 e1 e2 e3 e5 a1 a2 p1 p2 p3 p4 s1 s2 s3'.split(' ');
const hardBooks='jk jr c5 c8 c11 e7 e8 e10 e11 e14 r1 s8 s9 s11 s12'.split(' ');
const bookLevel=id=>easyBooks.includes(id)?0:hardBooks.includes(id)?2:1;
// Topic within each subject, by study week, including the three starter weeks.
const focusTopics=[
  '001','230','300',
  '000','311','102','013', // W01–04
  '211','400','211','000',
  '430','330','332','202',
  '204','420','314','314',
  '303','014','314','343',
  '300','211','300','400',
  '220','302','224','303',
  '344','400','430','330',
  '230','432','330','432',
  '401','312','404','002',
  '400','314','343','400',
  '303','214','432','430',
  '000','432','014','000'
];
function focusTopic(w,s){
  return 5*s+Number(focusTopics[w][s]);
}
function setLevel(s,lv){
  state.levels??=[0,0,0];
  state.levels[s]=lv;
  learnerSubject=s;
  storeData();
}
const labels=(s,scope)=>`<div class="switch difficulty" role="group" aria-label="${subjects[s]}练习难度">${levels.map((v,j)=>`<button ${act('level',`${s}-${j}-${scope}`)} aria-pressed="${level(s)===j}">${v}</button>`).join('')}</div>`;
function taskPractice(k){
  const [w,s]=k.split('-').map(Number);
  if(s===3)return '';
  const topic=focusTopic(w,s), item=lessons[topic];
  return `<div class="linked"><div class="between"><b>配套练习</b>${labels(s,'task')}</div>
    <button class="between lesson-link" ${act('lesson',topic)}><span>${item.title}<small>${item.steps[level(s)][0]}</small></span>${icon('ArrowRight',17)}</button></div>`;
}
function lessonButton(w,s){
  if(s===3)return '';
  const k=focusTopic(w,s);
  return `<button class="practice-link" ${act('lesson',k)} title="${lessons[k].title}" aria-label="${subjects[s]}：${lessons[k].title}">${icon('Layers',15)}${levels[level(s)]}练习</button>`;
}

// Keep the original 90 question IDs unchanged so v1 attempts can still be replayed.
function latestResults(){
  const results=new Map();
  for(const h of state.history){
    h.ids.forEach((id,i)=>{
      if(!results.has(id))results.set(id,h.answers[i]===0&&!h.hints?.[i]);
    });
  }
  return results;
}
// A missed item is due immediately. A subsequent success starts the delayed checks.
// Replaying the history also reconstructs the review dates for older backups.
function reviewPlan(){
  const schedule=new Map();
  const gaps=[1,3,7];
  for(const h of [...state.history].reverse()){
    h.ids.forEach((id,i)=>{
      const last=schedule.get(id);
      if(h.answers[i]!==0||h.hints?.[i]){
        schedule.set(id,{due:h.date,stage:-1});
      }else if(last && last.due<=h.date){
        const stage=last.stage+1;
        if(stage===gaps.length)schedule.delete(id);
        else schedule.set(id,{due:dayPlus(h.date,gaps[stage]),stage});
      }
    });
  }
  return [...schedule].map(([id,info])=>({id,...info})).sort((a,b)=>a.due.localeCompare(b.due));
}
function dueIds(s=-1){
  return reviewPlan().filter(x=>x.due<=today()&&(s<0||qsubject(x.id)===s)).map(x=>x.id);
}
function drawQuestions(subject=-1){
  const hits=latestResults();
  const pool=s=>strand(s).flatMap(topic=>pair(topic,level(s)));
  const rank=id=>!hits.has(id)?0:hits.get(id)?2:1;
  const pick=arr=>shuffle(arr).sort((a,b)=>rank(a)-rank(b));
  if(subject>=0)return pick(pool(subject)).slice(0,5);
  const groups=[0,1,2].map(pool);
  const seed=groups.map(g=>pick(g)[0]);
  return shuffle([...seed,...pick(groups.flat().filter(id=>!seed.includes(id))).slice(0,2)]);
}
function drillQuestions(type){
  if(type==='daily')return [drawQuestions(),'每日小测'];
  if(type==='mistakes')return [shuffle(wrongIds()),'错题重练'];
  if(type==='due')return [dueIds(wrongSubject).slice(0,10),'到期复习'];
  if(type.startsWith('lesson')){
    const topic=Number(type.slice(6)),lv=level(Math.floor(topic/5));
    return [pair(topic,lv),`${lessons[topic].title} · ${levels[lv]}`];
  }
  const s=Number(type.slice(-1));
  if(type.startsWith('baseline')){
    const ids=strand(s).map((k,i)=>pair(k,1)[i%2]);
    return [ids,`${subjects[s]} · 起点测评`];
  }
  return [drawQuestions(s),`${subjects[s]} · ${levels[level(s)]}混合练习`];
}
function validateExtra(s){
  return (s.levels===undefined || (Array.isArray(s.levels)&&s.levels.length===3&&s.levels.every(n=>[0,1,2].includes(n)))) &&
    (s.drafts===undefined || (s.drafts&&typeof s.drafts==='object'&&Object.entries(s.drafts).every(([k,v])=>/^\d+$/.test(k)&&lessons[k]&&typeof v==='string'&&v.length<=10000)));
}
function validPractice(h){
  return Array.isArray(h.ids)&&Array.isArray(h.answers)&&
    (!h.type.startsWith('baseline')||h.ids.every(id=>id>=examItems.length))&&
    (h.entries===undefined || (Array.isArray(h.entries)&&h.entries.length===h.ids.length&&h.entries.every(v=>typeof v==='string'&&v.length<=150)))&&
    (h.hints===undefined || (Array.isArray(h.hints)&&h.hints.length===h.ids.length&&h.hints.every(v=>typeof v==='boolean')));
}

function lessonSheet(k){
  const s=Math.floor(k/5), item=lessons[k], lv=level(s);
  const [goal]=item.steps[lv];
  const preview=backTask?`<button class="plain" ${act('task',backTask)}>${icon('ArrowLeft',16)}返回任务</button>`:chip(s);
  show(item.title,`<div class="between">${preview}${labels(s,'lesson'+k)}</div>
    <p class="lead"><b>${goal}</b></p>
    <details class="tip worked" ${lv===0?'open':''}><summary>思路与例子</summary><p>${item.tip}</p>
      <div class="callout"><div class="between"><b ${s===0?'lang="ja"':''}>${item.example}</b>${s===0?tool('read','example'+k,'听日语例句','Volume2'):''}</div>
        <div>${item.explain}</div></div>
    </details>
    <div class="actions lesson-start"><button class="plain" ${act('lessonRes',k)}>${icon('BookOpen',17)}${resources[item.res][0]}</button>
      <button class="primary" ${act('begin','lesson'+k)}>练 2 题 ${icon('ArrowRight',16)}</button></div>
    <h4><label for="draft">换个情境试一试</label><small>草稿自动保存</small></h4>
    <p>${item.work}</p>
    ${lv===1?'':`<div class="scaffold"><b>${lv===0?'从这里开始':'附加条件'}</b>　${assignmentVariants[k][lv===0?0:1]}</div>`}
    <textarea id="draft" maxlength="10000" rows="3" placeholder="写下你的答案…">${esc(state.drafts?.[k]||'')}</textarea>
    <details class="tip"><summary>对照示例</summary><p>${item.model}</p></details>`);
  $('#draft').oninput=e=>{state.drafts??={};state.drafts[k]=e.target.value;storeData();};
}

function studyRoom(){
  const s=learnerSubject,lv=level(s);
  const results=latestResults();
  const topics=strand(s);
  const stats=(k,l)=>pair(k,l).filter(id=>results.get(id)).length;
  const review=dueIds().length;
  return `<div class="learning">
    <section class="course-list">${subjects.slice(0,3).map((name,i)=>{
      const n=strand(i).reduce((total,k)=>total+stats(k,level(i)),0);
      return `<button class="course-select" ${act('course',i)} aria-pressed="${i===s}">${art(i)}<span><b>${name}</b><small>${levels[level(i)]} · 独立答对 ${n}/10</small></span>${icon('ChevronRight',17)}</button>`;
    }).join('')}
      <a class="review-entry" href="#wrong">${icon('History')}今日待复习 <b>${review}</b>${icon('ChevronRight',16)}</a>
    </section>
    <section class="panel path">
      <div class="between path-head"><h2>${subjects[s]} · 专题训练</h2>${labels(s,'hub')}</div>
      <div class="between path-desc"><p>${['从例子里认出规则，补一个关键词或数字。','换一份材料，独立用一次规则。','处理例外、多个条件或看似矛盾的数据。'][lv]}</p>
      <button class="plain" ${act('begin','baseline'+s)}>${icon('Focus',17)}起点测评 · 5 题</button></div>
      ${topics.map((k,i)=>{
        const item=lessons[k], hits=stats(k,lv);
        const status=pair(k,lv).some(id=>results.has(id))?`${hits}/2 独立答对`:'未练习';
        return `<button class="topic" ${act('lesson',k)}><span class="topic-n">${pad(i+1)}</span>
          <span class="topic-name"><b>${item.title}</b><small>${item.steps[lv][0]}</small></span>
          <span class="topic-mark ${hits===2?'good':''}">${hits===2?icon('CircleCheckBig',16):''}${status}</span>${icon('ChevronRight',17)}</button>`;
      }).join('')}
      <div class="between path-foot"><span>${levels.map((t,i)=>`<span>${t} <b>${topics.filter(k=>stats(k,i)===2).length}/5</b></span>`).join('')}</span><button class="primary" ${act('begin','practice'+s)}>混合练习 · 5 题 ${icon('ArrowRight',16)}</button></div>
    </section>
  </div>`;
}
function quizTop(){
  const h=state.active;
  const route=location.hash.slice(1);
  return pageTitle('测验与考试','15 个专题 · 90 道分级练习 · 90 道计时题',h?'':`<button class="outline" ${act('begin','daily')}>${icon('Zap',18)}每日小测 · 5 题</button>`)+
    (h?`<div class="panel between block resume"><b>${esc(h.title)} · 已答 ${h.answers.filter(a=>a!==null).length}/${h.ids.length}</b><button class="primary" ${act('resume')}>继续答题 ${icon('ArrowRight')}</button></div>`:'')+
    `<div class="study-tabs">${[['quiz','分级训练','Layers'],['quiz/exams','计时考试','Timer'],['quiz/history','答题记录','History']].map(([r,title,ic])=>`<a href="#${r}" ${route===r||r==='quiz'&&route==='quiz/run'?'aria-current="page"':''}>${icon(ic,18)}${title}</a>`).join('')}</div>`;
}

function practiceHint(h,i){
  const id=h.ids[i];
  if(h.deadline||id<examItems.length||h.answers[i]!==null||h.type.startsWith('baseline'))return '';
  const text=isFill(id)?bank[id][3]:lessons[skillOf(id)].tip;
  return h.hints?.[i]?`<p class="hint-line">${icon('Lightbulb',17)}${text}</p>`:
    `<button class="plain hint-btn" ${act('hint')}>${icon('Lightbulb',16)}给我一点提示</button>`;
}
function recall(h,i){
  const id=h.ids[i],answered=h.answers[i]!==null;
  if(answered)return `<p class="entry-result">你的答案：${esc(h.entries?.[i]||'未作答')}</p><p class="good">参考答案：${bank[id][1]}</p>`;
  return `<form class="recall"><input maxlength="150" aria-label="填写答案" autocomplete="off" value="${esc(h.entries?.[i]||'')}" required placeholder="输入你的答案"><button class="primary" type="submit">确认答案</button></form>`;
}
function recallAnswer(id,value){
  const q=bank[id];
  const clean=s=>s.normalize('NFKC').trim().toLowerCase().replace(/\s+/g,'').replace(/[。.!！]$/,'')
    .replace(/^(\d+)\.0+$/,'$1').replace(/^([abc])[,、→和+](?=[abc])/, '$1').replace(/^([abc]{2})[,、→和+](?=[abc]$)/, '$1');
  return [q[1],...q[2]].some(s=>clean(s)===clean(value))?0:1;
}
function bindRecall(h,i){
  const form=$('.recall');
  if(!form)return;
  const field=form.querySelector('input');
  field.oninput=()=>{
    h.entries??=h.ids.map(()=>'');
    h.entries[i]=field.value;
    storeData();
  };
  form.onsubmit=e=>{
    e.preventDefault();
    if(!field.value.trim()||state.active!==h||h.at!==i)return;
    field.oninput();
    actions.answer(recallAnswer(h.ids[i],field.value));
  };
}
function feedbackNext(h){
  const first=h.ids[0], s=qsubject(first);
  const correct=h.ids.filter((_,i)=>h.answers[i]===0&&!h.hints?.[i]).length;
  if(h.type.startsWith('baseline')){
    const target=correct<=2?0:correct===5?2:1;
    const weak=h.ids.filter((id,i)=>h.answers[i]!==0);
    return `<section class="callout next-step"><b>建议从${levels[target]}档开始</b><p>本次抽取 5 个应用档知识点。${weak.length?'优先练习：'+weak.map(id=>lessons[skillOf(id)].title).join('、')+'。':'这组已全部答对，可以试试额外的限制条件。'}这是选题建议，不是能力定级。</p><button class="outline" ${act('applyLevel',`${s}-${target}`)}>用${levels[target]}档练习 ${icon('ArrowRight',16)}</button></section>`;
  }
  if(h.type.startsWith('lesson') && first>=examItems.length){
    const k=skillOf(first),l=levelOf(first);
    const to=correct===2?Math.min(2,l+1):correct===0?Math.max(0,l-1):l;
    const message=correct===2?(l===2?'换个情境独立写一版':'可以试试下一档'):correct===0&&l>0?'先退一档，把关键步骤拆开':'对照例子再练一次';
    return `<section class="callout next-step"><b>独立答对 ${correct}/2 · ${message}</b>
      <p>${correct===2&&l===2?lessons[k].work:lessons[k].steps[to][0]}</p>
      <button class="outline" ${act('retryStep',`${k}-${to}`)}>${correct===2&&l===2?'写下我的答案':levels[to]+'练习'} ${icon('ArrowRight',16)}</button></section>`;
  }
  if(h.type==='due'||h.type==='mistakes'){
    const next=reviewPlan().filter(x=>h.ids.includes(x.id)&&x.due>today());
    if(next.length)return `<div class="callout">这组题中有 ${next.length} 道已安排复习，下一次在 ${next[0].due}。</div>`;
  }
  return '';
}
function wrongPage(){
  const pending=wrongIds();
  const schedule=reviewPlan().filter(x=>x.stage>=0&&(wrongSubject<0||qsubject(x.id)===wrongSubject));
  const due=dueIds(wrongSubject).length;
  const future=schedule.filter(x=>x.due>today());
  const dueNow=schedule.filter(x=>x.due<=today()).map(x=>x.id);
  const answerDetails=id=>`<details class="answer-detail"><summary>查看答案与解析</summary><p class="good">${bank[id][1]}</p><p>${bank[id][4]}</p></details>`;
  app.innerHTML=pageTitle('错题本',`待订正 ${pending.length} 题 · 到期抽查 ${dueNow.length} 题 · 后续复习 ${future.length} 题`,due?`<button class="primary" ${act('begin','due')}>${icon('RotateCcw',17)}今日复习 · ${Math.min(due,10)} 题</button>`:'')+
    `<div class="filters">${['全部',...subjects.slice(0,3)].map((s,i)=>`<button ${act('subject',i-1)} aria-pressed="${wrongSubject===i-1}">${s}</button>`).join('')}</div>
    <div class="between below"><p>错题与用过提示的题独立答对后，依次间隔 1、3、7 天复习。</p>${pending.length?`<button class="plain" ${act('begin','mistakes')}>重练全部错题 ${icon('ArrowRight',17)}</button>`:''}</div>`+
    (due?[...pending,...dueNow].map(id=>`<article class="panel solution"><div class="between">${chip(qsubject(id))}<span class="time">${pending.includes(id)?'待订正':'到期抽查'}</span></div>
      <h3>${bank[id][0]}</h3>${answerDetails(id)}</article>`).join(''):blank('今天没有到期的题目。'))+
    (future.length?`<h2 class="below">接下来的复习</h2><div class="panel upcoming">${future.map(x=>`<div><time>${x.due}</time>${chip(qsubject(x.id))}<span>${bank[x.id][0]}</span></div>`).join('')}</div>`:'')+
    `<div class="actions">${jumper('quiz','回到分级训练')}</div>`;
}
const trainingActions={
  course:id=>{learnerSubject=Number(id);quizMenu();},
  lesson:id=>{learnerSubject=Math.floor(Number(id)/5);lessonSheet(Number(id));},
  lessonRes:id=>{
    openResource(lessons[id].res);
    modal.querySelector('.actions').insertAdjacentHTML('afterbegin',`<button class="plain" ${act('lesson',id)}>返回专题</button>`);
  },
  level:value=>{
    const [s,l,scope]=value.split('-');
    setLevel(Number(s),Number(l));
    if(scope==='task')openTask(backTask);
    else if(scope.startsWith('lesson'))lessonSheet(Number(scope.slice(6)));
    if(view==='home')home();
    if(view==='quiz'&&location.hash==='#quiz'&&reviewIndex===null)quizMenu();
  },
  applyLevel:value=>{
    const [s,l]=value.split('-').map(Number);
    setLevel(s,l);reviewIndex=null;location.hash='quiz';quizMenu();window.scrollTo(0,0);
  },
  retryStep:value=>{
    const [k,l]=value.split('-').map(Number);
    setLevel(Math.floor(k/5),l);lessonSheet(k);
  },
  hint:()=>{
    const h=state.active;
    if(!h||h.deadline||h.answers[h.at]!==null)return;
    h.hints??=h.ids.map(()=>false);
    h.hints[h.at]=true;
    storeData();question();
  }
};
