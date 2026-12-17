'use strict';
// Annual weeks start after the three warm-up entries in plan.js.
const courseKey=(s,n)=>'annual-'+s+'-'+n;
const courseRoute=(s,n)=>s+'/year/'+n;
const caseAt=n=>marketFiles.findLastIndex(c=>c.start<=n);
const courseLevel=s=>Number(studioGet('pace-'+s)||1);
const caseKey=i=>'market-'+i;
const checkRow=(s,n)=>s==='market'?marketFiles[n].quiz:annualLessons[s][n-1].slice(3,8);
const practiceKey=(s,n)=>s==='market'?caseKey(n):courseKey(s,n);
const exercisePassed=(s,n)=>studioGet('correct-'+practiceKey(s,n))==='1';
const checkedIcon=key=>doneStudy(key)?icon('CircleCheckBig',16):'';
const quickCheck=(s,n)=>{
  const [question,...choices]=checkRow(s,n);
  return `<section class="micro-qa" id="weekly-check"><h3>${question}</h3>
    ${shuffle([0,1,2]).map((i,j)=>`<button ${act('answerWeek',i)}><b>${'ABC'[j]}</b>${choices[i]}</button>`).join('')}
    <div class="feedback" role="status">${exercisePassed(s,n)?'已答对，可再次自测。':''}</div></section>`;
};
function gradeWeek(i,button){
  const el=button.closest('.micro-qa');
  const key=practiceKey(unit,idx);
  const correct=+i===0;
  el.querySelectorAll('[data-act=answerWeek]').forEach(b=>{
    b.disabled=true;
    if(+b.dataset.id===0)b.classList.add('correct');
    else if(b===button)b.classList.add('miss');
  });
  el.querySelector('.feedback').innerHTML=`<b>${correct?'答对了。':'再想一想。'}</b>${checkRow(unit,idx)[4]}
    <button class="retry-micro" ${act('retryWeek')}>${icon('RotateCcw',16)}重新作答</button>`;
  if(correct)studioSet('correct-'+key,'1');
  studioSet('review-'+key,correct?'':'1');
  if(unit==='market')refreshMarket();
  else updateCourseButton();
}

function annualDirectory(s,n){
  const subject=s==='media'?1:2,lessons=annualLessons[s],term=Math.floor((n-1)/13);
  const count=lessons.filter((_,i)=>doneStudy(courseKey(s,i+1))).length;
  const name=i=>`W${pad(i+1)}　${lessons[i][0]}`;
  const score=studioGet('score-'+s+term);
  return `<aside class="contents">
    <div class="directory row">${art(subject)}<div><b>${subjects[subject]} · 年课</b><p>${count} / 52 完成</p></div></div>
    <div class="year-nav">
      <select aria-label="学习阶段" id="year-term">${annualTerms[s].map((v,j)=>`<option value="${j}" ${term===j?'selected':''}>第 ${j+1} 季 · ${v}</option>`).join('')}</select>
      <select aria-label="周课" id="year-week">${lessons.map((_,i)=>`<option value="${i+1}" ${i+1===n?'selected':''}>${doneStudy(courseKey(s,i+1))?'✓ ':''}${name(i)}</option>`).join('')}</select>
    </div>
    <div class="directory-links">${lessons.slice(term*13,term*13+13).map(([title],j)=>{
      const k=term*13+j+1,key=courseKey(s,k);
      return `<a href="#study/${courseRoute(s,k)}" ${k===n?'aria-current="step"':''}><small>${pad(k)}</small>${title}${studioGet('review-'+key)?'<small>重练</small>':checkedIcon(key)}</a>`;
    }).join('')}</div>
    <div class="year-actions row"><button class="outline" ${act('termTest',s+term)}>${icon('ClipboardCheck',17)}季测${score?` · 最佳 ${esc(score)}/8`:''}</button>
    ${studyLink(s+'/0','基础案例集')}</div>
  </aside>`;
}

