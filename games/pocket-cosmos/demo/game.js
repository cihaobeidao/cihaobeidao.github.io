'use strict'
const byId=id=>document.getElementById(id),root=byId('game'),popup=byId('popup')
const glyphs={
 sound:'M3 9h4l5-5v16l-5-5H3z M16 8q4 4 0 8 M19 5q7 7 0 14',silent:'M3 9h4l5-5v16l-5-5H3z M16 9l6 6m0-6-6 6',
 full:'M3 9V3h6m6 0h6v6m0 6v6h-6m-6 0H3v-6',
 back:'M20 12H4m7 7-7-7 7-7',close:'M5 5l14 14M5 19 19 5',
 book:'M12 6Q7 2 2 5v14q5-3 10 1 5-4 10-1V5q-5-3-10 1v14',
 cards:'M5 18 2 5l5-1M19 18l3-13-5-1M8 3h8v18H8zM12 9l2 3-2 3-2-3z',
 table:'M2 7l10-5 10 5v10l-10 5-10-5zM2 7l10 5 10-5m-10 5v10m-4-7 1 .5m7 0 1-.5M11 7h2',
 sword:'M3 3l4 1 12 12-3 3L4 7zM14 20l6-6m-2 4 4 4M15 8l4-4 3-1-1 4-4 4M8 14l-6 7m2-7 6 6',
 arrow:'M2 12h19m-7-7 7 7-7 7',clock:'M3 12a9 9 0 1 0 9-9 9 9 0 0 0-9 9M12 6v6l4 2',
 home:'M2 11l10-9 10 9M5 10v11h5v-7h4v7h5V10',speed:'M3 5l9 7-9 7zM12 5l9 7-9 7z',
 pile:'M2 8l10-5 10 5-10 5zM2 12l10 5 10-5M2 16l10 5 10-5',eye:'M1 12Q12-4 23 12 12 28 1 12M8 12a4 4 0 1 1 8 0 4 4 0 1 1-8 0',
 star:'M12 1l2.7 8.3L23 12l-8.3 2.7L12 23l-2.7-8.3L1 12l8.3-2.7z'
}
const icon=id=>'<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+glyphs[id]+'"/></svg>'
const button=(op,label,css='',v='',disable=false)=>'<button data-op="'+op+'" data-v="'+v+'" class="'+css+'" '+(disable?'disabled':'')+'>'+label+'</button>'
const circle=(op,title,key=op)=>'<button class="circle" data-op="'+op+'" aria-label="'+title+'" title="'+title+'">'+icon(key)+'</button>'
const escapeText=x=>String(x).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;')
const C=CARDS,cn=id=>C[id].name,art=(id,lazy=false)=>'<img decoding="async" '+(lazy?'loading="lazy" ':'')+'src="'+C[id].image+'" alt="'+cn(id)+'">'
const saveKey='elio-duel-14',prefs='elio-controls',styles=['各展所长','凑组合','扩编','干扰']
function loadLocal(key){try{return JSON.parse(localStorage.getItem(key))}catch{return null}}
let saved=loadLocal(saveKey),settings=loadLocal(prefs)||{sound:true,speed:1},ctx
let scene,s,job,question,view,selected,marked=[],timer,toast,config={n:2,style:0,pool:'packs'},filter='',tab='全部',lastMove
function storeLocal(key,obj){try{localStorage.setItem(key,JSON.stringify(obj))}catch{note('浏览器未允许保存，本次进度仅在当前页面有效')}}
function note(t){byId('notice').textContent=t;clearTimeout(toast);toast=setTimeout(()=>byId('notice').textContent='',2700)}
function clickSound(strong=false){
 if(!settings.sound||!window.AudioContext)return
 try{
  ctx??=new AudioContext()
  const o=ctx.createOscillator(),gain=ctx.createGain(),t=ctx.currentTime
  o.frequency.setValueAtTime(strong?630:900,t);o.frequency.exponentialRampToValueAtTime(strong?980:500,t+.065)
  gain.gain.setValueAtTime(.035,t);gain.gain.exponentialRampToValueAtTime(.0001,t+.14)
  o.connect(gain).connect(ctx.destination);o.start();o.stop(t+.15)
 }catch{}
}
byId('stars').innerHTML=Array.from({length:65},(_,i)=>'<i style="left:'+(i*61.803%100)+'%;top:'+(i*i*8.23%100)+'%;animation-delay:-'+(i%9)+'s"></i>').join('')
function controls(){return circle('sound',settings.sound?'关闭音效':'开启音效',settings.sound?'sound':'silent')+circle('full','切换全屏')}
function switchTo(next){scene=next;document.body.dataset.scene=next;clearTimeout(timer);popup.close();window.scrollTo(0,0)}
function heading(title,sub){return '<div class="caption"><small>'+sub+'</small><h2>'+title+'</h2></div>'}
function home(){
 switchTo('home')
 const can=saved?.s?.phase&&saved.s.phase!=='end'
 root.innerHTML=`<div class="utilities">${controls()}</div>
 <div class="wordmark">
 <h1>指尖寰宇</h1>
 <div class="en">P O C K E T　 C O S M O S</div>
 <svg viewBox="0 0 480 200" class="orbit" aria-hidden="true"><ellipse cx="240" cy="100" rx="245" ry="55" transform="rotate(-16 240 100)" fill="none" stroke-width="1"/><path fill="currentColor" stroke="none" d="M413 3L417 23 439 28 417 32 413 53 409 32 387 28 409 23Z"/></svg>
 </div>
 <div class="launch">
 ${button(can?'resume':'setup','<span>✦</span>'+(can?'继续对局':'人机对战')+'<span>✦</span>','primary launchBtn')}
 <div class="shortcuts">
 ${can?button('setup',icon('sword')+'新对局'):''}
 <a href="desk.html">${icon('table')}同桌试玩</a>
 ${button('library',icon('cards')+'卡牌图鉴')}
 ${button('rules',icon('book')+'游戏规则')}
 </div></div>
 <footer>${button('credits','非商业同人作品 · 素材来源','credits-button')}</footer>`
}
const seed=()=>crypto.getRandomValues(new Uint32Array(1))[0]%1000000
function configure(reset=false){
 switchTo('setup')
 if(reset)config.seed=seed()
 const {n,style,pool}=config
 const packs=pool==='packs'?randomPacks(n,config.seed):null
 const gods=godsFor(packs)
 const group=(label,key,values)=>'<div class="option"><h3>'+label+'</h3><div class="row">'+values.map(([v,title])=>button(key,title,config[key]===v?'chosen':'',v)).join('')+'</div></div>'
 root.innerHTML=`<section class="setup glass">
 <div class="flex">${heading('人机对战','MATCH SETUP')}${circle('home','返回主界面','close')}</div>
 ${group('对局人数','n',[[2,'双人'],[3,'三人'],[4,'四人']])}
 <p>你与 ${n-1} 名电脑对战　·　每人 ${normalLimit(n)} 回合　·　编队上限 ${baseCapacity({n})} 人</p>
 ${group('电脑打法','style',styles.map((v,i)=>[i,v]))}
 ${group('组牌方式','pool',[['packs','阵营组局'],['all','全部 96 张']])}
 <div class="roster">${packs?'<div class="flex"><small>本局 '+poolFor(packs).length+' 张主牌</small>'+button('reroll','↻　换一组','link')+'</div>'+packNames(packs):'全部主牌共同洗混，所有阵营均可登场。'}</div>
 ${button('pantheon',icon('star')+'星神共鸣 <b>'+(config.patron?'公开认领':'关闭')+'</b><small>'+gods.length+' 位可选　›</small>','patron-setting')}
 <div class="flex"><p>起手 5 张 · 调度一次 · 随机先手</p>${button('start','开始对战 '+icon('arrow'),'primary')}</div>
 </section>`
}
function show(title,body,cls='',back=false){
 if(!back)previous=null
 clearTimeout(timer);popup.className=cls
 popup.innerHTML='<header class="flex">'+(back?circle('back','返回'):'')+'<h2>'+title+'</h2>'+circle('close','关闭')+'</header><div class="inside">'+body+'</div>'
 popup.scrollTop=0
 if(!popup.open)popup.showModal()
}
let previous=null
function choosePatron(){
 const packs=config.pool==='packs'?randomPacks(config.n,config.seed):null
 const source=i=>(packs?[0,...packs]:PACKS.map((_,k)=>k)).map(k=>PACKS[k]).filter(p=>p.gods.includes(i)).map(p=>p.key+' '+p.name).join(' / ')
 const pick=(id,label)=>button('patron',label,!!config.patron===!!id?'chosen':'',id)
 show('星神共鸣','<div class="row">'+pick(0,'关闭星神')+pick(1,'公开认领')+'</div><p>下列星神开局全部亮出。花一个行动认领一位，先到先得，本局不能更换。也可以不领。共鸣达到 +4 时，寻访五选一。只剩一人行动时固定二选一。</p><div class="patron-list">'+
 godsFor(packs).map(i=>'<div class="patron-card">'+art(i,true)+'<span><b>'+cn(i)+' · '+C[i].path+'</b><small>'+source(i)+'</small>'+C[i].skills[0].slice(3)+'</span></div>').join('')+'</div>','wide')
}
function offerGod(id){
 const p=s.players[0]
 const can=s.turn===0&&!job&&s.phase==='action'&&!p.god&&!p.passes&&availableGods(s).includes(id)
 show(cn(id)+' · '+C[id].path,'<div class="patron-info">'+art(id)+'<div><p>'+C[id].skills[0]+'</p><p>'+godPrompt(s,p,id)+'</p>'+(can?button('claim','认领 · 消耗 1 次行动','primary',id):'')+'</div></div>')
}
function showPatron(k){
 const q=view.players[k],i=q.god,points=resonance(view,q)
 show(q.title+' · '+cn(i),' <div class="patron-info">'+art(i)+'<div><b>'+C[i].path+'　共鸣 +'+points+' / 6</b><p>'+C[i].skills[0].slice(3)+'</p><p>'+(q.passes?'已跳过':searchLabel(view,q))+'。只剩一人行动时固定二选一。共鸣已计入编队总战力，随场面变化。</p></div></div>')
}
function preview(i){
 previous=popup.open?{html:popup.innerHTML,cls:popup.className,scroll:popup.scrollTop,query:popup.querySelector(".discard-query")?.value,parent:previous}:null
 show(cn(i),markDetails(scene==='play'||scene==='result'?view:null,i,true)+art(i),'zoom',!!previous)
}
function gallery(ids){return '<div class="gallery">'+ids.map(i=>button('zoom',art(i,true),'mini',i)).join('')+'</div>'}
function library(){
 filter='';tab='全部'
 show('卡牌图鉴','<div class="filters"><input type="search" id="filter" placeholder="搜索角色、命途、阵营或技能" autocomplete="off"><select id="category" aria-label="卡牌类型">'+['全部','角色','星神','衍生物'].map(v=>'<option>'+v+'</option>').join('')+'</select></div><div id="list"></div>','wide')
 listCards()
}
function listCards(){
 const ids=C.slice(1).filter(c=>(tab==='全部'||c.kind===tab)&&[c.name,c.path,c.element,...c.tags,...c.skills].join(' ').toLowerCase().includes(filter.toLowerCase())).map(c=>c.id)
 byId('list').innerHTML='<p>'+ids.length+' 张卡牌</p>'+gallery(ids)
}
function rules(){
 const blocks=RULES.split('## ').slice(1).map(b=>{const [t,...lines]=b.trim().split('\n');return '<details><summary>'+t+'</summary>'+lines.filter(Boolean).map(l=>ruleLine(l,escapeText)).join('')+'</details>'})
 show('游戏规则 · 1.4','<article><strong>收集队员，在终局取得最高战力，或集齐同行阵容直接获胜。</strong><p>起手 5 张，可一次换掉任意数量的牌，也可以全部保留。所有人补足 5 张后，将换出的牌混洗组成公共弃牌堆。每回合选择入场、寻访、接应、认领星神或跳过。只有从手牌打出才发动战技。跳过会让手牌补满空位，并结束你在本局的行动。</p><p>拖手牌到自己的编队可入场。拖主牌堆到手牌可寻访，拖弃牌堆顶到自己的编队可接应。拖出高亮区松开或按 Esc 取消。</p><p>角色修订版新增独立的衣匠。「连携」提示两名搭档在场，实际收益仍按卡面时机结算。</p><p>启用星神时，开局公开本局全部星神。每人可花一次行动认领一位，不能更换。寻访通常四选一，共鸣达到 +4 时五选一。只剩你行动时固定二选一，不足时全看，仍需弃一张。轮抽仅供实体桌或 TTS 手动结算。</p>'+blocks.splice(5,1).join('')+blocks.join('')+'</article>')
}
function save(){
 saved={s,job,marked,selected,config,unifiedRecruit:true}
 storeLocal(saveKey,saved)
}
function start(){
 switchTo('play')
 const {n,pool,style}=config
 s=Duel.create(n,config.seed,pool==='packs'?randomPacks(n,config.seed):null,style,config.patron)
 job=null;selected=s.players[0].hand[0];marked=[];lastMove=0;save();update()
}
function resume(){
 switchTo('play');({s,job,marked,selected}=saved);config=saved.config||config;lastMove=s.step
 if(s.phase==='draft'&&!s.mulligans){
  s=Duel.create(s.n,s.seed,s.packs,config.style,s.gods)
  job=null;marked=[];selected=s.players[0].hand[0]
  note('开局规则已更新，已按原种子重新发放 5 张起手牌')
 }
 const legacy=!s.addedElements
 if(job&&!saved.unifiedRecruit&&job.cmd[0]==='play'&&[85,106].includes(job.cmd[1])){
  job.answers=[]
  note('开拓者战技已更新，请重新选择检索目标')
 }
 s.addedElements??={}
 s.players.forEach((p,i)=>p.seat=i)
 if((upgradeSupply(s)||legacy)&&job){
  job=null
  note('角色技能已更新，本次未结算的行动请重新选择')
 }
 update()
}
let animationUntil=0
function schedule(){
 clearTimeout(timer)
 if(scene!=='play'||popup.open||question||s.phase==='end'||s.turn===0)return
 timer=setTimeout(()=>{
  if(document.hidden){schedule();return}
  play(Duel.decide(s))
 },Math.max(settings.speed===1?1050:300,animationUntil-performance.now()))
}
function play(cmd){job={cmd,answers:[]};update()}
function retractPlay(back=false){
 if(!job||!question?.retract||s.turn!==0||job.cmd[0]!=='play')return
 selected=job.cmd[1]
 if(back&&job.answers.length)job.answers.pop()
 else job=null
 update()
 if(!job)note('已撤回出牌，仍是你的回合')
}
function cancelChoice(){
 if(!question||popup.open||scene!=='play')return
 if(question.retract)return retractPlay()
 if(question.optional&&question.context!==44){
  job.answers.push(null);return update()
 }
 note('这一步需要完成选择')
}
window.addEventListener('keydown',e=>{
 if(e.key!=='Escape'||e.repeat||popup.open||!question||scene!=='play'||document.body.classList.contains('card-dragging'))return
 e.preventDefault();cancelChoice()
},true)
root.addEventListener('contextmenu',e=>{
 if(!e.target.closest('.veil')||popup.open||e.pointerType==='touch')return
 e.preventDefault();cancelChoice()
})
root.addEventListener('click',e=>{
 if(e.target.matches('.veil')&&question?.retract)retractPlay()
})
function update(){
 animationUntil=0
 const before=s,cmd=job?.cmd
 question=null;view=s
 if(job){
  const r=Duel.run(s,job.cmd,job.answers)
  view=r.state
  if(r.question)question=r.question
  else{
   s=view;job=null
   if(s.step!==lastMove&&s.turn===0&&s.phase==='action'){clickSound(true);lastMove=s.step}
  }
 }
 // All players commit before the replacement hands are dealt.
 while(!job&&s.phase==='draft'&&s.turn!==0)s=Duel.run(s,Duel.decide(s),[],-1).state
 if(!job)view=s
 if(!selected||!view.players[0].hand.includes(selected))selected=view.players[0].hand[0]||view.players[0].team.at(-1)
 if(s.phase==='end'&&!job)results()
 else render()
 if(cmd&&!job&&cmd[0]!=='draft')showEffects(before,s,cmd)
 save()
 schedule()
}
function topbar(){
 return '<div class="toolbar flex"><div>'+circle('home','保存并返回主界面')+'<b>指尖寰宇</b></div>'+Piles.bar(view)+'<div>'+circle('log','对局记录','clock')+circle('rules','规则','book')+button('speed',icon('speed')+settings.speed+'×','quiet')+controls()+'</div></div>'
}
function crewProgress(){
 const p=view.players[0],t=p.team,heroes=trailblazers.filter(id=>live(view,p,id))
 if(!heroes.length)return ''
 function slots(i){
  const guests=t.filter(x=>x!==i&&tag(x,C[i].tags[1],view))
  const trials=[null,...guests].map(g=>[...trainSeats.map(group=>group.some(x=>x!==g&&t.includes(x))),!!g])
  return trials.sort((a,b)=>b.filter(Boolean).length-a.filter(Boolean).length)[0]
 }
 const id=heroes.sort((a,b)=>slots(b).filter(Boolean).length-slots(a).filter(Boolean).length)[0]
 const ok=slots(id)
 return '<div class="crew"><b>同行　'+(1+ok.filter(Boolean).length)+' / 5</b>'+['丹恒','三月七','姬子或瓦尔特',C[id].tags[1]].map((n,i)=>'<span class="'+(ok[i]?'ok':'')+'">'+(ok[i]?'✓ ':'◇ ')+n+'</span>').join('')+'</div>'
}
function details(i){
 if(!i)return ''
 const owner=view.players.find(p=>p.team.includes(i)),current=owner?score(view,owner).values[i]:null
 const pair=owner&&bond(view,owner,i)
 const link=pair?'<p class="bloom">✦ '+pair+'</p>':''
 return crewProgress()+'<div class="bigcard">'+button('zoom',art(i),'mini',i)+'</div><div class="cardtext"><h3>'+cn(i)+(owner?'　<em>'+current+' 战力</em>':'')+'</h3>'+markDetails(view,i)+link+'<small>'+[...pathsOf(view,i),C[i].element,...C[i].tags].filter(Boolean).join(' · ')+'</small>'+C[i].skills.map(t=>'<p>'+t+'</p>').join('')+'</div>'
}
function handcard(i){
 return button('pick',art(i),'handcard',i)
}
// A public play can be inspected even if the card left the board during resolution.
// Keep it separate from the hand selection used by the play button.
let recentPlay=null,detailFrame=0
function opponentDetails({actor,played}){
 const card=C[played],skills=card.skills.filter(t=>t.startsWith('战技'))
 const caption='<h3><span>'+view.players[actor].title+(question?' 正在打出':' 刚打出')+'</span>'+card.name+'</h3>'
 const text=skills.length?skills:card.skills
 return '<div class="bigcard">'+button('zoom',art(played),'mini',played)+'</div><div class="opponent-skill">'+caption+
  (skills.length?'':'<small>无战技</small>')+text.map(t=>'<p>'+escapeText(t).replace(/^([^：]+)：/,'<b>$1</b>')+'</p>').join('')+'</div>'
}
function showDetail(id){
 cancelAnimationFrame(detailFrame)
 const pane=byId('detail')
 if(!pane||+pane.dataset.card===id)return
 const opponent=!!recentPlay&&recentPlay.played===id
 pane.classList.toggle('opponent-play',opponent)
 pane.innerHTML=opponent?opponentDetails(recentPlay):details(id)
 pane.dataset.card=id||''
 pane.scrollTop=0
}
function queueDetail(id){
 cancelAnimationFrame(detailFrame)
 detailFrame=requestAnimationFrame(()=>showDetail(id))
}
function syncSelection(){
 for(const card of root.querySelectorAll('.handcard')){
  const i=+card.dataset.v,discard=marked.includes(i),active=!discard&&selected===i
  card.classList.toggle('active',active)
  card.classList.toggle('marked',discard)
  card.setAttribute('aria-pressed',String(s.phase==='draft'?discard:active))
 }
 const confirm=root.querySelector('[data-op=draft]')
 if(confirm){
  byId('discardCount').textContent=marked.length
  confirm.querySelector('span').textContent=marked.length?'确认换 '+marked.length+' 张':'全部保留'
  byId('toggleAll').textContent=marked.length===5?'全部取消':'全部选中'
 }
 showDetail(recentPlay?.played||selected)
}
function seat(q,k,winner=false){
 const sc=score(view,q),cap=capacity(view,q),own=k===0
 const patron=q.god?button('blessing','✦ '+cn(q.god)+' +'+sc.resonance,'resonance'+(sc.resonance>=4?' lit':''),k):''
 const pieces=q.team.map(i=>{
  const marks=bond(view,q,i)?'连携':''
  return button('zoom',art(i)+markBadge(view,i)+'<b>'+sc.values[i]+'</b><span>'+cn(i)+'</span>'+(marks?'<u>'+marks+'</u>':''),'piece',i)
 }).join('')+Array.from({length:Math.max(0,cap-q.team.length)},()=>'<div class="slot">✧</div>').join('')
 return `<section data-seat="${k}" class="seat ${own?'mine':''} ${winner?'winner':scene==='play'&&view.turn===k&&!q.passes?'playing':''}">
 <div class="seatTitle"><h3>${q.title}${patron?(winner?' ✦':q.passes?' · 停':''):''}</h3>${patron||'<small>'+(winner?'✦ 获胜':q.passes?'已跳过':own?'我的编队':'电脑 · '+styles[q.style])+'</small>'}<strong>${sc.total}<small> 战力</small></strong>
 <small>手牌 ${q.hand.length}　编队 ${q.team.length}/${cap}</small></div>
 <div class="team" style="--cap:${Math.max(q.team.length,cap)}">${pieces}</div></section>`
}
function bindTableDrag(){
 const find=selector=>root.querySelector(selector)
 const bin=find('.bin-count')
 if(question){
  const pad=find('.drop-pad')
  const pile=question.destination==='pile'?bin:question.destination==='bottom'?find('.stock-count'):null
  if(pad)for(const card of root.querySelectorAll('.candidate [data-op=answer]')){
   CardDrag.bind(card,[pad,pile],pad.dataset.action,()=>card.click())
  }
  return
 }
 if(job||s.turn!==0)return
 if(s.phase==='draft'){
  for(const card of root.querySelectorAll('.draft .handcard')){
   CardDrag.bind(card,[bin,find('.draft .flex')],'标记换出',()=>card.click())
  }
  return
 }
 if(s.phase!=='action')return
 const team=find('.arena .mine')
 for(const card of root.querySelectorAll('.arena .handcard')){
  const id=+card.dataset.v
  CardDrag.bind(card,[team,find('[data-op=play]')],'入场',()=>{
   selected=id;clickSound();play(['play',id])
  })
 }
 const draw=find('[data-op=draw]:enabled'),take=find('[data-op=take]:enabled')
 if(draw)CardDrag.bind(find('.stock-count'),[find('.arena .hand'),draw],'寻访',()=>draw.click())
 if(take)CardDrag.bind(bin,[team,take],'接应',()=>take.click())
}
// Render the same public frame live and from the action history. A replay
// needs no simulation, target selection or hidden information.
function actionFrame(record,review=false){
 const {kind,lead,from,to,details,rows}=record.visual
 const label={play:'打出',draw:'寻访',take:'接应',claim:'认领星神',pass:'跳过'}[kind]
 const actor=escapeText(s.players[record.actor].title)
 const title=lead?cn(lead):kind==='pass'?'结束行动':'主牌堆'
 const face=lead?art(lead):'<span class="action-back">'+icon(kind==='pass'?'speed':'cards')+'</span>'
 const rendered=review?rows:rows.slice(0,3)
 const portraits=rendered.map(({id,seat,text,tone},i)=>{
  const owner=seat!=null?escapeText(s.players[seat].title)+' · ':''
  const content=art(id)+'<span><small>'+owner+cn(id)+'</small><b>'+escapeText(text)+'</b></span>'
  return '<div class="action-hit '+tone+'" style="--i:'+i+'">'+(review?button('inspect',content,'mini',id):content)+'</div>'
 }).join('')
 const more=rows.length-rendered.length
 const scoreLine='<div class="action-score">编队战力 <span>'+from+'</span> → <b>'+to+'</b></div>'
 return '<div class="action-frame'+(review?' reviewing':'')+'"><div class="action-lead">'+
  (review&&lead?button('inspect',face,'mini',lead):face)+'</div><div class="action-body">'+
  '<div class="action-actor">'+actor+'　/　'+label+'</div><h3>'+title+'</h3>'+
  (details.length?'<div class="action-change">'+details.map(escapeText).join('　')+'</div>':'')+
  '<div class="action-hits">'+portraits+'</div><div class="action-foot">'+scoreLine+(more?'<em>另 '+more+' 项</em>':'')+'</div></div></div>'
}
function reviewAction(index){
 const record=s.history[index]
 if(!record?.visual)return
 const back=popup.open
 previous=back?{html:popup.innerHTML,cls:popup.className,scroll:popup.scrollTop}:null
 show('行动回放 · '+record.step,actionFrame(record,true)+'<p>'+escapeText(record.text)+'</p>'+
  button('repeat','再看一次','',index),'action-review',back)
}
function displayAction(board,record,quick,reduced){
 const layer=document.createElement('div')
 layer.className='action-stage'+(quick?' quick':'')
 layer.setAttribute('aria-hidden','true')
 layer.innerHTML=actionFrame(record)
 board.append(layer)
 const life=quick?430:1320
 setTimeout(()=>layer.remove(),life)
 return reduced?0:life*.76
}
// Compare committed positions only: opening a choice or replaying its answers never fires an effect.
function showEffects(before,after,cmd){
 const source=cmd[0]==='play'?cmd[1]:0
 const routes=source?after.history.at(-1)?.routes||[]:[]
 if(source&&before.turn!==0)animationUntil=performance.now()+(settings.speed===3?750:2400)
 else if(routes.length)animationUntil=performance.now()+(settings.speed===3?480:1500)
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches
 const board=root.querySelector('.arena,.result')
 const cards=new Map([...board.querySelectorAll('.piece')].map(el=>[+el.dataset.v,el]))
 const skill=source&&C[source].skills.some(t=>t.startsWith('战技'))
 const quick=settings.speed===3
 const duration=quick?265:810
 const effects=new Map()
 const entrants=[]
 function effect(id,cls,text='',delay=0){
  const card=cards.get(id)
  if(!card)return
  const el=document.createElement('i')
  el.className='card-fx '+cls
  el.setAttribute('aria-hidden','true')
  el.textContent=text
  el.style.setProperty('--fx-time',duration+'ms')
  el.style.animationDelay=delay+'ms'
  card.append(el)
  el.addEventListener('animationend',()=>el.remove(),{once:true})
 }
 for(const [k,p] of after.players.entries()){
  const prev=before.players[k]
  const a=score(before,prev,false).values,b=score(after,p,false).values
  for(const id of p.team){
   const entered=!prev.team.includes(id)
   if(entered)entrants.push(id)
   const delta=b[id]-(entered?C[id].power:a[id])
   const bits=[]
   let kind=delta<0?'harm':'gain'
   if(before.shield?.[id]!==after.shield?.[id]){
    bits.push(after.shield?.[id]?'护盾':'抵消');kind='ward'
   }
   if(after.guard?.[id]&&!before.guard?.[id]){bits.push('保护');kind='ward'}
   if(after.off[id]&&!before.off[id]){bits.push('失效');kind='harm'}
   if(before.lock[id]!==after.lock[id]&&after.lock[id]!=null){bits.push('锁定');kind='ward'}
   if((before.negative?.[id]<0&&!after.negative?.[id])||(before.lock[id]!=null&&after.lock[id]==null)){
    bits.push('净化');kind='gain'
   }
   const added=after.addedElements?.[id]||[]
   if(added.length>(before.addedElements?.[id]?.length||0)){bits.push('+'+added.at(-1));kind='ward'}
   if(after.echo?.[id]!==before.echo?.[id]&&after.echo?.[id])bits.push('复制')
   if(after.watch?.[id]!==before.watch?.[id]&&after.watch?.[id])bits.push('标记')
   if(delta)bits.push((delta>0?'+':'−')+Math.abs(delta))
   if(bits.length)effects.set(id,[kind,bits.join(' ')])
  }
 }
 for(const {to,note} of routes){
  if(!effects.has(to)&&note){
   const tone=['保护','取消','抵消','代挡'].includes(note)?'ward':note==='离场'?'harm':'other'
   effects.set(to,[tone,note])
  }
 }
 const summary=board.querySelector('.latest .route-summary')
 if(summary)summary.textContent=SkillFx.describe(routes,cn,effects)
 const record=after.history.at(-1)
 record.visual=SkillFx.summary(before,after,cmd,routes,entrants,effects)
 const latest=board.querySelector('.latest')
 if(latest&&!latest.querySelector('.review-action'))latest.insertAdjacentHTML('beforeend',button('review','回放','review-action',after.history.length-1))
 const delay=before.turn===0?0:displayAction(board,record,quick,reduced)
 if(before.turn!==0)animationUntil=Math.max(animationUntil,performance.now()+(quick?515:1570))
 if(reduced)return
 if(delay){
  animationUntil=Math.max(animationUntil,performance.now()+delay+(routes.length?(quick?515:1520):duration))
  setTimeout(()=>{if(board.isConnected)animateTable()},delay)
 }else animateTable()
 function animateTable(){
 const {hits,launches,end}=SkillFx.draw(board,before,routes,cards,effects,quick)
 if(end&&performance.now()+end>animationUntil){
  animationUntil=performance.now()+end+30
  schedule()
 }
 for(const id of entrants){
  effect(id,'arrival')
  cards.get(id)?.animate?.([{opacity:.58,transform:'translateY(7px) scale(.96)'},{opacity:1,transform:'none'}],{duration:quick?115:215,easing:'ease-out'})
 }
 if(skill&&!launches.has(source))effect(source,'cast')
 for(const [id,start] of launches)effect(id,'cast','',Math.max(0,start-(quick?35:100)))
 for(const [id,hit] of hits){
  const kind=effects.get(id)?.[0]||'other'
  effect(id,'target-pulse pulse-'+kind,'',hit)
 }
 for(const [id,[kind,label]] of effects)effect(id,'impact '+kind,label,hits.get(id)||0)
 if(skill&&!routes.length){
  const log=root.querySelector('.latest')
  if(log){
   const badge=document.createElement('b')
   badge.className='skill-signal'
   badge.textContent='战技'
   log.prepend(badge)
  }
 }
 }
}
function render(){
 cancelAnimationFrame(detailFrame)
 CardDrag.cancel()
 const me=view.players[0],myTurn=s.turn===0&&!job,inDraft=s.phase==='draft'
 const title=inDraft?'起手选牌':(myTurn?'你的回合':active(s).title+'的回合')
 const log=view.history.at(-1)
 const action=job?{actor:s.turn,played:job.cmd[0]==='play'?job.cmd[1]:null}:log
 recentPlay=action?.actor>0&&action.played?action:null
 inspectedCard=null
 const trace=SkillFx.describe(log?.routes,cn)
 const last=trace?'<b class="skill-signal">'+view.players[log.actor].title+' · 战技</b><span class="route-summary">'+escapeText(trace)+'</span>':log?(log.step?view.players[log.actor].title+' · ':'')+log.text:''
 const hint=myTurn&&s.step===1?'　·　拖动手牌到我的编队即可入场':''
 const turn=active(s)
 const subtitle=inDraft?(myTurn?'选择要换出的牌':'电脑正在调度'):(s.extra?'额外回合':'第 '+(turn.round+1)+' / '+s.limit+' 回合')
 const banner='<div class="flex banner"><h2>'+title+' <small>'+subtitle+'</small></h2>'+(!myTurn&&!question?'<i class="thinking">✦</i>':'')+'</div>'
 const side='<aside id="detail"></aside>'
 const hand=me.hand.map(handcard).join('')
 const draft=inDraft?`<div class="draft glass">
  <div class="draft-title">${heading('起手调度','INITIAL DRAW')}<div class="draft-status" aria-live="polite">待换出 <b><span id="discardCount">0</span> / 5</b></div></div>
  <p>可换任意张，也可全部保留。仅此一次，换后补至 5 张。${me.god?'<br>'+button('blessing','✦ '+cn(me.god),'resonance',0)+' '+C[me.god].skills[0]:''}</p>
  ${godRow(view,me)}<div class="hand">${hand}</div>
  <div class="flex"><button id="toggleAll" data-op="toggleAll">全部选中</button><small>点选或拖到弃牌堆，再点可取消</small>${button('draft','<span>全部保留</span> '+icon('arrow'),'primary')}</div>
 </div>`:''
 const actions=button('play',icon('sword')+'入场','primary','',!myTurn||!me.hand.includes(selected))+button('draw',icon('cards')+searchLabel(view,me,true),'', '',!myTurn||!canSearch(s))+button('take','接应'+(s.pile.length?' · '+cn(s.pile[0]):''),'','',!myTurn||!s.pile.length)+button('pass','跳过','', '',!myTurn)
 const board='<div class="arena count'+s.n+'">'+banner+godRow(view,me)+view.players.slice(1).map((p,i)=>seat(p,i+1)).join('')+'<div class="latest" aria-live="polite">'+last+hint+'</div>'+seat(me,0)+'<div class="hand">'+(hand||'<p>暂无手牌</p>')+'</div><div class="commands">'+actions+'</div></div>'
 root.innerHTML=topbar()+'<div class="layout '+(inDraft?'initial':'battle')+'">'+(inDraft&&myTurn?draft:board)+side+'</div>'
 if(log?.visual)root.querySelector('.latest')?.insertAdjacentHTML('beforeend',button('review','回放','review-action',view.history.length-1))
 syncSelection()
 if(question)promptChoice()
 bindTableDrag()
}
function promptChoice(){
 const {title,items,labels,optional,context}=question
 const cards=items.map((x,i)=>{
  if(labels)return button('answer',escapeText(labels[i]),'pickText',i)
  const q=view.players.find(t=>t.team.includes(x))
  const zone=q?q.title+' · '+score(view,q).values[x]+' 战力':view.pile.includes(x)?'弃牌堆':view.players[0].hand.includes(x)?'手牌':trailblazers.includes(context)&&view.deck.includes(x)?'主牌堆':''
  return '<div class="candidate">'+button('answer',art(x)+'<span>'+zone+'</span>'+markDetails(view,x),'mini',i)+button('inspect',icon('eye'),'peek',x)+'</div>'
 }).join('')
 const action={hand:'加入手牌',pile:'弃置',team:'加入编队',bottom:'放回牌堆底'}[question.destination]||'确认选择'
 const pad=labels?'':'<div class="drop-pad" data-action="'+action+'">点击卡牌或拖到这里'+action+'</div>'
 const attacker=recentPlay?.played
 const source=context||attacker
 const description=(attacker?active(s).title+' · '+cn(attacker)+'　':'')+(C[source]?.skills.find(x=>x.startsWith('战技'))||'')
 const skipLabel=context===44?'弃掉剩余牌':context===40?'直接入队':context===112?'不强化':attacker?'不响应':job.answers.length?'停止选择':'不发动'
 const undo=question.retract?(job.answers.length?button('stepBack','上一步'):'')+button('retract','撤回出牌','retract'):''
 const controls=undo+(optional?button('skip',skipLabel,'primary'):'')
 const keyTip=question.retract?'Esc / 右键撤回':optional&&context!==44?'Esc / 右键跳过':''
 const toolbar=controls?'<div class="choice-tools"><small>'+keyTip+'</small>'+controls+'</div>':''
 const sourceArt=source?button('inspect',art(source),'choice-source mini',source):''
 const intro='<div class="choice-intro">'+sourceArt+'<div><h2>'+title+'</h2><p>'+(description||'选择一项继续本次行动')+'</p></div></div>'
 root.insertAdjacentHTML('beforeend','<div class="veil'+(attacker?' reacting':'')+'"><section class="choice glass">'+toolbar+intro+'<div class="choices '+(labels?'plain':'')+'">'+cards+'</div>'+pad+'<div class="row">'+button('home','保存并返回','link')+'</div></section></div>')
}
function results(){
 switchTo('result')
 const {ids,totals,special}=Duel.winners(s)
 const title=ids.includes(0)?ids.length>1?'并列获胜':'胜利':'惜败'
 const why=ids.map(i=>s.players[i].title).join('、')+(special?'集齐同行阵容，直接获胜':'以 '+totals[ids[0]]+' 点战力'+(ids.length>1?'并列获胜':'获胜'))
 const ranks=s.players.map((q,i)=>i).sort((a,b)=>Number(ids.includes(b))-Number(ids.includes(a))||totals[b]-totals[a])
 const scores='<section class="result glass">'+Piles.bar(view)+heading(title,special?'同行达成　✦　SPECIAL VICTORY':'终局战力　✦　FINAL SCORE')+'<p class="why">'+why+'</p>'+ranks.map(i=>seat(s.players[i],i,ids.includes(i))).join('')+'<div class="row">'+button('home','返回主界面')+button('log','对局记录')+button('again','再来一局','primary')+'</div></section>'
 const last=s.history.at(-1)
 root.innerHTML=last?.actor>0&&last.played?'<div class="layout battle final-play">'+scores+'<aside class="opponent-play">'+opponentDetails(last)+'</aside></div>':scores
}

