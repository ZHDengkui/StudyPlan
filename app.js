'use strict';
const $ = selector => document.querySelector(selector);
const {weeks, tracks, songs, links} = syllabus;
const subjects = ['日语 N3','传播学','教育学','综合实践'];
const tabs = [
  ['home','学习首页','House'],['plan','全年计划','CalendarDays'],
  ['library','资料库','LibraryBig'],['quiz','测验与考试','ClipboardCheck'],['wrong','错题本','BookMarked']
];
const esc = value => String(value).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const icon = (name,size=19) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;
const pad = i => String(i).padStart(2,'0');
const today = () => new Date(Date.now()+8*3600000).toISOString().slice(0,10);
const dayPlus = (d,n) => new Date(Date.parse(d)+n*86400000).toISOString().slice(0,10);
const weekNow = () => {
  const i = weeks.findIndex(w=>w.end>=today());
  return i<0 ? weeks.length-1 : i;
};
const label = w => w<3 ? `起步 ${pad(w+1)}` : `W${pad(w-2)}`;
const period = w => [weeks[w].start,weeks[w].end].map(d=>d.slice(5).replace('-','.')).join(' – ');
const dateCN = d => `${Number(d.slice(0,4))}年${Number(d.slice(5,7))}月${Number(d.slice(-2))}日　星期${'日一二三四五六'[new Date(d).getUTCDay()]}`;
const act = (action,arg='') => `data-act="${action}" data-id="${arg}"`;
const tool = (a,id,title,ic,size=19) => `<button class="icon" ${act(a,id)} title="${title}" aria-label="${title}">${icon(ic,size)}</button>`;
const chip = i => `<span class="chip c${i}">${subjects[i]}</span>`;
const art = i => `<span class="art img${i}"></span>`;
const pageTitle = (title,summary,end='') => `<div class="between titlebar"><div><h1>${title}</h1><p>${summary}</p></div>${end}</div>`;
const jumper = (href,text) => `<a class="more" href="#${href}">${text}${icon('ChevronRight',16)}</a>`;
const dbKey = 'qinglan.v1';
const empty = () => ({done:{},notes:{},stars:[],history:[],wrong:[],active:null});
let state = empty(), week = weekNow(), yearView = false, view, part = -1, kind = 'all', query = '', toastId;
const app = $('#app'), modal = $('#modal');
function toast(text){
  clearTimeout(toastId);
  $('#notice').textContent = text;
  $('#notice').classList.add('show');
  toastId = setTimeout(()=>$('#notice').classList.remove('show'),3000);
}
function storeData(){
  try{ localStorage.setItem(dbKey,JSON.stringify(state)); }
  catch{ toast('无法写入浏览器，请导出备份后再离开。'); }
}
const nDone = w => weeks[w].tasks.filter((_,i)=>state.done[`${w}-${i}`]).length;
// W05、W17、W40、W52 把作品整理计入专业课时间。
const flexible = w => [5,17,40,52].includes(w-2);
const minutes = w => w===0 ? [30,15,10,5] : flexible(w) ? [240,60,45,15] : [480,180,180,60];
const duration = m => m<60 ? `${m} 分钟` : `${m/60} 小时`;
function nav(){
  $('#top').innerHTML = `<div class="wrap bar">
    <a href="#home" class="brand"><img alt="" width="43" src="assets/mark.svg">青岚自习室</a>
    <nav>${tabs.map(([id,title,ic])=>`<a href="#${id}" ${id===view?'aria-current="page"':''}>${icon(ic)}${title}</a>`).join('')}</nav>
    <div class="row utilities">${tool('search','','搜索学习资料','Search',21)}${tool('data','','学习数据与备份','Settings',21)}<span class="sep"></span><button class="avatar" ${act('profile')} aria-label="学习档案" title="学习档案"></button></div>
  </div>`;
}
function getMaterials(w,i){
  const ids = [...weeks[w].materials];
  const season = Math.floor((w-3)/4);
  const song = w<3 ? 1 : season<11 ? season+1 : season===12 ? 12 : 0;
  if(song && !ids.includes('s'+song)) ids.push('s'+song);
  if(i===undefined || i===3) return ids;
  const result = ids.filter(k=>['js','carp','e'][i].includes(k[0]));
  return result.length ? result : [['j1'],['c1'],['e2']][i];
}
const intro = ['盲听《ありがとう…》','拆解一条汽车广告的传播目标','找出编程题里容易蒙对的一步','录下第一份日语学习样本'];
const taskTitle = (w,i) => w ? weeks[w].tasks[i] : intro[i];
function taskList(){
  return `<section class="panel todo">
    <div class="between sect"><div class="row"><h2>${week===weekNow()?'本周任务':'学习任务'}</h2><span class="tinylabel">${label(week)}${flexible(week)?' · 弹性周':''}</span></div>
      <div class="row datepicker"><button ${act('week',-1)} aria-label="上一周" ${week===0?'disabled':''}>${icon('ChevronLeft',18)}</button>
      <button ${act('select',weekNow())} title="返回本周">${period(week)}</button>
      <button ${act('week',1)} aria-label="下一周" ${week===weeks.length-1?'disabled':''}>${icon('ChevronRight',18)}</button></div>
    </div>
    ${weeks[week].tasks.map((t,i)=>{
      const k = `${week}-${i}`, done = !!state.done[k];
      return `<div class="task ${done?'done':''}">
        <button class="taskmain" ${act('task',k)}>${art(i)}
          <span class="tasktext"><span class="row">${chip(i)}<span class="time">${icon('Clock3',14)}${duration(minutes(week)[i])}</span>${state.notes[k]?icon('NotebookPen',16):''}</span>
          <b>${taskTitle(week,i)}</b></span></button>
        <button class="check" ${act('check',k)} aria-label="${subjects[i]}${done?'取消完成':'标记完成'}" aria-pressed="${done}" title="${done?'取消完成':'标记完成'}"><span>${icon('Check',17)}</span></button>
      </div>`;
    }).join('')}
  </section>`;
}
function progress(){
  const dates = new Set(Object.values(state.done));
  const count = yearView ? Object.keys(state.done).length : nDone(week);
  const total = yearView ? weeks.length*4 : 4;
  const percent = Math.round(count*100/total);
  const start = weeks[week].start, mon = dayPlus(start,-((new Date(start).getUTCDay()+6)%7));
  const m = yearView ? weeks.reduce((sum,w,j)=>sum+minutes(j).reduce((a,b)=>a+b,0),0) : minutes(week).reduce((a,b)=>a+b,0);
  return `<section class="panel progress">
    <div class="between"><h2>学习进度</h2><div class="switch">${['本周','全年'].map((s,i)=>`<button ${act('range',i)} aria-pressed="${!!i===yearView}">${s}</button>`).join('')}</div></div>
    <div class="metrics">
      <div class="donut"><svg viewBox="0 0 112 112" aria-hidden="true"><circle cx="56" cy="56" r="49"/><circle cx="56" cy="56" r="49" stroke-dasharray="${percent*3.0788} 308"/></svg>
        <strong>${percent}<small>%</small></strong><span>完成率</span></div>
      <div class="facts"><div>${icon('CircleCheckBig')}已完成<b>${count} / ${total} 项</b></div><div>${icon('Clock3')}计划时长<b>${duration(m)}</b></div></div>
    </div>
    ${yearView?`<div class="between summary">已学习 ${dates.size} 天 · 完成 ${weeks.filter((_,i)=>nDone(i)===4).length} 周 ${jumper('plan','全年计划')}</div>`:
      `<div class="weekdays">${Array.from('一二三四五六日',(s,i)=>{
        const d = dayPlus(mon,i);
        return `<div class="${d===today()?'now':''} ${d<start||d>weeks[week].end?'muted':''}" title="${d}"><span>${s}</span><b>${dates.has(d)?icon('Check',16):Number(d.slice(-2))}</b></div>`;
      }).join('')}</div>`}
  </section>`;
}
function home(){
  const i = weeks[week].tasks.findIndex((_,j)=>!state.done[`${week}-${j}`]);
  const daily = state.history.find(h=>h.type==='daily'&&h.date===today());
  const hasActive = state.active;
  app.innerHTML = `<section class="hero">
    <div class="row date">${icon('CalendarDays',17)}${dateCN(today())}</div>
    <div class="row greeting"><h1 lang="ja">今日も、一歩ずつ。</h1>${tool('read','hello','听日语朗读','Volume2',20)}</div>
    <p>今天也一步一步来。</p>
    <button class="primary" ${i<0?act('profile'):act('task',week+'-'+i)}>${i<0?'查看学习记录':nDone(week)?'继续学习':'开始学习'}${icon('ArrowRight',18)}</button>
  </section>
  <div class="dashboard">${taskList()}<div class="side">${progress()}
    <section class="quick"><h2>${hasActive?'继续答题':'每日小测'}</h2><p>${hasActive?esc(hasActive.title):daily?`今日已完成 · ${score(daily)}/5 题正确`:'5 道题 · 约 5 分钟'}</p>
      <button class="primary" ${hasActive?act('resume'):daily?act('review',state.history.indexOf(daily)):act('begin','daily')}>${hasActive?'回到试卷':daily?'查看解析':'开始小测'}${icon('ArrowRight',17)}</button></section>
  </div></div>
  <div class="between below"><h2>${week===weekNow()?'本周资料':'配套资料'}</h2>${jumper('library','全部资料')}</div>
  <div class="grid">${guideCard(week===0?0:1)}${getMaterials(week).map(resCard).join('')}</div>`;
}
function plan(){
  const sections = ['起步准备',...tracks];
  app.innerHTML = pageTitle('全年计划','2026.12.17 至 2027.12.31 · 3 次起步，52 个学习周',`<a class="outline" href="plan.ics" download>${icon('CalendarCheck')}导出日历</a>`)+
    `<div class="filters"><select aria-label="选择学习阶段" id="phase"><option value="-1">全部阶段</option>${sections.map((t,i)=>`<option value="${i}" ${i===part?'selected':''}>${pad(i)}　${t}</option>`).join('')}</select>
    <button class="plain" ${act('locate')}>${icon('Focus')}定位本周</button></div>`+
    sections.map((t,i)=>{
      if(part!==-1 && i!==part) return '';
      const first = i ? i*4-1 : 0;
      return `<section class="panel block"><h2><span class="index">${pad(i)}</span>${t}</h2>${weeks.slice(first,first+(i?4:3)).map((weekData,j)=>{
        const w=first+j;
        return `<button class="weekrow ${w===weekNow()?'current':''}" id="week${w}" ${act('select',w)}><span>${label(w)}</span><time>${period(w)}</time><b>${flexible(w)?'<span class="chip c2">弹性周 · 6 小时</span>　':''}${weekData.title.replace(/^弹性周：/,'')}</b><span>${nDone(w)}/4</span>${icon('ChevronRight',17)}</button>`;
      }).join('')}</section>`;
    }).join('');
  $('#phase').onchange = e=>{part=Number(e.target.value);plan();};
}
const resources = {...reading};
songs.forEach(([artist,title,id,goal,jp,zh],i)=>resources['s'+(i+1)]=[`《${title}》`,artist,'日语听辨 · '+goal,'盲听 20 秒，再对照日文歌词。关掉音乐，用今天学到的表达说一句自己的话。',jp,zh]);
const cats = {all:'全部',guide:'学习指南',j:'日语 N3',s:'日语歌单',c:'传播学',e:'教育学',work:'行业案例',saved:'已收藏'};
const saved = id => state.stars.includes(id);
const star = id => tool('star',id,saved(id)?'取消收藏':'收藏资料',saved(id)?'BookmarkCheck':'Bookmark');
const category = id => 'arp'.includes(id[0]) ? 'work' : id[0];
function resCard(id){
  const [name,genre,info] = resources[id];
  const cat = category(id);
  return `<article class="panel resource">${star(id)}<button ${act('res',id)}>
    <span class="row eyebrow">${icon(({s:'Music2',j:'Languages',c:'MessageSquare',e:'GraduationCap',work:'Compass'})[cat],18)}${genre}</span>
    <b>${name}</b><span class="descr">${info}</span></button></article>`;
}
function guideCard(i){
  return `<article class="panel resource">${star('g'+i)}<button ${act('guide',i)}><span class="row eyebrow">${icon('BookOpenText',18)}学习指南 ${pad(i+1)}</span><b>${handbook[i].name}</b><span class="descr">${['用一首歌、一条广告和一道编程题做起点测试。','每周日程、忙周安排与时间分配。','阶段目标、测验和复盘时间表。','歌单、教材、JLPT 分级与练习方法。','对照国内外大学课程，安排理论与研究方法。','汽车传播、机器人营销与教育项目。','根据实践和作品决定下阶段的重点。'][i]}</span></button></article>`;
}
function library(search=false){
  app.innerHTML = pageTitle('资料库',`${handbook.length} 篇学习指南 · ${Object.keys(reading).length} 份资料导读 · ${songs.length} 首日语歌`)+
    `<label class="searchbox">${icon('Search')}<input id="find" type="search" placeholder="搜索教材、歌手、学习方法或行业" value="${esc(query)}" aria-label="搜索资料"></label>
    <div class="filters">${Object.keys(cats).map(k=>`<button ${act('filter',k)} aria-pressed="${kind===k}">${cats[k]}</button>`).join('')}</div><div id="results"></div>`;
  $('#find').oninput = e => {query=e.target.value;listResults();};
  listResults();
  if(search) $('#find').focus();
}
function listResults(){
  const matches = (id,category,text) => (kind==='all'||kind===category||kind==='saved'&&saved(id)) && text.toLowerCase().includes(query.trim().toLowerCase());
  const guides = handbook.map(({name,html},i)=>matches('g'+i,'guide',name+html.replace(/<[^>]*>/g,''))?guideCard(i):'').join('');
  const items = Object.entries(resources).filter(([id,v])=>matches(id,category(id),v.join(' ')+cats[category(id)]+links[id][0])).map(([id])=>resCard(id)).join('');
  $('#results').innerHTML = !(guides+items)?blank(kind==='saved'?'还没有匹配的收藏':'没找到匹配的资料'):`${guides?`<div class="grid">${guides}</div>`:''}${guides&&items?'<h2 class="below">教材与拓展</h2>':''}<div class="grid">${items}</div>`;
}
function blank(msg){return `<div class="panel empty">${icon('BookOpen',30)}<p>${msg}</p></div>`;}

