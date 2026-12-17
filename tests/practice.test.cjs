const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');

// Run the same non-module scripts as index.html, without a browser or network.
function load(){
  const node = {addEventListener(){}};
  const scope = vm.createContext({
    clearTimeout,document:{...node,querySelector:()=>node,querySelectorAll:()=>[]},window:node,location:{hash:''},
    localStorage:{getItem(){return null;},setItem(){}},setInterval(){},clearInterval(){}
  });
  for(const id of ['assets/icons','plan','guide','library','questions','lessons','practice','study-content','year-content','market-content','year','speech','study','app']){
    const file=path.resolve(__dirname,'..',id+'.js');
    vm.runInContext(fs.readFileSync(file,'utf8'),scope,{filename:file});
  }
  return expr=>vm.runInContext(expr,scope);
}

test('71 kana have local PCM audio and non-ambiguous choices, including short rows',()=>{
  const run=load();
  const keys=run('kanaBank.map(c=>c.key)');
  assert.equal(new Set(keys).size,71);
  for(const k of keys){
    const b=fs.readFileSync(path.resolve(__dirname,'../assets/kana',k+'.wav'));
    assert.equal(b.toString('ascii',0,4),'RIFF');
    assert.equal(b.readUInt32LE(24),24000);
    assert.equal(b.readUInt32LE(40),b.length-44);
    assert.ok(b.length>12000&&b.length<48044);
  }
  assert.ok(run(`kanaBank.every(k=>{
    kanaPart=Number(k.r>=11);pickRow=k.r;
    const choices=kanaChoices(k);
    return choices.includes(k)&&choices.length===4&&new Set(choices.map(c=>c.roman)).size===4;
  })`));
});

test('daily materials resolve to working internal topics and have complete checks',()=>{
  const run=load();
  assert.ok(run('songs.length===songStudy.length&&songs.every((s,i)=>s[4]&&links["s"+(i+1)]&&songStudy[i].length===4)'));
  assert.ok(run('listening.length===10&&listening.every((v,i)=>v[2][v[3]]&&v[4]&&(i<4||v[5]))'));
  assert.ok(run(`Object.values(primers).every(p=>resources[p.course]&&p.chapters.length===6&&p.chapters.every(c=>
    lessons[c.topic]&&c.opts[c.ok]&&c.model&&c.why&&(links[c.ref]||c.ref.startsWith('https:'))))`));
  assert.ok(run('cases.length===3&&cases.every(c=>resources[c.ref]&&c.stages.length===4&&c.stages.every(t=>t.length===6&&t[3].split("|").length===3))'));
  assert.ok(run('weeks.every((w,i)=>w.tasks.every((_,j)=>dailyTaskLink(i,j,getMaterials(i,j)).includes("#study/")))'));
  assert.ok(run("studioSet('draftjob1-2','<draft>');validState(JSON.parse(JSON.stringify(state)))"));
  assert.ok(run("!validState({...state,studio:{speed:'fast'}})&&!validState({...state,studio:{bad:[]}})"));
});

test('stable exam IDs, 45 pairs, week links and reference materials',()=>{
  const run=load();
  assert.equal(run('examItems.length'),90);
  assert.equal(run('bank.length'),180);
  assert.equal(run('new Set(bank.map(q=>q[0])).size'),180);
  assert.ok(run('focusTopics.length===weeks.length && weeks.every((_,w)=>[0,1,2].every(s=>Math.floor(focusTopic(w,s)/5)===s))'));
  assert.ok(run(`lessons.every((item,k)=>resources[item.res] && assignmentVariants[k] && item.steps.length===3 &&
    item.steps.every((step,lv)=>{
      const [a,b]=pair(k,lv);
      return !isFill(a)&&isFill(b)&&new Set(bank[a].slice(1,4)).size===3&&
        recallAnswer(b,bank[b][1])===0&&recallAnswer(b,'')===1&&qsubject(a)===Math.floor(k/5);
    }))`));
  assert.equal(run("recallAnswer(pair(2,2)[1],'１４：１０')"),0);
  assert.equal(run("recallAnswer(pair(2,2)[1],'14:20')"),1);
});

test('study settings survive backup, and solutions and sentence playback use valid items',()=>{
  const run=load();
  for(const speed of ['0.7','0.85','0.95','1','1.15','1.3']){
    assert.ok(run(`studioSet('speed','${speed}');studioSet('voice','vox:13');validState(JSON.parse(JSON.stringify(state)))`));
  }
  assert.ok(run('cases.every((c,i)=>c.stages.every((_,j)=>projectSolutions[i][j].length>30))'));
  assert.ok(run("!cases[0].stages[3][3].includes('98')&&!cases[1].stages[2][3].includes('2%')"));
  assert.equal(run("questionSentence(0)"),"先生がくれた本です");
  assert.equal(run("questionSentence(30)"),"");
  assert.ok(run("dailyTaskLink(0,0,getMaterials(0,0)).includes('study/listen/0')"));
});

