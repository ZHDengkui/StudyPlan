'use strict';
const audioLab = (() => {
  const base='http://127.0.0.1:50021';
  let generation=0, active, blob, controller, styles=[];
  const speakerList=()=> (window.speechSynthesis?.getVoices()||[])
    .filter(v=>/^ja\b/i.test(v.lang.replace('_','-')))
    .sort((a,b)=>quality(b)-quality(a));
  const quality=v=>Number(/premium|enhanced|natural|高品質|高音質|高級|增强|優質/i.test(v.name))*4+
    Number(v.localService)*2+Number(/Kyoko|Otoya/i.test(v.name));
  const localPage=()=>['127.0.0.1','localhost'].includes(location.hostname);
  function message(msg){
    const target=modal.open&&modal.querySelector('#voice-msg');
    if(target)target.textContent=msg;
    else toast(msg);
  }
  function stop(){
    generation++;
    controller?.abort();
    window.speechSynthesis?.cancel();
    active?.pause();
    if(blob)URL.revokeObjectURL(blob);
    active=blob=controller=null;
  }
  function play(url,fallback){
    const own=generation;
    active=new Audio(url);
    active.play().catch(()=>{
      if(own!==generation)return;
      if(fallback)fallback();
      else message('未能播放，请重新试听或更换音色。');
    });
  }
  async function request(path,init){
    const res=await fetch(base+path,{signal:controller.signal,...init});
    if(!res.ok)throw Error('voice');
    return res;
  }
  async function withEngine(fn){
    if(!localPage())return message('本机引擎需要从 localhost 打开网页。可先选系统语音。');
    const own=generation;
    controller=new AbortController();
    const timer=setTimeout(()=>{if(own===generation)controller?.abort();},15000);
    try{await fn(own);}
    catch{if(own===generation)message('本机引擎未响应，请启动 VOICEVOX 后重试，或切换到系统语音。');}
    finally{clearTimeout(timer);}
  }
  async function read(text){
    stop();
    $('#song-player')?.pause();
    const own=generation, voice=studioGet('voice'), rate=Number(studioGet('speed'))||1;
    if(/^vox:\d+$/.test(voice)&&localPage()){
      const param='?speaker='+voice.slice(4);
      return withEngine(async()=>{
        const query=await (await request('/audio_query'+param+'&text='+encodeURIComponent(text),{method:'POST'})).json();
        if(own!==generation)return;
        query.speedScale=rate;
        const data=await (await request('/synthesis'+param,{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(query)})).blob();
        if(own===generation){blob=URL.createObjectURL(data);play(blob);}
      });
    }
    const synth=window.speechSynthesis;
    if(!synth||!window.SpeechSynthesisUtterance)return message('此浏览器不支持朗读。五十音真人录音仍可用。');
    if(!synth.getVoices().length){
      await new Promise(resolve=>{
        const done=()=>{clearTimeout(timer);synth.removeEventListener('voiceschanged',done);resolve();};
        const timer=setTimeout(done,1200);
        synth.addEventListener('voiceschanged',done);
      });
    }
    if(own!==generation)return;
    const list=speakerList();
    if(!list.length)return message('未找到日语音色，请在系统设置里添加日语声音并刷新。');
    const line=new SpeechSynthesisUtterance(text.replace(/。?\s*→\s*/g,'。'));
    line.voice=list.find(v=>'sys:'+v.voiceURI===voice)||list[0];
    line.lang='ja-JP';line.rate=rate;
    line.onerror=e=>{if(own===generation&&!['interrupted','canceled'].includes(e.error))message('朗读失败，请在语音设置中试听其他音色。');};
    synth.speak(line);
  }
  function options(){
    const select=$('#jp-voice');
    if(!select)return;
    const list=speakerList();
    const values=[['',list.length?'自动 · '+list[0].name:'尚无日语音色'],...list.map(v=>['sys:'+v.voiceURI,v.name+(v.localService?' · 本机':' · 联网')]),...styles];
    const saved=studioGet('voice');
    if(localPage()&&saved.startsWith('vox:')&&!values.some(v=>v[0]===saved))values.push([saved,studioGet('speaker')]);
    select.innerHTML=values.map(([key,label])=>`<option value="${esc(key)}" ${key===saved?'selected':''}>${esc(label)}</option>`).join('');
  }
  function settings(){
    show('日语朗读',`<div class="voice-tools">
      <label>整句音色<select id="jp-voice"></select></label>
      <label>语速<select id="jp-speed">${[0.7,0.85,1,1.15,1.3].map(v=>`<option ${v===(Number(studioGet('speed'))||1)?'selected':''} value="${v}">${v}×</option>`).join('')}</select></label>
      </div><div class="row voice-demo"><span lang="ja">来週の会議は、木曜日に変わりました。</span>
      <button class="primary" ${act('audition')}>${icon('Volume2')}试听</button>${tool('stopVoice','','停止朗读','Pause')}</div>
      <p id="voice-msg" role="status">五十音使用单独的真人录音，不受这里的语速影响。</p>
      <div class="actions"><a href="https://support.apple.com/zh-cn/guide/mac-help/mchlp2290/27/mac/27" target="_blank" rel="noopener" class="plain">Mac 添加日语声音 ${icon('ArrowUpRight',16)}</a></div>
      <details class="source-tip"><summary>用本机 VOICEVOX 实时合成</summary>
      <p>启动 <a href="https://voicevox.hiroshiba.jp/" target="_blank" rel="noopener">VOICEVOX</a> 后连接本机 50021 端口。仅发送所选例句，不发送个人笔记。</p>
      ${localPage()?`<button class="outline" ${act('connectVox')}>连接并载入音色</button>`:'<p>双击文件或线上页面无法直连。可在项目目录执行以下命令，再打开 <a href="http://127.0.0.1:8621/" target="_blank" rel="noopener">本机版</a>（进度分开保存）。</p><code>python3 -m http.server 8621 --bind 127.0.0.1</code>'}
      </details>`);
    options();
    $('#jp-voice').onchange=e=>{
      stop();studioSet('voice',e.target.value);studioSet('speaker',e.target.selectedOptions[0].textContent);
      message('已切换音色。');
    };
    $('#jp-speed').onchange=e=>{stop();studioSet('speed',e.target.value);};
  }
  window.speechSynthesis?.addEventListener('voiceschanged',options);
  return {read,stop,settings,kana(key,letter){
    stop();
    play('assets/kana/'+key+'.wav',()=>read(letter));
  },connect(){
    stop();message('正在连接…');
    withEngine(async own=>{
      const list=await (await request('/speakers')).json();
      if(own!==generation)return;
      styles=list.flatMap(s=>s.styles.filter(t=>(!t.type||t.type==='talk')&&Number.isInteger(t.id)).map(t=>['vox:'+t.id,'VOICEVOX:'+s.name+' · '+t.name]));
      options();message('已载入 '+styles.length+' 种 VOICEVOX 音色，请在上方选择。');
    });
  }};
})();
