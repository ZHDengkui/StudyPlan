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
  const macFile=()=>location.protocol==='file:'&&/^Mac/.test(window.navigator?.platform||'')&&!(window.navigator.maxTouchPoints>1);
  const nativeStyles=[
    ['vox:2','VOICEVOX:四国めたん'],['vox:13','VOICEVOX:青山龍星'],
    ['vox:14','VOICEVOX:冥鳴ひまり'],['vox:8','VOICEVOX:春日部つむぎ']
  ];
  // File origins cannot start a process. launchd activates the local, fixed-catalog reader.
  async function nativeVoice(text,voice,rate,own){
    const speaker=voice?Number(voice.slice(4)):2;
    const name=nativeStyles.find(s=>s[0]==='vox:'+speaker)?.[1]||'VOICEVOX';
    controller=new AbortController();
    const signal=controller.signal;
    const status=setTimeout(()=>{if(own===generation)message(name+' · 正在合成…');},550);
    const timeout=setTimeout(()=>{if(own===generation)controller?.abort();},23000);
    try{
      const hash=await window.crypto.subtle.digest('SHA-256',new TextEncoder().encode(text));
      const id=Array.from(new Uint8Array(hash),n=>n.toString(16).padStart(2,'0')).join('');
      const response=await fetch('http://127.0.0.1:48621/v1/lesson',{
        method:'POST',mode:'cors',credentials:'omit',redirect:'error',signal,
        headers:{'Content-Type':'application/json'},body:JSON.stringify({id,speaker,rate})
      });
      if(!response.ok||!response.headers.get('content-type')?.startsWith('audio/wav'))throw Error('audio');
      const data=await response.blob();
      if(own!==generation)return;
      blob=URL.createObjectURL(data);
      message(name+' · '+rate+'×');
      play(blob,()=>systemRead(text,'',rate,own));
    }catch{
      if(own===generation){
        message('本机 VOICEVOX 未连接，改用系统日语音色。');
        return systemRead(text,'',rate,own);
      }
    }finally{
      clearTimeout(timeout);clearTimeout(status);
    }
  }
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
    text=text.replace(/。?\s*→\s*/g,'。');
    if(macFile()&&(!voice||nativeStyles.some(([key])=>key===voice)))return nativeVoice(text,voice,rate,own);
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
    return systemRead(text,voice,rate,own);
  }
  async function systemRead(text,voice,rate,own){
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
    const line=new SpeechSynthesisUtterance(text);
    line.voice=list.find(v=>'sys:'+v.voiceURI===voice)||list[0];
    line.lang='ja-JP';line.rate=rate;
    line.onerror=e=>{if(own===generation&&!['interrupted','canceled'].includes(e.error))message('朗读失败，请在语音设置中试听其他音色。');};
    synth.speak(line);
  }
  function options(){
    const select=$('#jp-voice');
    if(!select)return;
    const list=speakerList();
    const system=list.length?'系统 · '+list[0].name:'暂无系统日语音色';
    const values=[['',macFile()?'自动 · VOICEVOX:四国めたん':system],
      ...(macFile()?[...nativeStyles,['system',system]]:[]),
      ...list.map(v=>['sys:'+v.voiceURI,v.name+(v.localService?' · 本机':' · 联网')]),...styles];
    const saved=studioGet('voice');
    if(localPage()&&saved.startsWith('vox:')&&!values.some(v=>v[0]===saved))values.push([saved,studioGet('speaker')]);
    select.innerHTML=values.map(([key,label])=>`<option value="${esc(key)}" ${key===saved?'selected':''}>${esc(label)}</option>`).join('');
  }
  function settings(){
    show('日语朗读',`<div class="voice-tools">
      <label>整句音色<select id="jp-voice"></select></label>
      <label>语速<select id="jp-speed">${[0.7,0.85,0.95,1,1.15,1.3].map(v=>`<option ${v===(Number(studioGet('speed'))||1)?'selected':''} value="${v}">${v}×</option>`).join('')}</select></label>
      </div><div class="row voice-demo"><span lang="ja">来週の会議は、木曜日に変わりました。</span>
      <button class="primary" ${act('audition')}>${icon('Volume2')}试听</button>${tool('stopVoice','','停止朗读','Pause')}</div>
      <p id="voice-msg" role="status">${macFile()?'第一次合成需要几秒。单个假名仍用真人录音。':'整句使用设备提供的日语音色，单个假名使用真人录音。'}</p>
      ${/^Mac/.test(window.navigator?.platform||"")?`<div class="actions"><a href="https://support.apple.com/zh-cn/guide/mac-help/mchlp2290/27/mac/27" target="_blank" rel="noopener" class="plain">Mac 添加日语声音 ${icon('ArrowUpRight',16)}</a></div>`:''}
      ${macFile()?'<p class="voice-note">按需服务仅在配置过的 Mac 上可用。不可用时自动尝试系统朗读。</p>':localPage()?`<details class="source-tip"><summary>用本机 VOICEVOX 实时合成</summary>
      <p>启动 <a href="https://voicevox.hiroshiba.jp/" target="_blank" rel="noopener">VOICEVOX</a> 后连接本机 50021 端口。仅发送所选例句，不发送个人笔记。</p>
      <button class="outline" ${act('connectVox')}>连接并载入音色</button>
      </details>`:''}`);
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