test('daily quiz respects each subject level, excludes timed items and repeats no IDs',()=>{
  const run=load();
  run('state.levels=[0,2,1]');
  for(let n=0;n<100;n++){
    const ids=run('drawQuestions()');
    assert.equal(new Set(ids).size,5);
    assert.equal(run(`new Set([${ids}].map(qsubject)).size`),3);
    assert.ok(run(`[${ids}].every(id=>id>=90&&levelOf(id)===level(qsubject(id)))`));
  }
});

test('old backups load; hints, early repeats and missed reviews do not inflate success',()=>{
  const run=load();
  assert.ok(run(`validState({done:{},stars:[],notes:{},wrong:[0],history:[
    {date:'2026-12-17',ids:[0],type:'daily',title:'old',answers:[1],options:[[1,0,2]],at:0,deadline:0}
  ],active:null})`));
  const add=(date,answer,hint=false)=>run(`state.history.unshift({date:'2027-01-${date}',ids:[91],answers:[${answer}],hints:[${hint}]})`);
  add('01',1); add('01',0,true);
  assert.equal(run('reviewPlan()[0].stage'),-1);
  add('01',0); add('01',0);
  assert.equal(run('reviewPlan()[0].due'),'2027-01-02');
  add('02',0);
  assert.equal(run('reviewPlan()[0].due'),'2027-01-05');
  add('05',0);
  assert.equal(run('reviewPlan()[0].due'),'2027-01-12');
  add('12',0);
  assert.equal(run('reviewPlan().length'),0);
  add('13',null); add('13',0); add('14',1);
  assert.equal(run('reviewPlan()[0].stage'),-1);
});

test('104 weekly classes line up with tasks, resources and graded prompts',()=>{
  const run=load();
  for(const s of ['media','edu']){
    assert.ok(run(`(()=>{
      const s="${s}",subject=s==='media'?1:2,lessons=annualLessons[s];
      return lessons.length===52 && new Set(lessons.map(v=>v[3])).size===52 &&
        lessons.every((r,i)=>r.length===9 && r.every(t=>typeof t==='string'&&t.trim()) &&
          new Set(r.slice(4,7)).size===3 && checkRow(s,i+1).length===5 &&
          getMaterials(i+3,subject).every(id=>resources[id]) &&
          dailyTaskLink(i+3,subject,[]).includes(courseRoute(s,i+1)+'"')) &&
        annualUnits[s].length===12 && annualUnits[s].every(u=>resources[u[3]]);
    })()`));
  }
  assert.ok(run(`studioSet('pace-media','0');courseLevel('media')===0&&courseLevel('edu')===1`));
  assert.ok(run(`studioSet(courseKey('media',1),'周课');studioSet('essaymedia0','旧稿');credit(courseKey('media',1));
    !state.done['3-1']&&studioGet('essaymedia0')==='旧稿'&&validState(JSON.parse(JSON.stringify(state)))`));
});

test('each cumulative test covers the current units, avoids duplicates and excludes future lessons',()=>{
  const run=load();
  assert.ok(run(`Array.from({length:100},(_,i)=>i%4).every(q=>{
    const rows=termDraw(q),start=q*13;
    return rows.length===8&&new Set(rows).size===8&&rows.every(n=>n>0&&n<=start+12)&&
      rows.filter(n=>n<=start).length===(q?2:0)&&
      [0,4,8].every(d=>rows.filter(n=>n>start+d&&n<=start+d+4).length>=2);
  })`));
});

test('market sources, schedule and three independent project portfolios',()=>{
  const run=load();
  assert.ok(run(`marketFiles.length===12&&marketFiles.every((c,i)=>caseAt(c.start)===i&&
    c.url.startsWith('https://')&&c.source&&c.fact&&c.analysis&&c.quiz.length===5&&
    c.checks.length===3&&c.sample&&c.deliverable&&c.brief&&
    (!i||c.start>marketFiles[i-1].start))`));
  assert.ok(run(`Array.from({length:52},(_,i)=>caseAt(i+1)).every(i=>i>=0&&i<12)`));
  assert.ok(run(`marketFiles.forEach((c,i)=>studioSet(caseKey(i),'Draft-'+i+'!'));
    cases.every((c,j)=>{
      studioSet(fieldKey(j,1),'现场'+j);
      studioSet('draft'+projectKey(j,2),'模拟'+j);
      const text=fieldMarkdown(j);
      return marketGroup(j).length===4 && text.includes('现场'+j)&&text.includes('模拟'+j)&&
        marketFiles.every((m,i)=>text.includes('Draft-'+i+'!')===(m.job===j));
    })&&validState(JSON.parse(JSON.stringify(state)))`));
});

test('shadowing settings default to 0.95, respect previous choices and reject invalid imports',()=>{
  const run=load();
  assert.ok(run(`audioLab.voiceControls().includes('value="0.95" selected')`));
  assert.ok(run(`studioSet('speed','1');studioSet('reps','3');studioSet('gap','2');
    audioLab.voiceControls().includes('value="1" selected')&&validState(JSON.parse(JSON.stringify(state)))`));
  assert.ok(run(`!validStudio({reps:'9'})&&!validStudio({gap:'0'})&&!validStudio({'score-media2':'<bad>'})`));
});
