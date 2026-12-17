const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const path = require('node:path');

// Run the same non-module scripts as index.html, without a browser or network.
function load(){
  const node = {addEventListener(){}};
  const scope = vm.createContext({
    document:{...node,querySelector:()=>node},window:node,location:{hash:''},
    localStorage:{getItem(){return null;},setItem(){}},setInterval(){}
  });
  for(const id of ['assets/icons','plan','guide','library','questions','lessons','practice','app']){
    const file=path.resolve(__dirname,'..',id+'.js');
    vm.runInContext(fs.readFileSync(file,'utf8'),scope,{filename:file});
  }
  return expr=>vm.runInContext(expr,scope);
}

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