function show(title,body,wide=false){
  modal.className=wide?'wide':'';
  modal.innerHTML=`<div class="between modalhead"><h2 id="modal-title">${title}</h2>${tool('close','','关闭','X')}</div><div class="body">${body}</div>`;
  if(!modal.open) modal.showModal();
  modal.scrollTop=0;
}
function toggle(k){
  if(state.done[k]) delete state.done[k];
  else state.done[k]=today();
  storeData();
  if(view==='home') home();
  else if(view==='plan') plan();
  toast(state.done[k]?'已完成，进度已保存':'已撤销完成');
}
let backTask='';
function openTask(k){
  backTask=k;
  const [w,i]=k.split('-').map(Number), title=weeks[w].title;
  const guide=w===0?0:[3,4,4,5][i];
  const items=getMaterials(w,i);
  show(subjects[i]+' · '+label(w),`
    <div class="row focus">${art(i)}<div><h3>${title}</h3><span class="time">${icon('Clock3',15)}${duration(minutes(w)[i])}　${period(w)}</span></div></div>
    <p class="lead">${weeks[w].tasks[i]}</p>
    <h4>配套资料</h4>
    <div class="links">${items.map(id=>`<button ${act('res',id)}>${icon(id[0]==='s'?'Music2':'BookText',18)}<span>${resources[id][0]}</span>${icon('ChevronRight',17)}</button>`).join('')}
    <button ${act('guide',guide)}>${icon('BookOpenText',18)}<span>${handbook[guide].name}</span>${icon('ChevronRight',17)}</button></div>
    <h4><label for="memo">学习笔记</label><small>自动保存在本机</small></h4>
    <textarea id="memo" rows="4" maxlength="30000" placeholder="记录一个发现，或贴上你的作品链接…">${esc(state.notes[k]||'')}</textarea>
    <div class="actions"><button class="outline" ${act('close')}>稍后继续</button><button class="primary" ${act('finish',k)}>${icon(state.done[k]?'RotateCcw':'Check',18)}${state.done[k]?'取消完成':'完成任务'}</button></div>`);
  $('#memo').oninput=e=>{state.notes[k]=e.target.value;storeData();};
}
function openResource(id){
  const back=backTask?`<button class="plain" ${act('task',backTask)}>${icon('ArrowLeft',17)}返回任务</button>`:'';
  if(id[0]==='g'){
    const g=handbook[Number(id.slice(1))];
    show(g.name,`<div class="between">${back||'<span>学习指南</span>'}${star(id)}</div><div class="article">${g.html}</div>`,true);
    modal.querySelectorAll('table').forEach(t=>{
      const div=document.createElement('div');
      div.className='tablewrap';t.replaceWith(div);div.append(t);
    });
    return;
  }
  const [title,genre,info,activity,jp,zh]=resources[id];
  show(title,`<div class="between"><span class="eyebrow">${genre}</span>${star(id)}</div>
    <p class="lead">${info}</p><div class="callout"><h3>${jp?'听辨练习':'读完试一试'}</h3>${activity}</div>
    ${jp?`<h4>日常例句</h4><div class="row sample"><b lang="ja">${jp}</b>${tool('read',id,'听日语朗读','Volume2')}</div><p>${zh}</p>`:''}
    <div class="actions">${back}<a class="primary" href="${esc(links[id][1])}" target="_blank" rel="noopener noreferrer">${jp?'对照日文歌词':'打开原站'}${icon('ArrowUpRight',17)}</a></div>`);
}
function speak(id){
  if(!window.speechSynthesis || !window.SpeechSynthesisUtterance) return toast('当前设备不支持语音朗读');
  speechSynthesis.cancel();
  const line=new SpeechSynthesisUtterance(id==='hello'?'今日も、一歩ずつ。':resources[id][4]);
  line.lang='ja-JP';line.rate=0.85;
  const voice=speechSynthesis.getVoices().find(v=>v.lang.startsWith('ja'));
  if(voice)line.voice=voice;
  line.onerror=e=>{if(!['canceled','interrupted'].includes(e.error))toast('朗读不可用，请检查设备的日语语音。');};
  speechSynthesis.speak(line);
}
function profile(){
  const notes=Object.keys(state.notes).filter(k=>state.notes[k].trim()).reverse();
  show('学习档案',`<div class="callout">学习 ${new Set(Object.values(state.done)).size} 天 · 已完成 ${Object.keys(state.done).length} 项任务 · 交卷 ${state.history.length} 次</div>
    <h4>我的笔记 · ${notes.length}</h4><div class="links">${notes.map(k=>{
      const [w,i]=k.split('-').map(Number);
      return `<button ${act('task',k)}><span>${label(w)}　${subjects[i]}<small>${esc(state.notes[k].slice(0,65))}</small></span>${icon('ChevronRight')}</button>`;
    }).join('')||'暂无笔记'}</div><div class="actions"><button class="outline" ${act('data')}>${icon('Settings2',17)}学习数据与备份</button></div>`);
}
const bank=questions.flat();
const score=h=>h.ids.filter((id,i)=>h.answers[i]===0).length;
const shuffle=values=>{
  const arr=[...values];
  for(let i=arr.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));
    [arr[i],arr[j]]=[arr[j],arr[i]];
  }
  return arr;
};
let reviewIndex=null, wrongSubject=-1;
const formats=['基础测验','应用测验','综合测验'];
const qsubject=id=>Math.floor(id/30);
function quizMenu(){
  const active=state.active;
  app.innerHTML=pageTitle('测验与考试','90 道原创题 · 小测逐题讲解，考试交卷后统一看解析。')+
    (active?`<div class="panel between block resume"><b>${esc(active.title)} · 已答 ${active.answers.filter(a=>a!==null).length}/${active.ids.length}</b><button class="primary" ${act('resume')}>继续答题 ${icon('ArrowRight')}</button></div>`:
      `<div class="panel between block resume"><div><h2>每日小测</h2><p>三科混合 · 5 题 · 不限时</p></div><button class="primary" ${act('begin','daily')}>开始小测${icon('ArrowRight')}</button></div>`)+
    `<div class="grid tests">${subjects.slice(0,3).map((s,i)=>`<section class="panel testcard">${art(i)}<h2>${s}</h2><p>${['语法、阅读与日常表达','传播理论、行业与广告策略','学习科学与教学设计'][i]}</p>
      <button class="outline" ${act('begin','practice'+i)}>随机练习 · 5 题</button>
      ${formats.map((t,j)=>`<button class="paper" ${act('begin','paper'+i+j)}>${t}<small>10 题 · 10 分钟</small>${icon('ChevronRight',16)}</button>`).join('')}
      <button class="primary" ${act('begin','exam'+i)}>模拟考试 · 30 题 / 35 分钟</button></section>`).join('')}</div>
      <p class="sub">日语自测不含听力，不换算 JLPT 分数。${`<button class="plain" ${act('res','jex')}>官方样题 ${icon('ArrowUpRight',15)}</button>`}</p>
      <div class="between below"><h2>答题记录</h2>${jumper('wrong',`错题本 · ${state.wrong.length}`)}</div>
      ${state.history.length?`<section class="panel history">${state.history.map((h,i)=>`<button class="weekrow" ${act('review',i)}><time>${h.date}</time><b>${esc(h.title)}</b><strong>${score(h)}/${h.ids.length}</strong>${icon('ChevronRight',17)}</button>`).join('')}</section>`:blank('交卷后可以在这里回看每一道题。')}`;
}
function begin(type){
  if(state.active){
    show('还有一份试卷未完成',`<p>${esc(state.active.title)}</p><div class="actions"><button class="outline" ${act('close')}>返回</button><button class="primary" ${act('resume')}>继续答题</button></div>`);
    return;
  }
  let ids,title,mins=0;
  const all=bank.map((_,i)=>i);
  if(type==='daily'){
    ids=shuffle([0,1,2].flatMap(i=>shuffle(all.filter(id=>qsubject(id)===i)).slice(0,1)));
    ids=shuffle(ids.concat(shuffle(all.filter(id=>!ids.includes(id))).slice(0,2)));
    title='每日小测';
  }else if(type==='mistakes'){
    ids=shuffle(wrongIds());
    if(!ids.length) return;
    title='错题重练';
  }else{
    const [,mode,s,p]=type.match(/^(exam|paper|practice)(\d)(\d)?$/);
    ids=all.filter(id=>qsubject(id)===Number(s));
    title=subjects[s]+' · ';
    if(mode==='paper'){
      ids=ids.slice(p*10,p*10+10); title+=formats[p];mins=10;
    }else if(mode==='exam'){ title+='模拟考试';mins=35; }
    else{ids=shuffle(ids).slice(0,5); title+='随机练习';}
    ids=shuffle(ids);
  }
  const test={type,title,ids,answers:ids.map(()=>null),options:ids.map(()=>shuffle([0,1,2])),at:0,deadline:0};
  const start=()=>{
    if(mins) test.deadline=Date.now()+mins*60000;
    state.active=test;storeData();resume();
  };
  if(!mins) return start();
  show(title,`<p class="lead">共 ${ids.length} 道单选题，限时 ${mins} 分钟。考试中可改答案，离开页面仍然计时，到时自动交卷。</p><div class="actions"><button class="outline" ${act('close')}>返回</button><button class="primary" id="take">开始计时 ${icon('Timer')}</button></div>`);
  $('#take').onclick=start;
}
function resume(){
  reviewIndex=null;modal.close();
  if(location.hash!=='#quiz/run') location.hash='quiz/run';
  else render();
}
function question(){
  const h=state.active;
  if(!h) return quizMenu();
  const i=h.at, id=h.ids[i], q=bank[id], ans=h.answers[i], checked=ans!==null&&!h.deadline;
  app.innerHTML=`<section class="paperwrap"><div class="between below"><a class="plain" href="#quiz">${icon('ArrowLeft',17)}测验与考试</a>${h.deadline?`<strong class="row">${icon('Timer')}<span id="timer"></span></strong>`:'<span>随答随存</span>'}</div>
    <div class="panel exam"><div class="between"><h2>${esc(h.title)}</h2><b>${i+1} / ${h.ids.length}</b></div>
      <div class="sheet">${h.ids.map((_,ix)=>`<button ${act('number',ix)} class="${h.answers[ix]!==null?'filled':''} ${ix===i?'here':''}" aria-label="第 ${ix+1} 题">${ix+1}</button>`).join('')}</div>
      ${chip(qsubject(id))}<h3>${q[0]}</h3>
      ${h.options[i].map((opt,n)=>`<button class="choice ${ans===opt?'picked':''} ${checked&&opt===0?'correct':checked&&ans===opt?'incorrect':''}" ${act('answer',opt)} ${checked?'disabled':''}><b>${'ABC'[n]}</b>${q[1+opt]}${checked&&opt===0?icon('Check'):''}</button>`).join('')}
      ${checked?`<div class="callout"><b>${ans===0?'回答正确':'再想一想'}</b>　${q[4]}</div>`:''}
      <div class="between examnav"><button class="outline" ${act('number',i-1)} ${!i?'disabled':''}>上一题</button><div class="row">
       <button class="${i===h.ids.length-1?'primary':'plain'}" ${act('submit')}>交卷</button>
       ${i<h.ids.length-1?`<button class="primary" ${act('number',i+1)}>下一题 ${icon('ArrowRight',16)}</button>`:''}</div></div></div></section>`;
  tick();
}
function tick(){
  if(!state.active?.deadline)return;
  const secs=Math.ceil((state.active.deadline-Date.now())/1000);
  if(secs<=0){submit(true);return;}
  if($('#timer'))$('#timer').textContent=`${pad(Math.floor(secs/60))}:${pad(secs%60)}`;
}
function confirmSubmit(){
  const pending=state.active.answers.filter(a=>a===null).length;
  if(!pending&&!state.active.deadline)return submit();
  show('确认交卷？',`<p>${pending?`还有 ${pending} 题未答，将按错误计入错题本。`:'所有题目已作答，交卷后不能再修改。'}</p><div class="actions"><button class="outline" ${act('close')}>继续检查</button><button class="primary" ${act('confirm')}>确认交卷</button></div>`);
}
function submit(timeout=false){
  const h=state.active;
  if(!h)return;
  h.date=today();
  h.ids.forEach((id,i)=>{
    state.wrong=state.wrong.filter(v=>v!==id);
    if(h.answers[i]!==0)state.wrong.unshift(id);
  });
  state.history.unshift(h);state.active=null;storeData();
  if(location.hash==='#quiz/run'){
    modal.close();reviewIndex=0;review(0);window.scrollTo(0,0);
  }else{
    if(reviewIndex!==null)reviewIndex++;
    if(!modal.open)render();
  }
  if(timeout)toast('考试时间到，已自动交卷');
}
function solution(id,ans){
  const q=bank[id];
  return `<article class="panel solution">${chip(qsubject(id))}<h3>${q[0]}</h3>
    ${ans===0?`<b class="good">${icon('Check',17)} 回答正确</b>`:ans!==undefined?`<p class="bad">你的答案：${ans===null?'未作答':q[ans+1]}</p>`:''}
    <p class="good">正确答案：${q[1]}</p><p>${q[4]}</p></article>`;
}
function review(index){
  const h=state.history[index];
  if(!h)return quizMenu();
  const value=score(h);
  app.innerHTML=`<div class="paperwrap">${pageTitle(esc(h.title),`${h.date} · 答对 ${value} / ${h.ids.length} 题 · 正确率 ${Math.round(value*100/h.ids.length)}%`,`<button class="outline" ${act('exitReview')}>返回测验</button>`)}
    <div class="between below"><h2>逐题解析</h2>${jumper('wrong','去错题本')}</div>
    ${h.ids.map((id,i)=>solution(id,h.answers[i])).join('')}</div>`;
}
const wrongIds=()=>state.wrong.filter(id=>wrongSubject<0||qsubject(id)===wrongSubject);
function wrong(){
  const ids=wrongIds();
  app.innerHTML=pageTitle('错题本',`待复习 ${ids.length} 题 · 重新答对并交卷后自动移出。`,ids.length?`<button class="primary" ${act('begin','mistakes')}>${icon('RotateCcw',17)}错题重练</button>`:'')+
    `<div class="filters">${['全部',...subjects.slice(0,3)].map((s,i)=>`<button ${act('subject',i-1)} aria-pressed="${wrongSubject===i-1}">${s}</button>`).join('')}</div>`+
    (ids.length?ids.map(id=>solution(id)).join(''):`${blank('当前没有待复习的错题。')}<div class="actions">${jumper('quiz','去做一组题')}</div>`);
}