function annualView(s,requested){
  const lessons=annualLessons[s],subject=s==='media'?1:2;
  const n=[Number(requested),+studioGet('last-'+s)].find(v=>Number.isInteger(v)&&v>=1&&v<=lessons.length)||Math.max(1,weekNow()-2);
  idx=n;
  studioSet('last-'+s,n);
  const w=n+2,term=Math.floor((n-1)/13),pos=(n-1)%13;
  const key=courseKey(s,n),level=courseLevel(s),m=minutes(w)[subject];
  const [title,concept,example,,,,,,stretch]=lessons[n-1];
  const [theme,reading,inquiry,ref]=annualUnits[s][term*3+Math.min(2,Math.floor(pos/4))];
  const resourcesHere=[...new Set([ref,...getMaterials(w,subject)])];
  const c=caseAt(n),current=marketFiles[c],other=subject===1?'edu':'media';
  const time=level===0?'精读 15 分钟 · 自测 5 分钟':m<180?`弹性周 · ${m} 分钟`:level===1?'选读 45 分钟 · 实作 90 分钟 · 复盘 45 分钟':'精读 60 分钟 · 研究 90 分钟 · 答辩 30 分钟';
  const directory=annualDirectory(s,n);
  $('#studio-unit').innerHTML=`<div class="study-grid year-grid">${directory}
    <article class="study-text">
      <div class="between"><span class="course-tag">W${pad(n)}　${period(w)}　${pos===12?'季度综合':theme}</span>
      <div class="study-switch">${['导读','实作','研究'].map((v,i)=>`<button ${act('yearPace',i)} aria-pressed="${level===i}">${v}</button>`).join('')}</div></div>
      <h2>${title}</h2><div class="time">${icon('Clock3',16)}${time}</div>
      <p>${concept}</p><div class="case-reading"><h3>例解</h3><p>${example}</p></div>
      ${level?`<h3>本周实作</h3><p>${weeks[w].tasks[subject]}</p>`:''}
      ${level===2?`<p class="boundary"><b>研究问题</b>　${stretch}</p><p>写清你的解释、反例，以及什么结果会让你改主意。</p>`:''}
      <details class="source-tip" ${level===2?'open':''}><summary>单元选读 · ${theme}</summary>
        <p>${reading}</p><p>${inquiry}</p><div class="year-sources">${resourcesHere.map(studioResource).join('')}</div>
      </details>
      ${quickCheck(s,n)}
      ${noteArea(key,level===0?'一句话复述':level===1?'实作笔记':'研究备忘','留下你的判断、依据和还想查的问题…',level===2?6:3)}
      <div class="between micro-foot"><button id="year-finish" class="primary" ${act('finishWeek')}></button>
      ${pos===12?`<button class="outline" ${act('termTest',s+term)}>第 ${term+1} 季测验</button>`:''}
      ${n>1?studyLink(courseRoute(s,n-1),'上一周'):''}${n<52?studyLink(courseRoute(s,n+1),'下一周'+icon('ArrowRight',16)):''}</div>
      <h3>同期项目 · ${current.brand}</h3><p>${current.title}</p>
      <div class="year-actions row">${studyLink('market/'+c,'案例与交付','outline')}${studyLink(courseRoute(other,n),subjects[3-subject]+' W'+pad(n))}
        <button class="plain" ${act('task',w+'-'+subject)}>计划任务</button></div>
      <details class="source-tip"><summary>课程依据与教材</summary><p>主教材：${primers[s].book}。按主题选读，案例和测验独立编写，例题数字为教学模拟。下列课程用于参考知识结构。</p>
      ${annualSources[s].map(([name,focus,url])=>`<p>${ext(url,name)}<br>${focus}</p>`).join('')}</details>
    </article></div>`;
  $('#year-term').onchange=e=>location.hash='study/'+courseRoute(s,+e.target.value*13+1);
  $('#year-week').onchange=e=>location.hash='study/'+courseRoute(s,e.target.value);
  $('#studio-unit').oninput=e=>{
    if(e.target.dataset.note===key)studioSet(key,e.target.value);
  };
  updateCourseButton();
}
function updateCourseButton(){
  const b=$('#year-finish'),done=doneStudy(courseKey(unit,idx));
  b.disabled=!done&&!exercisePassed(unit,idx);
  b.innerHTML=done?icon('CircleCheckBig',17)+'已完成 · 撤销':b.disabled?'答对自测后完成周课':'完成周课';
}

