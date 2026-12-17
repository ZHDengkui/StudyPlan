'use strict';
const studioTabs=[
  ['kana','五十音图','LayoutGrid'],['song','歌词精读','Music2'],['listen','听力训练','Headphones'],
  ['media','传播学','MessageSquare'],['edu','教育学','GraduationCap'],['market','市场案例','BookOpen'],['job','职业实战','Compass']
];
const studioGet=key=>state.studio?.[key]||'';
function studioSet(key,value){
  state.studio??={};
  state.studio[key]=String(value);storeData();
}
function validStudio(s){
  return s===undefined||s&&typeof s==='object'&&!Array.isArray(s)&&
    (!s.speed||['0.7','0.85','0.95','1','1.15','1.3'].includes(s.speed))&&
    (!s.reps||['1','2','3'].includes(s.reps))&&(!s.gap||['1','2','3'].includes(s.gap))&&
    Object.entries(s).every(([k,v])=>!k.startsWith('score-')||/^[0-8]$/.test(v))&&
    Object.entries(s).every(([k,v])=>!k.startsWith('pace-')||/^[0-2]$/.test(v))&&
    (!s.caseLevel||['0','1','2'].includes(s.caseLevel))&&Object.entries(s).every(([key,v])=>
    /^[a-zA-Z][\w-]{0,64}$/.test(key)&&typeof v==='string'&&v.length<=12000);
}
const doneStudy=key=>!!studioGet('pass-'+key);
function credit(key){
  studioSet('pass-'+key,today());
  if($('#day-count'))$('#day-count').textContent=dailyCount();
}
function dailyCount(){
  return Object.entries(state.studio||{}).filter(([k,d])=>k.startsWith('pass-')&&d===today()).length;
}
const ext=(href,label)=>`<a class="more" target="_blank" rel="noopener noreferrer" href="${esc(href)}">${label}${icon('ArrowUpRight',16)}</a>`;
const studyLink=(hash,label,cls='plain')=>`<a class="${cls}" href="#study/${hash}">${label}</a>`;
const studioResource=id=>`<button class="plain" ${act('res',id)}>${icon('BookOpen',16)}${resources[id][0]}</button>`;
const nextIndex=(name,n)=>Math.max(0,Array.from({length:n},(_,i)=>i).findIndex(i=>!doneStudy(name+i)));
const noteArea=(key,title,placeholder,rows=3)=>`<label class="studio-write"><span>${title}<small>自动保存</small></span><textarea data-note="${key}" rows="${rows}" maxlength="10000" placeholder="${esc(placeholder)}">${esc(studioGet(key))}</textarea></label>`;
const toggleStudy=(key,title,selected)=>`<button aria-pressed="${selected}" ${act('toggleStudy',key)}>${title}</button>`;
const choiceRow=(key,values,at)=>`<div class="study-switch">${values.map((v,i)=>toggleStudy(key+'-'+i,v,i===at)).join('')}</div>`;
function dailyTaskLink(w,i,items){
  const song=items.find(id=>/^s\d+$/.test(id));
  if(w===0&&i===0)return studyLink('song/0','本周歌曲精读')+'　'+studyLink('listen/0','第 7 课听力');
  if(i===0)return song?studyLink('song/'+(Number(song.slice(1))-1),'本周歌曲精读'):studyLink(w<4?'kana':'listen','日语基础练习');
  if(i===3)return studyLink('job','职业实战')+'　'+studyLink('market/'+caseAt(Math.max(1,w-2)),'市场案例');
  if(w>=3)return studyLink(courseRoute(i===1?'media':'edu',w-2),label(w)+' 周课');
  const section=i===1?'media':'edu',chapter=primers[section].chapters.findIndex(c=>c.topic===focusTopic(w,i));
  return studyLink(section+'/'+Math.max(0,chapter),'配套小课');
}
let localTrack='',loopStart=0,loopEnd=0,loopTimer;
function leaveStudy(){
  clearInterval(loopTimer);
  audioLab.stop();
  if(localTrack){
    $('#song-player')?.pause();
    URL.revokeObjectURL(localTrack);
  }
  localTrack='';loopStart=loopEnd=0;
}
let unit,idx,jobId;
function studio(hash){
  const [,name,n,j]=hash.split('/');
  unit=studioTabs.find(t=>t[0]===name)?.[0]||'kana';
  jobId=unit==='job'&&cases[+n]&&Number.isInteger(+n)?+n:0;
  const count=({song:songs.length,listen:listening.length,job:4,media:6,edu:6})[unit]||1;
  const requested=Number(unit==='job'?j:n);
  idx=Number.isInteger(requested)&&requested>=0&&requested<count?requested:nextIndex(unit==='job'?'job'+jobId+'-':unit,count);
  app.innerHTML=`<div class="studio"><div class="between study-head"><h1>日常练习</h1><div class="row"><span class="today-count">今日完成 <b id="day-count">${dailyCount()}</b> 项</span>
    <button class="plain" ${act('voices')}>${icon('Volume2',18)}语音设置</button></div></div>
    <div class="study-tabs">${studioTabs.map(([id,title,ic])=>`<a href="#study/${id}" ${unit===id?'aria-current="page"':''}>${icon(ic,18)}${title}</a>`).join('')}</div>
    <div id="studio-unit"></div></div>`;
  if(unit==='market')return marketView(n);
  if((unit==='media'||unit==='edu')&&(!n||n==='year'))return annualView(unit,j);
  drawUnit();
}
function drawUnit(){
  $('#studio-unit').innerHTML=({kana:kanaView,song:songView,listen:listenView,media:readerView,edu:readerView,job:projectView})[unit]();
  if($('.compact-select select'))$('.compact-select select').onchange=e=>location.hash=e.target.value;
  if(unit==='song')bindPlayer();
  if(unit==='kana')$('#row-pick').onchange=e=>{pickRow=+e.target.value;$('#kana-score').textContent=kanaScore();};
  if(unit==='job')refreshProject();
  $('#studio-unit').oninput=e=>{
    const key=e.target.dataset.note;
    if(!key)return;
    studioSet(key,e.target.value);
    if(unit==='job'){
      const k=projectKey();
      if(doneStudy(k)){
        studioSet('pass-'+k,'');
        app.querySelectorAll('.case-checks input').forEach((input,i)=>{
          input.checked=false;studioSet(k+'check'+i,'0');
        });
        toast('工作稿已修改，请重新自查后交付。');
      }
      refreshProject();
    }
  };
}
function contents(title,items,track,sub=''){
  const cnt=items.filter((_,i)=>doneStudy(unit+i)).length;
  const retry=retryLink(items.length);
  return `<aside class="contents"><div class="row directory">${art(track)}<div><b>${title}</b><p>${cnt} / ${items.length} 完成</p></div></div>${sub}<div id="retry-link">${retry}</div>
    <label class="compact-select">当前内容<select>${items.map((s,i)=>`<option value="study/${unit}/${i}" ${idx===i?'selected':''}>${doneStudy(unit+i)?'✓ ':''}${pad(i+1)}　${s}</option>`).join('')}</select></label>
    <div class="directory-links">${items.map((s,i)=>`<a href="#study/${unit}/${i}" ${idx===i?'aria-current="step"':''}><small>${pad(i+1)}</small>${s}${doneStudy(unit+i)?icon('CircleCheckBig',16):''}</a>`).join('')}</div>
  </aside>`;
}
function retryLink(count){
  const retry=Array.from({length:count},(_,i)=>i).find(i=>i!==idx&&studioGet('retry-'+unit+i)==='1');
  return retry===undefined?'':studyLink(unit+'/'+retry,icon('RotateCcw',16)+' 待重练 · '+pad(retry+1),'plain review-chapter');
}
let sawScript=false;
function qa(ask,opts){
  sawScript=false;
  return `<section class="micro-qa"><h3>${ask}</h3>${opts.map((v,i)=>`<button ${act('microPick',i)}><b>${'ABC'[i]}</b>${v}</button>`).join('')}<div class="feedback" role="status"></div></section>`;
}
function microPick(i){
  const isAudio=unit==='listen', record=isAudio?listening[idx]:primers[unit].chapters[idx];
  const correct=isAudio?record[3]:record.ok;
  const buttons=$('#studio-unit').querySelectorAll('.micro-qa button[data-act="microPick"]');
  const letter=Array.from(buttons).find(b=>Number(b.dataset.id)===correct).querySelector('b').textContent;
  buttons.forEach(b=>{b.disabled=true;b.classList.toggle('correct',correct===+b.dataset.id);b.classList.toggle('miss',b.dataset.id===i&&+i!==correct);});
  const good=+i===correct;
  const needsReview=!good||sawScript;
  $('.feedback').innerHTML=`<b>${good?'答对了':'答案是 '+letter}</b>　${isAudio?record[4]:record.why}${isAudio?record[5]?`<p lang="ja">${record[5]}</p>`:ext('https://www.irodori.jpf.go.jp/assets/data/elementary01/pdf/Y_L07_au.pdf#page=9','核对原文 · 第 9 页'):''}`;
  if(needsReview){
    studioSet('retry-'+unit+idx,'1');
    if(sawScript&&good)$('.feedback b').textContent='看过原文后答对';
    $('.feedback').insertAdjacentHTML('beforeend',`<button class="plain retry-micro" ${act('retryMicro')}>${icon('RotateCcw',16)}独立再试</button>`);
  }else{
    studioSet('retry-'+unit+idx,'');
    finishMicro();
    $('#retry-link').innerHTML=retryLink(app.querySelectorAll('.directory-links a').length);
  }
}
function finishMicro(){
  credit(unit+idx);
  const end=$('#micro-end');
  if(end)end.innerHTML=nextLink(true);
  const current=$('.directory-links [aria-current]');
  if(current&&!current.querySelector('svg')){
    current.innerHTML+=icon('CircleCheckBig',16);
    $('.directory p').textContent=`${app.querySelectorAll('.directory-links svg').length} / ${app.querySelectorAll('.directory-links a').length} 完成`;
    const option=$('.compact-select option:checked');
    if(option)option.textContent='✓ '+option.textContent;
  }
}
function nextLink(passed=doneStudy(unit+idx)){
  const n=unit==='song'?songs.length:unit==='listen'?listening.length:primers[unit].chapters.length;
  const other=({song:'listen',listen:'kana',media:'edu',edu:'job'})[unit];
  return `${passed?`<span class="row">${icon('CircleCheckBig',17)}已完成</span>`:''}${idx+1<n?studyLink(unit+'/'+(idx+1),'下一'+({song:'首',listen:'题'}[unit]||'章')+icon('ArrowRight',16) ,'plain'):studyLink(other,studioTabs.find(t=>t[0]===other)[1]+icon('ArrowRight',16))}`;
}