function closePanel(){popup.close();schedule()}
popup.addEventListener('cancel',()=>setTimeout(schedule))
popup.addEventListener('click',e=>{if(e.target===popup){const r=popup.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closePanel()}})
document.addEventListener('input',e=>{
 if(e.target.id==='filter'){filter=e.target.value.trim();listCards()}
 if(e.target.id==='category'){tab=e.target.value;listCards()}
})
// Replacing the board fires pointerover even when the cursor has not moved.
// During an opponent preview, wait for actual movement or keyboard focus.
let inspectedCard=null
function hover(e){
 if(e.type==='pointerover'&&recentPlay)return
 if(e.type==='pointermove'&&(!recentPlay||e.pointerType==='touch'||(!e.movementX&&!e.movementY)))return
 if(question||document.body.classList.contains('card-dragging'))return
 const b=e.target.closest('[data-op="pick"],.piece')
 if(!b||inspectedCard===b)return
 inspectedCard=b
 queueDetail(+b.dataset.v)
}
root.addEventListener('pointerover',hover)
root.addEventListener('pointermove',hover,{passive:true})
root.addEventListener('focusin',hover)
function leaveCard(e){
 const b=e.target.closest('[data-op="pick"],.piece')
 if(!b||b!==inspectedCard||b.contains(e.relatedTarget)||question)return
 inspectedCard=null
 queueDetail(recentPlay?.played||selected)
}
root.addEventListener('pointerout',leaveCard)
root.addEventListener('focusout',leaveCard)
document.addEventListener('click',async e=>{
 const el=e.target.closest('button[data-op]')
 if(!el||el.disabled)return
 const op=el.dataset.op,v=el.dataset.v,i=+v
 clickSound()
 if(op==='sound'){settings.sound=!settings.sound;storeLocal(prefs,settings);el.outerHTML=circle('sound',settings.sound?'关闭音效':'开启音效',settings.sound?'sound':'silent');return}
 if(op==='full'){try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{note('请使用浏览器全屏功能')}return}
 if(op==='home')return home()
 if(op==='close')return closePanel()
 if(op==='back'&&previous){popup.innerHTML=previous.html;popup.className=previous.cls;if(previous.query)popup.querySelector('.discard-query').value=previous.query;popup.scrollTop=previous.scroll;if(byId('filter')){byId('filter').value=filter;byId('category').value=tab}previous=previous.parent||null;return}
 if(op==='credits')return show('关于《指尖寰宇》','<article class="credits"><p>《指尖寰宇》是 Keyan Zhang 制作的非官方同人桌游，仅供免费试玩与交流，不作商业用途。</p><p>本作使用的角色名称、形象、立绘、图标和背景等素材来自米哈游《崩坏：星穹铁道》。相关素材及联动内容的权利归米哈游及各自权利人所有。</p><p>桌游规则、卡牌数值和技能效果为同人设计，与原作游戏内容有所不同。</p></article>')
 if(op==='rules')return rules()
 if(op==='library')return library()
 if(op==='zoom'||op==='inspect')return preview(i)
 if(op==='resume')return resume()
 if(op==='setup')return configure(true)
 if(op==='pantheon')return choosePatron()
 if(op==='patron'){config.patron=i;popup.close();return configure()}
 if(op==='offer')return offerGod(i)
 if(op==='claim'){
  if(s.turn!==0||job||s.phase!=='action'||s.players[0].god||!availableGods(s).includes(i))return
  popup.close();return play(['claim',i])
 }
 if(op==='blessing')return showPatron(i)
 if(op==='reroll')return configure(true)
 if(['pool','style','n'].includes(op)){config[op]=op==='pool'?v:i;return configure()}
 if(op==='start'&&saved?.s?.phase&&saved.s.phase!=='end')return show('开始新对局','<p>当前保存的对局将被替换。</p><div class="row">'+button('close','返回')+button('replace','确认开始','primary')+'</div>')
 if(['start','replace'].includes(op))return start()
 if(op==='again'){
  config.seed=seed()
  return start()
 }
 if(op==='speed'){settings.speed=settings.speed===1?3:1;storeLocal(prefs,settings);el.innerHTML=icon('speed')+settings.speed+'×';return schedule()}
 if(op==='packs')return show('主牌堆剩余 '+view.deck.length+' 张','<p>本局全部主牌名单，含已发出和弃置的牌。下方顺序与抽牌顺序无关。</p><p>'+(view.packs?packNames(view.packs):'全部主牌')+'　·　种子 '+view.seed+'</p>'+(view.gods?'<p>星神共鸣　'+view.players.map(p=>p.title+' · '+(p.god?cn(p.god):'未认领')).join('　')+'</p>':'')+gallery(view.packs?poolFor(view.packs):main),'wide')
 if(op==='pile')return show(Piles.title(view),Piles.panel(view),'pile-dialog')
 if(op==='review')return reviewAction(i)
 if(op==='repeat'){
  const frame=popup.querySelector('.action-frame')
  if(frame)frame.outerHTML=actionFrame(s.history[i],true)
  return
 }
 if(op==='log')return show('对局记录',s.history.slice().reverse().map(r=>{
  const replay=(r.visual?button('review','回放','review-action',s.history.indexOf(r)):'')+(r.played?button('inspect',icon('eye')+cn(r.played),'review-card',r.played):'')
  return '<p><b>'+(r.step?r.step+'　'+s.players[r.actor].title+'　':'')+'</b>'+replay+(r.routes?escapeText(SkillFx.describe(r.routes,cn))+'<br>':'')+r.text+'</p>'
 }).join('')||'<p>正在选择起手牌</p>')
 if(op==='stepBack'||op==='retract')return retractPlay(op==='stepBack')
 if(op==='answer'||op==='skip'){
  if(!question||!job||op==='skip'&&!question.optional)return
  job.answers.push(op==='skip'?null:question.items[i]);return update()
 }
 if(op==='pick'){
  if(s.phase==='draft'&&s.turn===0){
   if(marked.includes(i))marked=marked.filter(x=>x!==i)
   else marked.push(i)
  }else if(selected===i||s.turn!==0)return preview(i)
  recentPlay=null;selected=i;syncSelection();save();return
 }
 if(op==='toggleAll'&&s.phase==='draft'){
  marked=marked.length===5?[]:s.players[0].hand.slice()
  syncSelection();save();return
 }
 if(op==='draft'&&s.phase==='draft'){
  s=Duel.run(s,['draft',marked]).state
  marked=[];return update()
 }
 if(op==='play')return play(['play',selected])
 if(op==='draw'||op==='take')return play([op])
 if(op==='pass')return show('确定跳过本局剩余回合？','<p>手牌将依次加入编队，直到满编。此后你不再行动，对手也无法再用战技指定你。</p><div class="row">'+button('close','继续行动')+button('confirm','确认跳过','primary')+'</div>')
 if(op==='confirm'){popup.close();return play(['pass'])}
})
home()