// Draw two questions from each current unit; from Q2 onward revisit two earlier weeks.
function termDraw(term){
  const base=term*13;
  const pool=(start,count)=>Array.from({length:count},(_,i)=>start+i);
  const current=[0,4,8].flatMap(offset=>shuffle(pool(base+1+offset,4)).slice(0,2));
  const remaining=term?pool(1,base):pool(1,12).filter(i=>!current.includes(i));
  return shuffle([...current,...shuffle(remaining).slice(0,2)]);
}
function termTest(id){
  const s=id.slice(0,-1),q=+id.slice(-1),picks=termDraw(q);
  const heading=subjects[s==='media'?1:2]+` · 第 ${q+1} 季测验`;
  show(heading,`<p>开卷 · 本季${q?' 6 题，往季回顾 2 题':' 8 题'} · 每题 1 分</p>
    <form id="year-test">${picks.map((n,i)=>{
      const [ask,...options]=checkRow(s,n);
      return `<fieldset><legend>${i+1}. ${ask}</legend><p>${annualLessons[s][n-1][2]}</p>${shuffle([0,1,2]).map(j=>`<label><input type="radio" required name="q${i}" value="${j}">${options[j]}</label>`).join('')}</fieldset>`;
    }).join('')}<button class="primary" type="submit">交卷</button></form>`,true);
  $('#year-test').onsubmit=e=>{
    e.preventDefault();
    const answers=new FormData(e.currentTarget);
    const wrong=picks.filter((n,i)=>answers.get('q'+i)!=='0');
    const score=8-wrong.length;
    studioSet('score-'+id,Math.max(score,+studioGet('score-'+id)));
    wrong.forEach(n=>studioSet('review-'+courseKey(s,n),'1'));
    if(view==='study'&&$('#year-term'))annualView(s,idx);
    show(heading,`<h3>本次 ${score} / 8　最佳 ${studioGet('score-'+id)} / 8</h3>
      ${wrong.length?'<p>回到周课重练：</p>':'<p>全部答对。接下来，试着把判断写进同期项目。</p>'}
      ${wrong.map(n=>{
        const [ask,right,,,why]=checkRow(s,n);
        return `<div class="source-tip"><b>${ask}</b><p>正解：${right}。${why}</p>${studyLink(courseRoute(s,n),'重练 W'+pad(n)+' · '+annualLessons[s][n-1][0])}</div>`;
      }).join('')}<button class="outline" ${act('termTest',id)}>再测一组</button>`,true);
  };
}

function classResults(kind,query){
  const matches=[];
  if(kind==='work'||(query&&kind==='all')){
    marketFiles.forEach((c,i)=>{
      if([c.brand,c.title,c.fact,c.analysis,c.deliverable,c.brief,cases[c.job].title].join(' ').toLowerCase().includes(query))
        matches.push(studyLink('market/'+i,`<small>${c.brand}</small>${c.title}`,'class-match'));
    });
  }
  if(query){
    for(const s of ['media','edu']){
      if(kind!=='all'&&kind!==(s==='media'?'c':'e'))continue;
      annualLessons[s].forEach((r,i)=>{
        if([r[0],r[1],r[2],r[8]].join(' ').toLowerCase().includes(query))
          matches.push(studyLink(courseRoute(s,i+1),`<small>${s==='media'?'传播学':'教育学'} W${pad(i+1)}</small>${r[0]}`,'class-match'));
      });
    }
  }
  return matches.length?`<div class="grid class-results">${matches.join('')}</div>`:'';
}