let kanaPart=0,kata=0,conceal=false,pickRow=-1,kanaFocus=kanaBank[0],round;
const kChar=k=>kata?k.k:k.h;
const selectedKana=()=>kanaBank.filter(c=>pickRow>=0?c.r===pickRow:kanaPart?c.r>=11:c.r<11);
const kanaKey=()=>`kana-${kata}-${kanaPart}-${pickRow}`;
function focusCard(){
  const k=kanaFocus,[extra,desc]=({wo:['wo','作助词时读 o'],di:['di','与「じ」通常同音'],du:['du','与「ず」通常同音'],n:['n','拨音，占一拍']})[k.key]||[k.roman,''];
  return `<div class="kana-focus"><span lang="ja">${kChar(k)}</span><div><strong lang="ja">${kata?k.h:k.k}</strong><b>${conceal?'':k.roman}</b>
    ${desc?`<p>${desc}${extra!==k.roman?' · 输入 '+extra:''}</p>`:''}</div>${tool('hearKana',k.key,'重听真人读音','Volume2',24)}</div>
    <div class="kana-word"><span lang="ja">${k.word}</span><span>${k.gloss}</span>${tool('readWord','','听例词 · 实时朗读','Volume2',18)}</div>`;
}
function kanaView(){
  const rows=kanaRows.map((row,i)=>({row,i})).filter(({i})=>kanaPart?i>=11:i<11);
  return `<div class="kana-layout"><section><div class="between chart-controls">${choiceRow('script',['平假名','片假名'],kata)}${choiceRow('group',['清音 · 拨音','浊音 · 半浊音'],kanaPart)}
    <button class="plain" ${act('hideRoman')}>${icon(conceal?'Eye':'EyeOff',16)}${conceal?'显示':'隐藏'}罗马音</button></div>
    <div class="kana-chart panel">${rows.map(({row})=>row.map(k=>!k?'<span></span>':`<button ${act('hearKana',k.key)} aria-pressed="${k.key===kanaFocus.key}" lang="ja"><b>${kChar(k)}</b>${conceal?'':`<small>${k.roman}</small>`}</button>`).join('')).join('')}</div></section>
    <aside class="kana-side"><div class="kana-visual"><b>${kanaPart?'浊音与半浊音':'五十音图'}</b><span>${kanaPart?25:46} 个假名 · 真人点读</span></div>
    <div id="focus-card">${focusCard()}</div><div class="kana-test"><h2>随堂练习</h2>
    <label class="between">范围<select id="row-pick"><option value="-1">整张表</option>${rows.map(({row,i})=>`<option value="${i}" ${pickRow===i?'selected':''}>${kChar(row[0])}${i===10?' · 拨音':' 行'}</option>`).join('')}</select></label>
    <button class="primary" ${act('kanaRound','ear')}>${icon('Headphones',17)}听音选假名</button><button class="outline" ${act('kanaRound','eye')}>${icon('Languages',17)}看假名选读音</button>
    <p id="kana-score">${kanaScore()}</p></div><small>真人录音：Hakatanoshio117117 · <a href="assets/kana/SOURCES.md" target="_blank">来源</a></small></aside></div>`;
}
function kanaScore(){
  return ['ear','eye'].map((t,i)=>(i?'认读 ':'听辨 ')+(studioGet(kanaKey()+t)||'未练')).join('　');
}
function kanaChoices(target){
  const pool=shuffle(kanaBank.filter(k=>(k.r>=11)===!!kanaPart));
  const local=selectedKana();
  const list=[target];
  for(const c of [...pool.filter(k=>local.includes(k)),...pool]){
    if(!list.some(k=>k.roman===c.roman))list.push(c);
    if(list.length===4)break;
  }
  return shuffle(list);
}
function kanaRound(mode){
  if(mode==='retry'){
    round={mode:round.mode,at:0,items:shuffle(round.missed),missed:[],retry:true};
    return drawKanaQuestion();
  }
  round={mode,at:0,items:shuffle(selectedKana()).slice(0,5),missed:[]};
  drawKanaQuestion();
}
function drawKanaQuestion(){
  const {items,at,mode,missed}=round,k=items[at],ear=mode==='ear';
  if(!k){
    const result=`${items.length-missed.length}/${items.length}`;
    if(!round.retry)studioSet(kanaKey()+mode,result);
    if(missed.length===0)credit(kanaKey()+mode);
    $('#kana-score').textContent=kanaScore();
    return show('练习结果 · '+result,`<p class="lead">${missed.length?'再听一遍容易混淆的音':'这一组全部答对了。'}</p><div class="actions">${missed.map(c=>`<button class="outline" ${act('playSingle',c.key)}>${kChar(c)} · ${c.roman}${icon('Volume2',16)}</button>`).join('')}</div><div class="actions"><button class="outline" ${act('close')}>回到音图</button>${missed.length?`<button class="outline" ${act('kanaRound','retry')}>只练错音 · ${missed.length}</button>`:''}<button class="primary" ${act('kanaRound',mode)}>再练一组</button></div>`);
  }
  round.options=kanaChoices(k);round.picked=false;
  show((ear?'听音选假名':'看假名选读音')+` · ${at+1} / ${items.length}`,`<div class="kana-prompt">${ear?tool('playSingle',k.key,'播放真人读音','Volume2',34):`<span lang="ja">${kChar(k)}</span>`}</div><div class="kana-answers">${round.options.map((c,i)=>`<button lang="ja" ${act('kanaGuess',i)}>${ear?kChar(c):c.roman}</button>`).join('')}</div><div class="actions" id="kana-next" role="status"></div>`);
  if(ear)audioLab.kana(k.key,k.h);
}
function kanaGuess(i){
  if(round.picked)return;
  round.picked=true;
  const k=round.items[round.at],ok=round.options[i]===k;
  if(!ok)round.missed.push(k);
  modal.querySelectorAll('.kana-answers button').forEach((b,j)=>{
    b.classList.toggle('correct',round.options[j]===k);b.classList.toggle('miss',+i===j&&!ok);
  });
  audioLab.kana(k.key,k.h);
  $('#kana-next').innerHTML=`<b>${ok?'正确':'正确读音'}　${k.h} / ${k.k} · ${k.roman}</b><button class="primary" ${act('kanaNext')}>${round.at+1===round.items.length?'看结果':'下一题'}</button>`;
}