function dataDialog(){
  show('学习数据与备份',`<p class="lead">进度、收藏、笔记和答题记录保存在当前浏览器，不会上传到 GitHub。</p>
    <div class="callout">更换设备或从本地文件转到线上版时，先导出 JSON 备份，再到新页面导入。考试计时不会暂停。</div>
    <div class="actions"><button class="outline" ${act('import')}>${icon('Upload',17)}导入备份</button><button class="primary" ${act('export')}>${icon('Download',17)}导出备份</button></div>`);
}
function exportData(){
  const url=URL.createObjectURL(new Blob([JSON.stringify({version:1,data:state},null,2)],{type:'application/json'}));
  const a=document.createElement('a');a.href=url;a.download=`青岚学习记录-${today()}.json`;a.click();
  setTimeout(()=>URL.revokeObjectURL(url),2000);
}
function validState(s){
  const record=v=>v&&typeof v==='object'&&!Array.isArray(v);
  const key=k=>/^\d{1,2}-[0-3]$/.test(k)&&Number(k.split('-')[0])<weeks.length;
  const date=d=>typeof d==='string'&&/^\d{4}-\d\d-\d\d$/.test(d);
  const id=v=>Number.isInteger(v)&&!!bank[v];
  const test=h=>record(h)&&typeof h.title==='string'&&h.title.length<=100&&typeof h.type==='string'&&
    Array.isArray(h.ids)&&h.ids.length>0&&h.ids.length<=bank.length&&h.ids.every(id)&&
    Number.isInteger(h.at)&&h.at>=0&&h.at<h.ids.length&&Number.isFinite(h.deadline)&&
    Array.isArray(h.answers)&&h.answers.length===h.ids.length&&h.answers.every(a=>[null,0,1,2].includes(a))&&
    Array.isArray(h.options)&&h.options.length===h.ids.length&&h.options.every(a=>Array.isArray(a)&&a.length===3&&[0,1,2].every(v=>a.includes(v)));
  return record(s)&&record(s.notes)&&Object.entries(s.notes).every(([k,v])=>key(k)&&typeof v==='string')&&
    record(s.done)&&Object.entries(s.done).every(([k,d])=>key(k)&&date(d))&&
    Array.isArray(s.stars)&&s.stars.every(k=>typeof k==='string'&&(/^[a-z][a-z0-9]*$/.test(k)&&Object.hasOwn(resources,k)||/^g[0-6]$/.test(k)))&&
    Array.isArray(s.wrong)&&s.wrong.every(id)&&Array.isArray(s.history)&&s.history.every(h=>test(h)&&date(h.date))&&(s.active===null||test(s.active));
}
$('#upload').onchange=async e=>{
  const file=e.target.files[0];e.target.value='';
  if(!file)return;
  try{
    const backup=JSON.parse(await file.text());
    if(backup.version!==1||!validState(backup.data))throw Error();
    show('导入学习记录',`<p>备份含 ${Object.keys(backup.data.done).length} 项完成记录、${backup.data.history.length} 次交卷。导入会替换当前全部记录，包括未完成的试卷。</p><div class="actions"><button class="outline" ${act('close')}>取消</button><button class="primary" id="replace">确认替换</button></div>`);
    $('#replace').onclick=()=>{state=backup.data;storeData();reviewIndex=null;modal.close();render();toast('已导入备份');};
  }catch{toast('备份文件格式不正确，未更改记录。');}
};
let searchOnOpen=false;
function render(){
  const hash=location.hash.slice(1);
  view=tabs.find(t=>t[0]===hash.split('/')[0])?.[0]||'home';
  nav();
  if(view==='home')home();
  if(view==='plan')plan();
  if(view==='library'){library(searchOnOpen);searchOnOpen=false;}
  if(view==='wrong')wrong();
  if(view==='quiz'){
    if(reviewIndex!==null)review(reviewIndex);
    else if(hash==='quiz/run'&&state.active)question();
    else quizMenu();
  }
}
const actions={
  close:()=>modal.close(), profile, data:dataDialog, export:exportData, import:()=>$('#upload').click(),
  search:()=>{
    query='';kind='all';modal.close();
    if(view==='library') library(true);
    else {searchOnOpen=true;location.hash='library';}
  },
  filter:id=>{kind=id;library();},
  star:(id,b)=>{
    if(saved(id))state.stars=state.stars.filter(k=>k!==id);
    else state.stars.push(id);
    storeData();b.outerHTML=star(id);
    if(view==='library') listResults();
    if(view==='home')home();
  },
  read:speak, task:openTask, guide:i=>openResource('g'+i),res:openResource,
  range:i=>{yearView=!!Number(i);home();},
  week:n=>{week=Math.min(weeks.length-1,Math.max(0,week+Number(n)));home();},
  select:i=>{week=Number(i);if(view==='home')home();else location.hash='home';},
  locate:()=>{part=-1;plan();$('#week'+weekNow()).scrollIntoView({block:'center'});},
  check:toggle,finish:k=>{modal.close();toggle(k);},
  begin,resume,submit:confirmSubmit,confirm:()=>submit(),subject:id=>{wrongSubject=Number(id);wrong();},
  review:id=>{
    reviewIndex=Number(id);
    if(view==='quiz'){review(reviewIndex);window.scrollTo(0,0);}
    else{location.hash='quiz';}
  },
  exitReview:()=>{reviewIndex=null;location.hash='quiz';quizMenu();window.scrollTo(0,0);},
  number:i=>{state.active.at=Number(i);storeData();question();},
  answer:v=>{
    const h=state.active;
    if(!h||!h.deadline&&h.answers[h.at]!==null)return;
    if(h.deadline&&h.deadline<=Date.now())return tick();
    h.answers[h.at]=Number(v);storeData();question();
  }
};
document.addEventListener('click',e=>{
  const b=e.target.closest('[data-act]');
  if(!b)return;
  if(!modal.open)backTask='';
  actions[b.dataset.act](b.dataset.id,b);
});
modal.addEventListener('click',e=>{
  if(e.target===modal){
    const r=modal.getBoundingClientRect();
    if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)modal.close();
  }
});
modal.addEventListener('close',()=>{if(view==='home')home();});
window.addEventListener('hashchange',e=>{
  modal.close();
  if(!(e.newURL.endsWith('#quiz') && !e.oldURL.includes('#quiz') && reviewIndex!==null))reviewIndex=null;
  render();window.scrollTo(0,0);
});
try{
  const raw=localStorage.getItem(dbKey);
  if(raw){
    const stored=JSON.parse(raw);
    if(validState(stored))state=stored;
    else toast('记录无法读取，请使用备份恢复。');
  }
}catch{toast('本地存储不可用，请定期导出备份。');}
render();
tick();
setInterval(tick,1000);