const marketGroup=job=>marketFiles.map((c,i)=>({...c,i})).filter(c=>c.job===job);
function marketView(requested){
  const i=[Number(requested),+studioGet('last-market')].find(x=>Number.isInteger(x)&&marketFiles[x])??0;
  idx=i;
  studioSet('last-market',i);
  const c=marketFiles[i],k=caseKey(i),group=marketGroup(c.job),step=group.findIndex(t=>t.i===i);
  const title=cases[c.job].title;
  const nav=marketFiles.map((item,j)=>`<a href="#study/market/${j}" ${i===j?'aria-current="step"':''}><small>${pad(j+1)}</small>${item.brand}${checkedIcon(caseKey(j))}</a>`).join('');
  const select=marketFiles.map((item,j)=>`<option value="${j}" ${i===j?'selected':''}>${pad(j+1)}　${item.brand}</option>`).join('');
  $('#studio-unit').innerHTML=`<div class="study-grid year-grid"><aside class="contents">
    <div class="directory row">${art(3)}<div><b>市场案例</b><p>${marketFiles.filter((_,j)=>doneStudy(caseKey(j))).length} / 12 已交付</p></div></div>
    <label class="compact-select">案例<select id="market-pick">${select}</select></label>
    <div class="directory-links">${nav}</div>
    <div class="year-actions row">${cases.map(({title},j)=>studyLink('market/'+marketFiles.findIndex(t=>t.job===j),title,j===c.job?'course-tag':'plain')).join('')}</div>
    </aside><article class="study-text">
    <div class="between"><span class="course-tag">W${pad(c.start)} 起　${c.brand}</span><button class="outline" ${act('fieldProject',c.job)}>${icon('Compass',16)}${title} · 实地项目</button></div>
    <h2>${c.title}</h2>
    <div class="case-reading"><h3>公开材料</h3><p>${c.fact}</p>${ext(c.url,c.source)}</div>
    <h3>拆开看</h3><p>${c.analysis}</p>
    ${quickCheck('market',i)}
    <div class="project-chain"><div class="between"><b>${title} · 作品进度 ${group.filter(v=>doneStudy(caseKey(v.i))).length}/4</b>
    <button class="plain" ${act('marketExport',c.job)}>${icon('FileDown',17)}导出项目稿</button></div>
    <div class="year-actions row">${group.map((t,j)=>studyLink('market/'+t.i,(doneStudy(caseKey(t.i))?'✓ ':'')+(j+1)+' '+t.deliverable,t.i===i?'course-tag':'plain')).join('')}</div></div>
    <h3>模拟委托 · ${c.deliverable}</h3><p>${c.brief}</p><details class="source-tip"><summary>客户背景与总目标</summary><p>${cases[c.job].brief}</p></details>
    ${step?`<details class="source-tip"><summary>上一份交付 · ${group[step-1].deliverable}</summary><p class="prior-draft">${esc(studioGet(caseKey(group[step-1].i))||'尚无草稿')}</p></details>`:''}
    ${noteArea(k,'项目稿','写下可直接交给客户或教研团队的内容。引用数据请标来源，模拟数据请注明。',6)}
    <div class="case-checks"><h4>交付前自查</h4>${c.checks.map((item,j)=>`<label><input type="checkbox" ${act('marketCheck',j)} ${studioGet(k+'check'+j)==='1'?'checked':''}>${item}</label>`).join('')}</div>
    <div class="between micro-foot"><button id="market-done" class="primary" ${act('marketDone')}></button>
      ${step<3?studyLink('market/'+group[step+1].i,'同项目下一份'+icon('ArrowRight',16)):studyLink('job/'+c.job,'进入职业实战')}
    </div>
    <details id="market-sample" class="source-tip"><summary>交付复盘 · 参考片段</summary><p>${c.sample}</p></details>
    <div class="year-actions row">${studyLink(courseRoute('media',c.start),'同期传播学')}${studyLink(courseRoute('edu',c.start),'同期教育学')}${studyLink('job/'+c.job,'模拟客户简报')}${i<11?studyLink('market/'+(i+1),'下一案例'+icon('ArrowRight',16)):''}</div>
    </article></div>`;
  $('#market-pick').onchange=e=>location.hash='study/market/'+e.target.value;
  $('#studio-unit').oninput=e=>{
    if(e.target.dataset.note!==k)return;
    studioSet(k,e.target.value);
    refreshMarket();
  };
  refreshMarket();
}
function refreshMarket(){
  const k=caseKey(idx),b=$('#market-done'),done=doneStudy(k);
  const checks=marketFiles[idx].checks;
  const todo=!exercisePassed('market',idx)?'先答对案例题':!studioGet(k).trim()?'请先写稿':checks.some((_,j)=>studioGet(k+'check'+j)!=='1')?'待完成自查':'';
  b.textContent=done?'已交付 · 修改':todo||'确认交付';
  b.disabled=!done&&!!todo;
  $('#market-sample').hidden=!done;
  document.querySelectorAll('[data-act=marketCheck],.year-grid textarea').forEach(el=>el.disabled=done);
}
function marketMarkdown(job){
  const project=cases[job];
  const parts=['# '+project.name,'模拟委托：'+project.brief,'以下市场案例为参考，练习项目不代表相关企业的实际委托。'];
  marketGroup(job).forEach((c,j)=>{
    const k=caseKey(c.i);
    parts.push(`## ${j+1}. ${c.deliverable}（${doneStudy(k)?'已交付':'草稿'}）`,
      `参考：[${c.brand} · ${c.source}](${c.url})`,c.fact,'任务：'+c.brief,'### 我的方案',studioGet(k)||'待填写',
      c.checks.map((item,m)=>`- [${studioGet(k+'check'+m)==='1'?'x':' '}] ${item}`).join('\n'));
  });
  return parts.join('\n\n');
}
// A field project uses the learner's evidence, separate from the commissioned practice briefs.
const fieldTasks=[
  ['一次真实的试驾招募测试','选择一款仍在售的车型，核对所在市场的具体配置。用同一张产品页做两版 15 秒分镜，只改变主卖点。','分别请目标用户看一版，先让对方复述，再看他能否在样稿上找到预约入口。单独记下误读和放弃的原因。','交一份带版本号的广告脚本、落地页文案和修改前后对照。没有真实到店记录时只写预约路径测试。','如果一版点击更多、复述却更不准确，你会保留哪版？还需要什么数据？'],
  ['一次真实工序的试点判断','选一段可引用的连续作业视频或经授权的现场记录，标出工件进入和离开的时间。按同一起止口径记录多个循环。','找出一次等待或人工接管，向工艺人员核实原因；无法核实时，把推测列入访谈提纲。不要用剪辑画面估算整班产量。','交工序图、原始计时表和一页试点建议。分列已观察、待核实、模拟费用，明确什么时候不值得采购。','若单次动作提速一倍，哪项现场限制还会让回收期不变？'],
  ['一次可以复讲的编程试教','选一个用 for 和 if 就能完成的检测任务，备好原题、临界值和一题新情境。用一个错误预测开场。','请一位自愿参与的初学者试做，记录首次作答、哪一步给了提示和撤掉帮助后的答案。区分同事走查与目标学员试教。','交前后两版教案、匿名作答片段和退出题评分标准。改一个环节后复试，说明变化有没有其他解释。','换一组数据孩子又做错了，你会改提示、改题目，还是重教概念？依据是什么？']
];
const fieldTitles=['项目对象、目标与交付链接','原始证据与反馈（匿名）','前后版本、结果与局限','答辩与下一步'];
const fieldKey=(job,i)=>`field-${job}-${i}`;
function fieldProject(id){
  const j=+id,[title,brief,observe,deliver,defend]=fieldTasks[j];
  const requirements=[brief,observe,deliver,defend];
  show(cases[j].title+' · 实地项目',`<div id="field-work">
    <h3>${title}</h3>
    ${requirements.map((r,i)=>`<p>${r}</p>${noteArea(fieldKey(j,i),fieldTitles[i],['对象、目标和可分享的作品链接…','日期、来源、样本、动作或原话。未验证请注明。','原来怎么做，改了什么，证据支持什么…','结论、限制和下一步验证…'][i],3)}`).join('')}
    <div class="between micro-foot"><span id="field-count"></span><button class="primary" ${act('fieldExport',id)}>${icon('FileDown',17)}导出作品集</button></div></div>`,true);
  const refresh=()=>{
    const count=fieldTitles.filter((_,i)=>studioGet(fieldKey(j,i)).trim()).length;
    $('#field-count').textContent=`实地记录 ${count}/4 · 案例稿 ${marketGroup(j).filter(c=>doneStudy(caseKey(c.i))).length}/4`;
  };
  $('#field-work').oninput=e=>{
    const key=e.target.dataset.note;
    if(key)studioSet(key,e.target.value);
    refresh();
  };
  refresh();
}
function fieldMarkdown(job){
  const [name,...tasks]=fieldTasks[job];
  const parts=['# '+name,'以下为个人实地记录。文末参考案例与模拟练习单列，不作为实测结果。'];
  fieldTitles.forEach((v,i)=>parts.push('## '+v,tasks[i],studioGet(fieldKey(job,i))||'待补充'));
  const drafts=cases[job].stages.map(([title],i)=>[title,studioGet('draft'+projectKey(job,i))]).filter(([,body])=>body.trim());
  if(drafts.length){
    parts.push('## 职业实战 · 模拟客户工作稿');
    drafts.forEach(([title,body])=>parts.push('### '+title,body));
  }
  parts.push('---',marketMarkdown(job));
  return parts.join('\n\n');
}
const annualActions={
  fieldProject,fieldExport:id=>downloadDraft(cases[id].title+'-作品集',fieldMarkdown(+id)),
  answerWeek:gradeWeek,
  retryWeek:()=>$('#weekly-check').outerHTML=quickCheck(unit,idx),
  yearPace:v=>{studioSet('pace-'+unit,v);annualView(unit,idx);},
  finishWeek:()=>{
    const k=courseKey(unit,idx);
    if(doneStudy(k))studioSet('pass-'+k,'');
    else if(exercisePassed(unit,idx))credit(k);
    annualView(unit,idx);
    $('#day-count').textContent=dailyCount();
  },
  termTest,
  marketCheck:(j,b)=>{studioSet(caseKey(idx)+'check'+j,b.checked?'1':'0');refreshMarket();},
  marketDone:()=>{
    const k=caseKey(idx),done=doneStudy(k);
    if(done){
      studioSet('pass-'+k,'');
      marketFiles[idx].checks.forEach((_,j)=>studioSet(k+'check'+j,'0'));
    }else credit(k);
    marketView(idx);
    $('#day-count').textContent=dailyCount();
    if(done)$('.year-grid textarea').focus();
    else{
      $('#market-sample').open=true;
      $('#market-sample').scrollIntoView({block:'nearest'});
    }
  },
  marketExport:id=>downloadDraft(cases[id].name+'-市场案例',marketMarkdown(+id))
};