function songView(){
  const [artist,name,,goal,jp,zh]=songs[idx], [point,explain,ask,model]=songStudy[idx];
  return `<div class="study-grid">${contents('日语歌单',songs.map(s=>s[1]),0)}
    <article class="study-text"><span class="course-tag">${artist} · ${pad(idx+1)}</span><h2 lang="ja">${name}</h2><p>${goal}</p>
    <div class="local-track"><div class="between"><h3 id="audio-title">原曲片段</h3><label class="file-picker">${icon('FolderOpen',16)}选本地音频<input id="song-file" type="file" accept="audio/*"></label></div>
    <audio id="song-player" controls hidden></audio>
    <p id="song-empty">音频只在本机播放。也可以用自己的音乐播放器听原曲。</p>
    <div id="loop-bar" hidden><button ${act('markA')}>A 起点</button><button ${act('markB')}>B 终点</button>
    <button ${act('loop')} aria-pressed="false">${icon('RotateCcw',15)}循环</button>
    <select id="song-rate" aria-label="原曲播放速度">${[0.65,0.8,0.95,1,1.15].map(r=>`<option value="${r}" ${r===1?'selected':''}>${r}×</option>`).join('')}</select></div>
    <p id="track-error" role="status"></p></div>
    ${noteArea('lyric'+idx,'听写 · 先听 15 秒','把听到的一句写下来，没听清的音用 □ 代替。')}
    ${ext(links['s'+(idx+1)][1],'对照日文歌词')}
    <h3>语法拆解 · ${point}</h3><div class="example-line"><div><strong lang="ja">${jp}</strong><p>${zh}</p></div>${tool('read','s'+(idx+1),'播放自编例句','Volume2',21)}</div>${audioLab.voiceControls()}
    <p>${explain}</p>${noteArea('rewrite'+idx,'换个语境 · '+ask,'写一句日语…',2)}
    <details class="source-tip"><summary>对照例句</summary><div class="between"><p lang="ja">${model}</p>${tool('hearModel','','听对照例句','Volume2')}</div></details>
    <div class="between micro-foot"><button class="outline" ${act('songFinish')}>${icon('Check',17)}完成精读</button><div id="micro-end">${nextLink()}</div></div></article></div>`;
}
function bindPlayer(){
  const player=$('#song-player');
  $('#song-file').onchange=e=>{
    const file=e.target.files[0];if(!file)return;
    audioLab.stop();
    if(localTrack)URL.revokeObjectURL(localTrack);
    localTrack=URL.createObjectURL(file);
    loopStart=loopEnd=0;
    player.src=localTrack;
    $('#audio-title').textContent=file.name;
    $('#track-error').textContent='';
    $('#song-empty').hidden=true;$('#loop-bar').hidden=player.hidden=false;
    $('#song-rate').value='1';
    markLoop();
  };
  $('#song-rate').onchange=e=>player.playbackRate=Number(e.target.value);
  player.onerror=()=>$('#track-error').textContent='无法读取此音频，请选择浏览器支持的音频文件。';
  player.onplay=()=>{
    audioLab.stop();
    clearInterval(loopTimer);
    // timeupdate 可能相隔约四分之一秒，不足以精确重放短句。
    loopTimer=setInterval(()=>{
      if(player.loop&&!player.seeking&&(player.currentTime>=loopEnd||player.currentTime<loopStart-.05))player.currentTime=loopStart;
    },35);
  };
  player.onpause=()=>clearInterval(loopTimer);
}
function markLoop(edge){
  const player=$('#song-player'),t=player.currentTime;
  if(edge==='a'){loopStart=t;if(loopEnd-t<.3)loopEnd=0;}
  if(edge==='b'){
    if(t-loopStart<.3)return toast('终点要比起点至少晚 0.3 秒');
    loopEnd=t;
  }
  player.loop=false;
  $('[data-act=markA]').textContent=`A · ${loopStart.toFixed(1)}s`;
  $('[data-act=markB]').textContent=loopEnd?`B · ${loopEnd.toFixed(1)}s`:'B 终点';
  $('[data-act=loop]').setAttribute('aria-pressed','false');
}
function listenView(){
  const [name,ask,opts,,,text]=listening[idx];
  return `<div class="study-grid">${contents('陌生听力',listening.map(t=>t[0]),0)}
    <article class="study-text"><span class="course-tag">${text?'原创情境 · 实时合成':'《いろどり》初级 1 · 第 7 课真人对话'}</span><h2>${name}</h2>
    <div class="listen-strip">${icon('Headphones',30)}${text?`<button class="primary" ${act('listenClip')}>${icon('Play',16)}播放录音</button>`:`<b>音轨 07-${pad(idx+1)}</b>${ext('https://www.irodori.jpf.go.jp/elementary01/audio/lesson07.html','去官方页听原声')}`}</div>${text?audioLab.voiceControls():''}
    ${noteArea('heard'+idx,'听写记录','写下听到的关键词、数字和转折…',2)}
    ${qa(ask,opts)}<div class="between micro-foot">${text?`<button class="plain" ${act('script')}>查看听力原文</button>`:studioResource('j1')}<div id="micro-end">${nextLink()}</div></div>
    </article></div>`;
}
function readerView(){
  const {book,course,chapters}=primers[unit],c=chapters[idx],s=unit==='edu'?2:1;
  const source=c.ref.startsWith('https:')?c.ref:links[c.ref][1];
  return `<div class="study-grid">${contents(subjects[s]+'基础',chapters.map(c=>c.title),s,`<div class="reader-book"><small>配套教材</small><p>${book}</p>${studioResource(course)}</div>`)}
    <article class="study-text"><div class="between"><span class="course-tag">第 ${idx+1} 章　${c.concept}</span>${studyLink(unit,"返回 52 周课程")}</div>
    <h2>${c.title}</h2><p>${c.text}</p>
    <div class="case-reading"><h3>${c.name}</h3><p>${c.story}</p>${ext(source,/模拟/.test(c.name)?'延伸阅读':'查看原始资料')}</div>
    <p class="boundary"><b>容易误判的地方</b>　${c.limit}</p>${qa(c.ask,c.opts)}
    ${noteArea('essay'+unit+idx,'动笔练习 · '+c.write,'写下自己的分析，再与示例比较。')}
    <details class="source-tip"><summary>对照示例</summary><p>${c.model}</p></details>
    <div class="between micro-foot"><button class="plain" ${act('lesson',c.topic)}>${icon('Layers',17)}配套分级练习</button><div id="micro-end">${nextLink()}</div></div>
    </article></div>`;
}

const projectKey=(id=jobId,stage=idx)=>`job${id}-${stage}`;
function projectView(){
  const c=cases[jobId],[name,news,task,checks,hint,stretch]=c.stages[idx],k=projectKey();
  const levelId=+studioGet('caseLevel')||0;
  const solution=projectSolutions[jobId][idx];
  return `<div class="project-tabs">${cases.map((v,i)=>studyLink('job/'+i,v.title,i===jobId?'primary':'outline')).join('')}${studyLink("market/"+marketFiles.findIndex(t=>t.job===jobId),"对应市场案例","plain")}<button class="outline" ${act('fieldProject',jobId)}>实地项目</button></div>
  <div class="study-grid"><aside class="contents"><div class="directory row">${art(3)}<div><b>四周模拟项目</b><p id="case-progress"></p></div></div>
  <div class="project-weeks">${c.stages.map(([label],i)=>`<a href="#study/job/${jobId}/${i}" ${i===idx?'aria-current="step"':''}><small>第 ${i+1} 周</small>${label}<span id="week-pass-${i}"></span></a>`).join('')}</div>
  <button class="outline" ${act('exportCase')}>${icon('FileDown',17)}导出项目提案</button></aside>
  <article class="study-text"><div class="between"><span class="course-tag">客户简报 · 模拟数据</span>${choiceRow('level',['引导','独立','挑战'],levelId)}</div><h2>${c.name}</h2><p>${c.brief}</p>
    ${studioResource(c.ref)}<div class="case-reading"><h3>第 ${idx+1} 周 · ${name}</h3><p>${news}</p></div>
    <p><b>本周交付</b>　${task}</p>${levelId===1?'':`<p class="boundary"><b>${levelId?'加一道限制':'提示'}</b>　${levelId?stretch:hint}</p>`}
    ${noteArea('draft'+k,'工作稿','写下你的判断、理由和下一步行动…',6)}
    <div class="case-checks"><h4>交付前自查</h4>${checks.split('|').map((text,i)=>`<label><input type="checkbox" ${act('caseCheck',i)} ${studioGet(k+'check'+i)==='1'?'checked':''}>${text}</label>`).join('')}</div>
    <div class="between micro-foot"><button class="primary" id="case-done" ${act('caseDone')}></button>${idx<3?studyLink('job/'+jobId+'/'+(idx+1),'预览下一周'+icon('ArrowRight',16)):''}</div><details id="case-reference" class="source-tip"><summary>交付复盘 · 参考分析</summary><p>${solution}</p></details></article></div>`;
}
function refreshProject(){
  const k=projectKey(),c=cases[jobId],ready=studioGet('draft'+k).trim()&&[0,1,2].every(i=>studioGet(k+'check'+i)==='1');
  if(!ready&&doneStudy(k))studioSet('pass-'+k,'');
  const count=c.stages.filter((_,i)=>doneStudy(projectKey(jobId,i))).length;
  $('#case-progress').textContent=`已交付 ${count} / 4 周`;
  $('#day-count').textContent=dailyCount();
  c.stages.forEach((_,i)=>$('#week-pass-'+i).innerHTML=doneStudy(projectKey(jobId,i))?icon('CircleCheckBig',16):'');
  const recap=$('#case-reference');
  recap.hidden=!doneStudy(k);
  if(recap.hidden)recap.open=false;
  $('#case-done').disabled=!ready||doneStudy(k);
  $('#case-done').textContent=doneStudy(k)?'本周已交付':!ready?'待写稿并完成自查':'确认交付';
}
function exportCase(){
  const c=cases[jobId],lines=['# '+c.name,'客户简报（模拟数据）：'+c.brief];
  c.stages.forEach(([title,news,task,checks],i)=>{
    const k=projectKey(jobId,i);
    lines.push(`## 第 ${i+1} 周 · ${title}（${doneStudy(k)?'已交付':'草稿'}）`,news,task,studioGet('draft'+k)||'待填写',checks.split('|').map((s,j)=>`- [${studioGet(k+'check'+j)==='1'?'x':' '}] ${s}`).join('\n'));
  });
  downloadDraft(c.name,lines.join('\n\n'));
}
function downloadDraft(title,body){
  const a=document.createElement('a');
  a.href=URL.createObjectURL(new Blob([body],{type:'text/markdown;charset=utf-8'}));
  a.download=title+'.md';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),2000);
}
const studyActions={
  ...annualActions,
  voices:audioLab.settings,recommendVoice:audioLab.recommend,audition:()=>audioLab.read('来週の会議は、木曜日に変わりました。'),stopVoice:audioLab.stop,connectVox:audioLab.connect,
  toggleStudy:arg=>{
    const [key,i]=arg.split('-');
    if(key==='level')studioSet('caseLevel',i);
    if(key==='script')kata=+i;
    if(key==='group'&&kanaPart!==+i){kanaPart=+i;pickRow=-1;kanaFocus=selectedKana()[0];}
    drawUnit();
  },
  hearKana:key=>{
    kanaFocus=kanaBank.find(k=>k.key===key);
    app.querySelectorAll('.kana-chart button').forEach(b=>b.setAttribute('aria-pressed',b.dataset.id===key));
    $('#focus-card').innerHTML=focusCard();audioLab.kana(key,kanaFocus.h);
  },
  readWord:()=>audioLab.read(kanaFocus.word),
  playSingle:key=>audioLab.kana(key,kanaBank.find(k=>k.key===key).h),
  hideRoman:()=>{conceal=!conceal;drawUnit();},kanaRound,kanaGuess,kanaNext:()=>{round.at++;drawKanaQuestion();},
  markA:()=>markLoop('a'),markB:()=>markLoop('b'),loop:(_,b)=>{
    const player=$('#song-player');
    if(!loopEnd)return toast('请先标记 B 终点');
    player.loop=!player.loop;
    b.setAttribute('aria-pressed',player.loop);
    if(player.loop){player.currentTime=loopStart;player.play().catch(()=>toast('请检查音频文件'));}
  },
  microPick,songFinish:()=>{finishMicro();toast('已记录本首精读');},
  retryMicro:()=>{
    const box=$('.micro-qa');
    box.querySelectorAll('button[data-act="microPick"]').forEach(b=>{b.disabled=false;b.classList.remove('correct','miss');});
    $('.feedback').textContent='';
    const options=shuffle(Array.from(box.querySelectorAll('[data-act="microPick"]')));
    options.forEach((b,i)=>{b.querySelector('b').textContent='ABC'[i];box.insertBefore(b,$('.feedback'));});
    sawScript=false;
    box.scrollIntoView({block:'center'});
  },
  hearModel:()=>audioLab.read(songStudy[idx][3]),
  listenClip:()=>audioLab.read(listening[idx][5]),
  script:()=>{sawScript=true;show('听力原文',`<p class="lead" lang="ja">${listening[idx][5]}</p>`);},
  caseCheck:(i,b)=>{studioSet(projectKey()+'check'+i,b.checked?'1':'0');refreshProject();},
  caseDone:()=>{credit(projectKey());refreshProject();$('#case-reference').open=true;toast('已记录本周交付');},exportCase
};
