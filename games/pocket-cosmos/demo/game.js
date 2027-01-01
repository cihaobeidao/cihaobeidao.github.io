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
const saveKey='elio-duel-14',prefs='elio-controls',levels=['简单','中等','困难']
function loadLocal(key){try{return JSON.parse(localStorage.getItem(key))}catch{return null}}
let saved=loadLocal(saveKey),settings=loadLocal(prefs)||{sound:true,speed:1},ctx
let scene,s,job,question,view,selected,marked=[],timer,toast,config={n:2,difficulty:1,pool:'packs'},filter='',tab='全部',lastMove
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
 ${button('tutorial',icon('star')+(loadLocal(lessonKey)?'继续教学':'新手教学'))}
 <a href="desk.html">${icon('table')}同桌试玩</a>
 ${button('library',icon('cards')+'卡牌图鉴')}
 ${button('rules',icon('book')+'游戏规则')}
 </div></div>
 <footer>${button('credits','非商业同人作品 · 素材来源','credits-button')}</footer>`
}
const seed=()=>crypto.getRandomValues(new Uint32Array(1))[0]%1000000
function configure(){
 switchTo('setup')
 const group=(label,key,values)=>'<div class="option"><h3>'+label+'</h3><div class="row">'+values.map(([v,title])=>button(key,title,'',v)).join('')+'</div></div>'
 root.innerHTML=`<section class="setup glass">
 <div class="flex">${heading('人机对战','MATCH SETUP')}${circle('home','返回主界面','close')}</div>
 ${group('对局人数','n',[[2,'双人'],[3,'三人'],[4,'四人']])}
 <p id="matchInfo"></p>
 ${group('电脑难度','difficulty',levels.map((v,i)=>[i,v]))}
 ${group('组牌方式','pool',[['packs','随机阵营包'],['all','全部 96 张']])}
 <p id="poolInfo"></p>
 <div class="patron-setting">${button('pantheon',icon('star')+'星神共鸣 '+icon('book'),'patron-guide')}<button data-op="toggleGods" role="switch"><span></span><i></i></button></div>
 <div class="flex"><p>起手 5 张 · 调度一次</p>${button('start','开始对战 '+icon('arrow'),'primary')}</div>
 </section>`
 syncSetup()
}
function syncSetup(){
 const {n,pool,patron}=config
 for(const b of root.querySelectorAll('.option button')){
  const chosen=String(config[b.dataset.op])===b.dataset.v
  b.classList.toggle('chosen',chosen)
  b.setAttribute('aria-pressed',String(chosen))
 }
 byId('matchInfo').textContent='每人 '+normalLimit(n,patron)+' 回合'+(patron?'（星神 +1）':'')+'　·　编队上限 '+baseCapacity({n})+' 人'
 byId('poolInfo').textContent=pool==='packs'?'开局随机抽 '+(n+1)+' 包，另加列车与空间站。':'所有阵营共同洗混。'
 const toggle=root.querySelector('[data-op=toggleGods]')
 toggle.setAttribute('aria-label','星神共鸣')
 toggle.setAttribute('aria-checked',String(!!patron))
 toggle.firstElementChild.textContent=patron?'开启':'关闭'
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
 const source=i=>PACKS.filter(p=>p.gods.includes(i)).map(p=>p.name).join(' / ')
 const pick=(id,label)=>button('patron',label,!!config.patron===!!id?'chosen':'',id)
 show('星神共鸣','<div class="row">'+pick(0,'关闭星神')+pick(1,'公开认领')+'</div><p>开启后每人多一个正常回合，编队上限不变。开局亮出入选牌包的星神。花一次行动认领一位，不能更换。共鸣达到 +4 时寻访五选一，只剩一人行动时固定二选一。</p><div class="patron-list">'+
 godsFor(null).map(i=>'<div class="patron-card">'+art(i,true)+'<span><b>'+cn(i)+' · '+C[i].path+'</b><small>'+source(i)+'</small>'+C[i].skills[0].slice(3)+'</span></div>').join('')+'</div>','wide')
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
function effects(i,game){
 if(!game)return ''
 const p=game.players.find(p=>p.team.includes(i))
 const usage=i===40?'<div class="attached bond-chip">托帕检索 · '+((p||game.players[0]).topazUsed?'本局已用':'尚未使用')+'</div>':''
 if(!p)return usage
 const current=score(game,p).values[i],base=C[i].power,linked=bond(game,p,i)
 const standard=score(game,p,false).values[i]
 const lines=marksOn(game,i)
 if(i===54)lines.push({type:'bond',desc:'椒丘天赋 · 已触发 '+(game.jia||0)+' / 4 次'})
 for(const m of lines){
  if(!['plus','minus'].includes(m.type))continue
  const sources=game.markSources?.[i]?.filter(([,v])=>(v>0)===(m.type==='plus'))||[]
  const totals=new Map()
  for(const [id,v] of sources)totals.set(id,(totals.get(id)||0)+v)
  if(totals.size)m.desc+=' · '+[...totals].map(([id,v])=>cn(id)+(v>0?' +':' ')+v).join('、')
 }
 const fixed=game.lock[i]!=null||game.echo?.[i]&&!game.off[i]
 if(!fixed){
  const delta=standard===0&&base+(game.mod[i]||0)<0?0:standard-base-(game.mod[i]||0)
  if(delta)lines.push({type:delta>0?'plus':'minus',desc:'天赋与持续效果 '+(delta>0?'+':'')+delta})
  if(standard!==current)lines.push({type:'plus',desc:'终局结算 +'+(current-standard)})
 }
 if(linked)lines.push({type:'bond',desc:'连携 · '+linked})
 if(i===91)lines.push({type:'element',desc:'对手单队最多 '+rivalElements(game,p)+' 种属性'})
 return '<div class="attachments"><div class="stat-line">基础 '+base+'　→　<strong>'+current+' 战力</strong></div>'+usage+
  lines.map(m=>'<div class="attached '+m.type+'-chip"><b>'+escapeText(m.desc)+'</b><small>'+escapeText(markRules[m.type]?.split('。').slice(1).join('。')||'')+'</small></div>').join('')+'</div>'
}
function preview(i){
 previous=popup.open?{html:popup.innerHTML,cls:popup.className,scroll:popup.scrollTop,query:popup.querySelector('.discard-query')?.value,parent:previous,discardScroll:popup.querySelector('.discards')?.scrollTop}:null
 const game=scene==='play'||scene==='result'?view:null
 popup.className='card-view'
 clearTimeout(timer)
 popup.innerHTML='<div class="card-sheet">'+art(i)+'<div class="sheet-copy">'+
  effects(i,game)+C[i].skills.map(t=>'<p>'+escapeText(t)+'</p>').join('')+'</div></div>'+
  '<div class="sheet-controls">'+(previous?circle('back','返回'):'')+circle('close','关闭')+'</div>'
 popup.scrollTop=0
 if(!popup.open)popup.showModal()
}
function gallery(ids){return '<div class="gallery">'+ids.map(i=>button('zoom',art(i,true),'mini',i)).join('')+'</div>'}
function roster(){
 const keys=view.packs?[0,...view.packs]:PACKS.map((_,k)=>k)
 const ids=view.packs?poolFor(view.packs):main
 const tabs=[['all','全部 '+ids.length],...keys.map(k=>[k,PACKS[k].name])]
 const chips=tabs.map(([v,name])=>button('packTab',name,v==='all'?'chosen':'',v)).join('')
 show('主牌堆剩余 '+view.deck.length+' 张','<nav class="pack-tabs">'+chips+'</nav><p>本局全部主牌，含已发出和弃置的牌。顺序与抽牌无关。</p><div id="packCards">'+gallery(ids)+'</div>','wide')
}
function discardPreview(id){
 const pane=byId('discardPreview')
 if(!pane||+pane.dataset.id===id)return
 pane.dataset.id=id||''
 pane.innerHTML=id?button('zoom',art(id),'mini',id)+C[id].skills.map(t=>'<p>'+escapeText(t)+'</p>').join(''):''
 for(const row of popup.querySelectorAll('.discard-row'))row.classList.toggle('reading',+row.dataset.id===id)
}
function showPile(){
 if(!view.pile.length||view.phase==='draft')return show(Piles.title(view),Piles.panel(view),'pile-dialog')
 const picking=question&&!question.labels&&view.pile.some(id=>question.items.includes(id))
 const cards=view.pile.map((id,i)=>{
  const index=picking?question.items.indexOf(id):-1
  const cls='mini discard-row'+(!i?' first-discard':'')+(picking?index<0?' unavailable':' eligible':'')
  return '<button data-id="'+id+'" data-v="'+id+'" data-index="'+index+'" data-op="'+(index<0?'zoom':'answer')+'" class="'+cls+'">'+art(id,true)+'<span class="pile-index">'+(i===0?'堆顶':String(i+1).padStart(2,'0'))+'</span></button>'
 }).join('')
 show(Piles.title(view),'<div class="pile-controls"><input type="search" class="discard-query" placeholder="搜索角色、命途、阵营或技能" aria-label="搜索弃牌"><span>从顶到底</span></div><div class="discards">'+cards+'</div><p class="discard-empty" hidden>没有匹配的弃牌。</p><div id="discardPreview"></div>','pile-dialog with-cards')
 discardPreview(view.pile[0])
}
for(const event of ['pointerover','focusin'])popup.addEventListener(event,e=>{
 const row=e.target.closest('.discard-row')
 if(row)discardPreview(+row.dataset.id)
})
document.addEventListener('input',e=>{
 if(e.target.matches('.discard-query'))discardPreview(+(popup.querySelector('.discard-row:not([hidden])')?.dataset.id||0))
})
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
 show('游戏规则 · 1.4','<article><strong>收集队员，在终局取得最高战力，或集齐同行阵容直接获胜。</strong><p>起手 5 张，可一次换掉任意数量的牌，也可以全部保留。所有人补足 5 张后，将换出的牌混洗组成公共弃牌堆。每回合可打出手牌、寻访、接应、认领星神或跳过。只有从手牌打出才发动战技。跳过会让手牌补满空位，并结束你在本局的行动。</p><p>选中手牌后点牌上的「打出」，或直接拖进自己的编队。点主牌堆寻访。点弃牌堆看牌，点「接应」拿堆顶。选好要弃的牌前，可以撤回接应。点两摞牌角上的张数查看牌包或弃牌。选择战技目标时点高亮的牌，允许撤回时可右键、按 Esc 或点「撤回出牌」。要提前结束行动，点回合栏的「•••」。拖出高亮区松开或按 Esc 取消。</p><p>角色修订版新增独立的衣匠。「连携」提示两名搭档在场，实际收益仍按卡面时机结算。</p><p>启用星神后每人多一个正常回合。双人和三人局从 8 回合增至 9 回合，四人局从 7 回合增至 8 回合。编队上限不变。开局公开本局全部星神。每人可花一次行动认领一位，不能更换。寻访通常四选一，共鸣达到 +4 时五选一。只剩你行动时固定二选一，不足时全看，仍需弃一张。轮抽仅供实体桌或 TTS 手动结算。</p>'+blocks.splice(5,1).join('')+blocks.join('')+'</article>')
}
const lessonKey='elio-training-1'
function lessonStart(){
 switchTo('play')
 const prior=loadLocal(lessonKey)
 if(prior){
  ;({s,job,marked,selected}=prior)
 }else{
  s=Duel.create(2,128,null,0,false)
  s.tutorial=true
  for(const p of s.players)for(const id of [...p.hand])move(s,id,'deck')
  for(const id of [2,13,19,9,14])move(s,id,'h0')
  for(const id of [79,47,86,41,88])move(s,id,'h1')
  for(const id of [18,52,43,7,12,26,4,8].reverse())move(s,id,'deck')
  job=null;selected=2;marked=[]
 }
 lastMove=s.step
 update()
}
// The lesson runs normal actions. Its opponent has a fixed hand and passes after the fifth play.
function computerMove(){
 if(!s.tutorial)return Duel.decide(s)
 if(s.phase==='draft')return ['draft',[]]
 const hand=active(s).hand
 return hand.length?['play',hand[0]]:['pass']
}
function coach(){
 if(!s.tutorial||s.turn!==0)return
 const round=s.players[0].round
 const steps=[
  [2,'每回合只能做一次行动。想让队里多个人，手牌又不变少，就打出艾丝妲。'],
  [13,'停云能给在场的队友加战力。这回合打出停云。',[2,'停云能让艾丝妲从 5 点涨到 10 点。点艾丝妲。']],
  [19,'开局换掉的驭空还在弃牌堆。打出雪衣，把她找回来。',[14,'驭空入队就能给停云加 2 点。点驭空，这次只触发天赋。']],
  ['draw','想找个能在终局拿分的队员，点手牌旁的「寻访」。',[43,'队里已经有好几种属性和命途，阮·梅能靠这些得分。选阮·梅。'],[9,'寻访后要弃一张。下回合还想用素裳，就把她放在弃牌堆顶。点素裳。']],
  ['take','素裳还在堆顶。点「接应」让她直接入队，这样不会发动战技。',[52,'寒鸦能复制堆顶的战技。为了下回合削弱对手，这次弃掉流萤。']],
  [18,'流萤的战技可以削弱对手，雪衣还能给寒鸦加 5 点。打出寒鸦。',[79,'飞霄战力高，先扣她 3 点。点对面的飞霄。']],
  ['draw','对手已经停手，现在寻访只能看两张。再点一次「寻访」。',[4,'队里人多，虎克的终结技就值钱。选虎克。'],[9,'给虎克腾个位置。这次从编队里弃牌，点场上的素裳。']],
  [43,'空位够两个人。回合结束时虎克会自动入队，最后打出阮·梅。']
 ]
 let target,message
 if(s.phase==='draft'){
  target=marked.includes(14)?'draft':14
  message=marked.length?'雪衣能把驭空从弃牌堆找回来。点「确认换 1 张」。':'这局比谁的编队战力高。起手可以换一次牌，先点驭空。'
 }else{
  const step=steps[round]
  ;[target,message]=question?step[2+job.answers.length]||[null,'选择高亮目标继续。']:step
 }
 const hint=document.createElement('div')
 hint.className='lesson'
 hint.setAttribute('role','status')
 hint.innerHTML='<b>教学 · '+(s.phase==='draft'?'起手':(round+1)+'/8')+'</b><span>'+message+'</span>'
 const bar=root.querySelector('.latest,.draft>p')
 bar.replaceChildren(hint)
 const refresh=()=>{
  root.querySelectorAll('.guided').forEach(b=>b.classList.remove('guided'))
  const op=question?'answer':typeof target==='string'?target:'pick'
  const el=root.querySelector('[data-op="'+op+'"]'+(typeof target==='number'?'[data-v="'+target+'"]':''))
  el?.classList.add('guided')
  if(!question&&op==='pick'&&s.phase!=='draft'&&selected===target)root.querySelector('.play-card')?.classList.add('guided')
 }
 refresh()
 for(const b of root.querySelectorAll('[data-op=pick],[data-op=answer],[data-op=play],[data-op=more],[data-op=toggleAll],[data-op=draft],[data-op=take],.table-stack[data-op=draw]')){
  if(!b.classList.contains('guided')){
   b.disabled=true
   if(b.matches('.play-card'))b.hidden=true
  }
 }
}
function save(){
 if(s.tutorial){
  if(s.phase==='end'){try{localStorage.removeItem(lessonKey)}catch{}}
  else storeLocal(lessonKey,{s,job,marked,selected})
  return
 }
 saved={s,job,marked,selected,config,unifiedRecruit:true,autoJiaoqiu:true}
 storeLocal(saveKey,saved)
}
function start(){
 switchTo('play')
 config.seed=seed()
 const {n,pool,difficulty=1}=config
 s=Duel.create(n,config.seed,pool==='packs'?randomPacks(n,config.seed):null,0,config.patron)
 for(const p of s.players.slice(1))p.difficulty=difficulty
 job=null;selected=s.players[0].hand[0];marked=[];lastMove=0;save();update()
}
function resume(){
 switchTo('play');({s,job,marked,selected}=saved);config=saved.config||config;config.difficulty??=1;lastMove=s.step
 if(s.phase==='draft'&&!s.mulligans){
  s=Duel.create(s.n,s.seed,s.packs,config.style,s.gods)
  job=null;marked=[];selected=s.players[0].hand[0]
  note('开局规则已更新，已重新发放 5 张起手牌')
 }
 const legacy=!s.addedElements
 if(job?.cmd?.[0]==='play'&&job.cmd[1]===54&&job.answers.length&&!saved.autoJiaoqiu){
  job.answers=[]
  note('椒丘现在按阵营自动加减战力，请重新选目标')
 }
 if(job&&!saved.unifiedRecruit&&job.cmd[0]==='play'&&[85,106].includes(job.cmd[1])){
  job.answers=[]
  note('开拓者战技已更新，请重新选择检索目标')
 }
 s.addedElements??={}
 s.players.forEach((p,i)=>{
  p.seat=i
  p.topazUsed??=s.history.some(r=>r.actor===i&&r.played===40)
 })
 if((upgradeSupply(s)||legacy)&&job){
  job=null
  note('角色技能已更新，本次未结算的行动请重新选择')
 }
 update()
}
let animationUntil=0
function schedule(){
 clearTimeout(timer)
 if(scene!=='play'||popup.open||question)return
 if(s.phase==='end'){
  // Resolve on the live table, including any delayed chain and formation changes.
  const finish=()=>{
   if(scene!=='play'||popup.open||s.phase!=='end')return
   const wait=animationUntil-performance.now()
   if(wait>0||document.hidden){timer=setTimeout(finish,Math.max(100,wait));return}
   view=s
   results()
  }
  timer=setTimeout(finish,Math.max(0,animationUntil-performance.now()))
  return
 }
 if(s.turn===0)return
 timer=setTimeout(()=>{
  if(document.hidden){schedule();return}
  play(computerMove())
 },Math.max(settings.speed===1?1050:300,animationUntil-performance.now()))
}
function play(cmd){if(s.phase==='end'||job)return;job={cmd,answers:[],originalSelection:selected};update(true)}
function retractPlay(back=false){
 if(!job||!question?.retract||s.turn!==0)return
 if(job.cmd[0]==='play')selected=job.cmd[1]
 else if(job.cmd[0]==='take')selected=job.originalSelection
 else return
 if(back&&job.answers.length)job.answers.pop()
 else job=null
 update()
}
function cancelChoice(){
 if(!question||popup.open||scene!=='play')return
 if(question.retract)return retractPlay()
 if(question.context===37)return note('请选择弃置或保留下方的牌')
 if(question.optional&&question.context!==44){
  job.answers.push(null);return update(true)
 }
 note('这一步需要完成选择')
}
window.addEventListener('keydown',e=>{
 if(e.key!=='Escape'||e.repeat||popup.open||!question||scene!=='play'||document.body.classList.contains('card-dragging'))return
 e.preventDefault();cancelChoice()
},true)
root.addEventListener('contextmenu',e=>{
 if(!question||popup.open||e.pointerType==='touch')return
 e.preventDefault();cancelChoice()
})
function update(forward=false){
 animationUntil=0
 const before=s,cmd=job?.cmd
 const previousView=forward?view:s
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
 while(!job&&s.phase==='draft'&&s.turn!==0)s=Duel.run(s,computerMove(),[],-1).state
 if(!job)view=s
 if(!selected||!view.players[0].hand.includes(selected))selected=view.players[0].hand[0]||view.players[0].team.at(-1)
 const ending=s.phase==='end'&&!job
 const moving=cmd&&cmd[0]!=='draft'&&(forward||!job)&&!matchMedia('(prefers-reduced-motion: reduce)').matches
 const origins=new Map()
 if(moving)for(const id of view.pile){
  if(!previousView.players[0].hand.includes(id))continue
  const source=root.querySelector('.handcard[data-v="'+id+'"]')
  if(source)origins.set(id,source.getBoundingClientRect())
 }
 if(ending&&cmd){
  view={...s,phase:'resolve'}
  render(before)
 }else if(ending)results()
 else render()
 if(cmd&&!job&&cmd[0]!=='draft')showEffects(before,s,cmd)
 if(moving){
  // Compare the last visible prompt with this one. A search draws when the card
  // is selected, not again when the player later confirms the discard.
  const quick=settings.speed===3
  const delay=!job&&before.turn!==0?(quick?330:1000):0
  const end=SkillFx.handMoves(root.querySelector('.arena'),previousView,view,cmd,origins,quick,delay)
  if(end)animationUntil=Math.max(animationUntil,performance.now()+end+50)
 }
 if(!job&&!ending&&s.phase==='action')announceTurn(cmd&&before.turn!==0)
 save()
 schedule()
}
function topbar(){
 return '<div class="toolbar flex"><div>'+circle('home','保存并返回主界面')+'<b>指尖寰宇</b></div><div>'+circle('log','对局记录','clock')+circle('rules','规则','book')+button('speed',icon('speed')+settings.speed+'×','quiet')+controls()+'</div></div>'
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
 if(i>=68&&i<=77){
  const me=view.players[0],bonus=resonance(view,{...me,god:i})
  const status=me.god?'已认领 '+cn(me.god):view.phase==='draft'?'调度后可认领':'当前编队共鸣 +'+bonus+' / 6'
  return '<div class="bigcard">'+button('offer',art(i),'mini',i)+'</div><div class="cardtext"><h3>'+cn(i)+' · '+C[i].path+'</h3><small>'+status+'</small><p>'+C[i].skills[0]+'</p></div>'
 }
 return crewProgress()+'<div class="bigcard">'+button('zoom',art(i),'mini',i)+'</div><div class="cardtext">'+effects(i,view)+'<small>'+[...pathsOf(view,i),C[i].element,...C[i].tags].filter(Boolean).join(' · ')+'</small>'+C[i].skills.map(t=>'<p>'+t+'</p>').join('')+'</div>'
}
function handcard(i){
 const card=button('pick',art(i),'handcard',i)
 return s.phase==='draft'?card:'<div class="held">'+card+'</div>'
}
function pileLink(draw,short=false){
 const n=draw?view.deck.length:view.pile.length
 const label=draw?'本局牌包':'弃牌堆'
 const hint=draw?'查看本局牌包，主牌堆剩余 '+n+' 张':'查看弃牌堆，共 '+n+' 张'+(view.pile[0]&&view.phase!=='draft'?'，堆顶 '+cn(view.pile[0]):'')
 return '<button data-op="'+(draw?'packs':'pile')+'" class="pile-link '+(draw?'stock-count'+(n<=4?' low':''):'bin-count')+'" title="'+hint+'" aria-label="'+hint+'">'+(short?'':label)+'<strong>'+n+'</strong><span aria-hidden="true">›</span></button>'
}
function pileLinks(){return '<span class="pile-links">'+pileLink(true)+pileLink(false)+'</span>'}
function tablePiles(me,myTurn){
 const top=view.pile[0]
 const face=(artwork,label)=>'<span class="stack-face">'+artwork+'</span><span class="stack-label">'+label+'</span>'
 return '<div class="table-piles"><div class="stack-box">'+
  button('draw',face(icon('star'),searchLabel(view,me,true)),'table-stack','',!myTurn||!canSearch(s))+pileLink(true,true)+'</div>'+
  '<div class="stack-box discard-stack">'+button('pile',face(top?art(top):icon('pile'),'查看弃牌'),'table-stack',top||'')+
  pileLink(false,true)+button('take','接应','take-action','',!myTurn||!top)+'</div></div>'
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
 const playBtn=root.querySelector('.play-card')
 if(playBtn){
  const active=root.querySelector('.arena .handcard.active')
  playBtn.hidden=!active||playBtn.disabled
  if(active)active.parentElement.append(playBtn)
 }
 if(confirm){
  byId('discardCount').textContent=marked.length
  confirm.querySelector('span').textContent=marked.length?'确认换 '+marked.length+' 张':'全部保留'
  byId('toggleAll').textContent=marked.length===5?'全部取消':'全部选中'
 }
 showDetail(recentPlay?.played||selected)
}
function seat(q,k,winner=false){
 const sc=score(view,q),cap=capacity(view,q),own=k===0
 const patron=q.god?button('blessing',godArt(q.god)+cn(q.god)+' +'+sc.resonance,'resonance'+(sc.resonance>=4?' lit':''),k):''
 const pieces=q.team.map(i=>{
  const marks=bond(view,q,i)?'连携':''
  return button('zoom',art(i)+markBadge(view,i)+'<b>'+sc.values[i]+'</b><span>'+cn(i)+'</span>'+(marks?'<u>'+marks+'</u>':''),'piece',i)
 }).join('')+Array.from({length:Math.max(0,cap-q.team.length)},()=>'<div class="slot">✧</div>').join('')
 return `<section data-seat="${k}" class="seat ${own?'mine':''} ${winner?'winner':scene==='play'&&view.turn===k&&!q.passes?'playing':''}">
 <div class="seatTitle"><h3>${q.title}${patron?(winner?' ✦':q.passes?' · 停':''):''}</h3>${patron||'<small>'+(winner?'✦ 获胜':q.passes?'已结束':own?'我的编队':'')+'</small>'}<strong>${sc.total}<small> 战力</small></strong>
 <small>手牌 ${q.hand.length}　编队 ${q.team.length}/${cap}</small></div>
 <div class="team" style="--cap:${Math.max(q.team.length,cap)}">${pieces}</div></section>`
}
function bindTableDrag(){
 const find=selector=>root.querySelector(selector)
 const bin=find('.bin-count')
 if(question){
  const pad=find('.drop-pad')
  const pile=question.destination==='pile'?(find('[data-op=take]')||bin):question.destination==='bottom'?(find('[data-op=draw]')||find('.stock-count')):null
  if(pad)for(const card of root.querySelectorAll('.eligible')){
   CardDrag.bind(card,[pad,pile?.closest('.stack-box')||pile],pad.dataset.action,()=>card.click())
  }
  return
 }
 if(job||s.turn!==0||s.phase==='end')return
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
  CardDrag.bind(card,[team],'打出',()=>{
   selected=id;clickSound();play(['play',id])
  })
 }
 const draw=find('[data-op=draw]:enabled'),take=find('[data-op=take]:enabled')
 if(draw)CardDrag.bind(find('.stock-count'),[find('.arena .hand'),draw],'寻访',()=>draw.click())
 if(take)CardDrag.bind(find('.discard-stack .table-stack'),[team,take],'接应',()=>take.click())
 if(draw)CardDrag.bind(draw,[find('.arena .hand')],'寻访',()=>draw.click())
 if(take)CardDrag.bind(take,[team],'接应',()=>take.click())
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
 const board=root.querySelector('.arena')
 if(!board)return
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
   const cleaned=routes.find(r=>r.to===id&&r.note?.startsWith('净化'))?.note
   if(cleaned){bits.push(cleaned);kind='gain'}
   else if((wounded(before,id)&&!wounded(after,id))||(before.lock[id]!=null&&after.lock[id]==null)){
    bits.push('净化');kind='gain'
   }
   const added=after.addedElements?.[id]||[]
   if(added.length>(before.addedElements?.[id]?.length||0)){bits.push('+'+added.at(-1));kind='ward'}
   if(after.echo?.[id]!==before.echo?.[id]&&after.echo?.[id])bits.push('复制')
   if(after.watch?.[id]!==before.watch?.[id]&&after.watch?.[id])bits.push('标记')
   if(id===54&&after.jia>(before.jia||0))bits.push('天赋 '+after.jia+'/4')
   if(delta&&!cleaned)bits.push((delta>0?'+':'−')+Math.abs(delta))
   if(bits.length)effects.set(id,[kind,bits.join(' ')])
  }
 }
 for(const {to,note} of routes){
  if(!effects.has(to)&&note){
   const tone=['保护','取消','抵消','代挡'].includes(note)?'ward':note==='离场'?'harm':'other'
   effects.set(to,[tone,note])
  }
 }
 for(const p of before.players)for(const id of p.team){
  if(!cards.has(id)){
   const label=SkillFx.exitLabel(after,id)
   effects.set(id,[label==='回手'?'other':'harm',label])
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
 if(after.phase==='end')animationUntil=Math.max(animationUntil,performance.now()+delay+(quick?440:1100))
 if(reduced)return
 const waiting=new Set()
 const compact=SkillFx.reserveExits(board,before,after,cards,quick,waiting)
 if(delay){
  animationUntil=Math.max(animationUntil,performance.now()+delay+(routes.length?(quick?515:1520):duration))
  setTimeout(()=>{if(board.isConnected)animateTable()},delay)
 }else animateTable()
 function animateTable(){
 const {hits,launches,end:flight}=SkillFx.draw(board,routes,cards,effects,quick)
 const end=Math.max(flight,compact(hits,flight,id=>{
  arrive(id)
  effect(id,'impact gain','补位')
 }))
 if(end&&performance.now()+end>animationUntil){
  animationUntil=performance.now()+end+30
  schedule()
 }
 function arrive(id){
  effect(id,'arrival')
  cards.get(id)?.animate?.([{opacity:.58,transform:'translateY(7px) scale(.96)'},{opacity:1,transform:'none'}],{duration:quick?115:215,easing:'ease-out'})
 }
 for(const id of entrants)if(!waiting.has(id))arrive(id)
 if(skill&&!launches.has(source))effect(source,'cast')
 for(const [id,start] of launches)effect(id,'cast','',Math.max(0,start-(quick?35:100)))
 for(const [id,hit] of hits){
  const kind=effects.get(id)?.[0]||'other'
  effect(id,'target-pulse pulse-'+kind,'',hit)
 }
 for(const [id,[kind,label]] of effects)if(!waiting.has(id))effect(id,'impact '+kind,label,hits.get(id)||0)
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
function announceTurn(afterBot){
 const badge=root.querySelector('.round-badge')
 if(!badge)return
 const delay=afterBot?Math.max(0,animationUntil-performance.now()-110):0
 badge.style.setProperty('--announce-delay',delay+'ms')
 badge.classList.add('announcing')
}
function render(finishing=null){
 cancelAnimationFrame(detailFrame)
 CardDrag.cancel()
 const me=view.players[0],myTurn=s.turn===0&&!job&&!finishing,inDraft=s.phase==='draft'
 const title=inDraft?'起手选牌':finishing?active(finishing).title+' · 行动结算':myTurn?'你的回合':active(s).title+'的回合'
 const log=view.history.at(-1)
 const action=job?{actor:s.turn,played:job.cmd[0]==='play'?job.cmd[1]:null}:log
 recentPlay=action?.actor>0&&action.played?action:null
 inspectedCard=null
 const trace=SkillFx.describe(log?.routes,cn)
 const last=trace?'<b class="skill-signal">'+view.players[log.actor].title+' · 战技</b><span class="route-summary">'+escapeText(trace)+'</span>':log?(log.step?view.players[log.actor].title+' · ':'')+log.text:''

 const subtitle=inDraft?(myTurn?'选择要换出的牌':'电脑正在调度'):roundBadge(finishing||s)
 const more=myTurn?'<button class="turn-more" aria-label="回合选项" data-op="more">•••</button>':(!question?'<i class="thinking">✦</i>':'')
 const banner='<div class="flex banner"><h2>'+title+'</h2>'+subtitle+more+'</div>'
 const side='<aside id="detail"></aside>'
 const hand=me.hand.map(handcard).join('')
 const draft=inDraft?`<div class="draft glass">
  <div class="draft-title">${heading('起手调度','INITIAL DRAW')}<div class="draft-status" aria-live="polite">待换出 <b><span id="discardCount">0</span> / 5</b></div></div>
  <p>点选或拖到弃牌堆，再点可取消。仅能调度一次，换后补至 5 张。${me.god?'<br>'+button('blessing','✦ '+cn(me.god),'resonance',0)+' '+C[me.god].skills[0]:''}</p>
  ${godRow(view,me)}<div class="hand">${hand}</div>
  <div class="flex"><button id="toggleAll" data-op="toggleAll">全部选中</button>${pileLinks()}${button('draft','<span>全部保留</span> '+icon('arrow'),'primary')}</div>
 </div>`:''
 const playBtn=button('play','打出','primary play-card','',!myTurn||!me.hand.includes(selected))
 const rack='<div class="rack"><div class="hand">'+(hand||'<p>暂无手牌</p>')+playBtn+'</div>'+tablePiles(me,myTurn)+'</div>'
 const board='<div class="arena count'+s.n+'">'+banner+godRow(view,me)+view.players.slice(1).map((p,i)=>seat(p,i+1)).join('')+'<div class="latest" aria-live="polite">'+last+'</div>'+seat(me,0)+rack+'</div>'
 root.innerHTML=topbar()+'<div class="layout '+(inDraft?'initial':'battle')+'">'+(inDraft&&myTurn?draft:board)+side+'</div>'
 if(log?.visual)root.querySelector('.latest')?.insertAdjacentHTML('beforeend',button('review','回放','review-action',view.history.length-1))
 syncSelection()
 if(question){
  // A later target may be requested after an earlier choice removed a teammate.
  // Retain that slot during the rest of this transaction, including after reload.
  const arena=root.querySelector('.arena')
  const cards=new Map([...arena.querySelectorAll('.piece')].map(el=>[+el.dataset.v,el]))
  SkillFx.reserveExits(arena,s,view,cards,false,null)
  promptChoice()
 }
 if(!finishing)coach()
 bindTableDrag()
}
function promptChoice(){
 const {title,items,labels,optional,context,retract}=question
 const arena=root.querySelector('.arena'),bar=arena.querySelector('.banner')
 arena.classList.add('choosing')
 const defending=context===37&&items[0]===underCard(view)
 const skip=defending?'不取消':context===92?'只摸牌':context===44?'弃掉剩余牌':context===40?'直接入队':context===112?'不强化':recentPlay?'不响应':job.answers.length?'停止选择':'不发动'
 const controls=(defending?button('answer','弃置'+cn(items[0])+'，取消指定','primary',0):'')+
   (retract&&job.answers.length?button('stepBack','上一步'):'')+
   (optional?button('skip',skip):'')+
   (retract?button('retract',icon('back')+(job.cmd[0]==='take'?'撤回接应':'撤回出牌'),'retract'):'')
 bar.classList.add('target-bar')
 bar.innerHTML='<h2 aria-live="polite">'+escapeText(title)+'</h2><div>'+controls+'</div>'
 const rack=arena.querySelector('.rack')
 const target=(el,i)=>{
  el.classList.remove('active')
  el.classList.add('eligible')
  el.dataset.op='answer'
  el.dataset.index=i
  el.setAttribute('aria-label','选择 '+cn(items[i]))
 }
 if(labels){
  if(/选择玩家|选择编队/.test(title)){
   items.forEach((seat,i)=>{
    const row=arena.querySelector('[data-seat="'+seat+'"]')
    row.classList.add('eligible-seat')
    row.querySelector('.seatTitle').insertAdjacentHTML('beforeend',button('answer',escapeText(labels[i]),'seat-choice',i))
   })
  }else rack.querySelector('.hand').innerHTML='<div class="option-targets">'+labels.map((label,i)=>button('answer',escapeText(label),'pickText',i)).join('')+'</div>'
  return
 }
 const shown=new Set()
 for(const el of arena.querySelectorAll('.piece,.handcard')){
  const id=+el.dataset.v,i=items.indexOf(id)
  el.classList.remove('active')
  if(i>=0){target(el,i);shown.add(id)}
  else el.classList.add('unavailable')
 }
 const pile=items.some(id=>view.pile.includes(id))
 const other=items.filter(id=>!shown.has(id)&&!view.pile.includes(id))
 if(pile||other.length){
  // The public discard order is visible. For hidden zones render only what the engine disclosed.
  const tray=document.createElement('section')
  tray.className='target-tray'
  const list=(ids,label)=>'<div class="target-strip"><b>'+label+'</b>'+ids.map(id=>{
   const i=items.indexOf(id)
   return button(i<0?'inspect':'answer',art(id),'mini target-face '+(i<0?'unavailable':'eligible'),id)
  }).join('')+'</div>'
  const fromDeck=other.every(id=>view.deck.includes(id))
  tray.innerHTML=(pile?list(view.pile,'弃牌堆'):'')+(other.length?list(other,defending?'饮月下方':fromDeck?'主牌堆':'可选牌'):'')
  for(const el of tray.querySelectorAll('.eligible'))target(el,items.indexOf(+el.dataset.v))
  if(rack.querySelector('.eligible'))rack.before(tray)
  else rack.replaceWith(tray)

  tray.addEventListener('wheel',e=>{
   if(!e.deltaY||e.deltaX||tray.scrollWidth<=tray.clientWidth||e.ctrlKey)return
   e.preventDefault()
   tray.scrollLeft+=e.deltaY
  },{passive:false})
  const first=tray.querySelector('.eligible')
  if(first){
   tray.scrollLeft=Math.max(0,first.offsetLeft-tray.clientWidth*.32)
   showDetail(defending?(recentPlay?.played||job.cmd[1]):+first.dataset.v)
  }
 }else showDetail(context||recentPlay?.played||items[0])
 const dest=defending?'弃置并取消指定':{hand:'加入手牌',pile:'弃置',team:'加入编队',bottom:'放回牌堆底'}[question.destination]||'确认选择'
 const pad=arena.querySelector('.latest')
 pad.classList.add('drop-pad')
 pad.dataset.action=dest
 pad.innerHTML='<span>'+(defending?'点下方的'+cn(items[0])+'，弃置并取消指定':'点击高亮的牌'+dest)+'</span>'+(rack.isConnected?'':pileLinks())
}
function results(){
 switchTo('result')
 const {ids,totals,special}=Duel.winners(s)
 const title=ids.includes(0)?ids.length>1?'并列获胜':'胜利':'惜败'
 const why=ids.map(i=>s.players[i].title).join('、')+(special?'集齐同行阵容，直接获胜':'以 '+totals[ids[0]]+' 点战力'+(ids.length>1?'并列获胜':'获胜'))
 const ranks=s.players.map((q,i)=>i).sort((a,b)=>Number(ids.includes(b))-Number(ids.includes(a))||totals[b]-totals[a])
 const recap=s.tutorial?'<p class="recap">教学完成 · 8 回合<br>虎克自动补上了最后一个空位。想看终结技拿了多少分，点阮·梅或虎克。</p>':''
 const scores='<section class="result glass">'+Piles.bar(view)+heading(title,special?'同行达成　✦　SPECIAL VICTORY':'终局战力　✦　FINAL SCORE')+'<p class="why">'+why+'</p>'+recap+ranks.map(i=>seat(s.players[i],i,ids.includes(i))).join('')+'<div class="row">'+button('home','返回主界面')+button('log','对局记录')+button('again',s.tutorial?'重玩教学':'再来一局','primary')+'</div></section>'

 root.innerHTML=scores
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
 if(document.body.classList.contains('card-dragging'))return
 const b=e.target.closest('.handcard,.piece,.target-face,.god-row [data-op=offer],.table-stack[data-op=pile]:not([data-v=""])')
 if(!b||inspectedCard===b)return
 inspectedCard=b
 queueDetail(+b.dataset.v)
}
root.addEventListener('pointerover',hover)
root.addEventListener('pointermove',hover,{passive:true})
root.addEventListener('focusin',hover)
function leaveCard(e){
 const b=e.target.closest('.handcard,.piece,.target-face,.god-row [data-op=offer],.table-stack[data-op=pile]:not([data-v=""])')
 if(!b||b!==inspectedCard||b.contains(e.relatedTarget))return
 inspectedCard=null
 queueDetail(recentPlay?.played||question?.context||selected)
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
 if(op==='back'&&previous){popup.innerHTML=previous.html;popup.className=previous.cls;if(previous.query)popup.querySelector('.discard-query').value=previous.query;popup.scrollTop=previous.scroll;if(previous.discardScroll)popup.querySelector('.discards').scrollTop=previous.discardScroll;if(byId('filter')){byId('filter').value=filter;byId('category').value=tab}previous=previous.parent||null;return}
 if(op==='credits')return show('关于《指尖寰宇》','<article class="credits"><p>《指尖寰宇》是 Keyan Zhang 制作的非官方同人桌游，仅供免费试玩与交流，不作商业用途。</p><p>本作使用的角色名称、形象、立绘、图标和背景等素材来自米哈游《崩坏：星穹铁道》。相关素材及联动内容的权利归米哈游及各自权利人所有。</p><p>桌游规则、卡牌数值和技能效果为同人设计，与原作游戏内容有所不同。</p></article>')
 if(op==='rules')return rules()
 if(op==='library')return library()
 if(op==='zoom'||op==='inspect')return preview(i)
 if(op==='resume')return resume()
 if(op==='tutorial')return lessonStart()
 if(op==='setup')return configure()
 if(op==='pantheon')return choosePatron()
 if(op==='patron'||op==='toggleGods'){config.patron=op==='patron'?i:Number(!config.patron);popup.close();return syncSetup()}
 if(op==='offer')return offerGod(i)
 if(op==='claim'){
  if(s.turn!==0||job||s.phase!=='action'||s.players[0].god||!availableGods(s).includes(i))return
  popup.close();return play(['claim',i])
 }
 if(op==='blessing')return showPatron(i)
 if(['pool','difficulty','n'].includes(op)){config[op]=op==='pool'?v:i;return syncSetup()}
 if(op==='start'&&saved?.s?.phase&&saved.s.phase!=='end')return show('开始新对局','<p>当前保存的对局将被替换。</p><div class="row">'+button('close','返回')+button('replace','确认开始','primary')+'</div>')
 if(['start','replace'].includes(op))return start()
 if(op==='again'&&s.tutorial)return lessonStart()
 if(op==='again'){
  return start()
 }
 if(op==='speed'){settings.speed=settings.speed===1?3:1;storeLocal(prefs,settings);el.innerHTML=icon('speed')+settings.speed+'×';return schedule()}
 if(op==='packs')return roster()
 if(op==='packTab'){
  for(const b of popup.querySelectorAll('.pack-tabs button'))b.classList.toggle('chosen',b===el)
  byId('packCards').innerHTML=gallery(v==='all'?(view.packs?poolFor(view.packs):main):PACKS[i].ids)
  popup.scrollTop=0
  return
 }
 if(op==='pile')return showPile()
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
  if(popup.open)popup.close()
  job.answers.push(op==='skip'?null:question.items[Number(el.dataset.index??i)]);return update(true)
 }
 if(op==='pick'){
  if(question)return preview(i)
  if(s.phase==='draft'&&s.turn===0){
   if(marked.includes(i))marked=marked.filter(x=>x!==i)
   else marked.push(i)
  }else if(s.turn!==0||job||s.phase==='end')return preview(i)
  recentPlay=null;selected=i
  if(s.tutorial){render();if(s.phase==='action')showDetail(i)}
  else syncSelection()
  save();return
 }
 if(op==='toggleAll'&&s.phase==='draft'){
  marked=marked.length===5?[]:s.players[0].hand.slice()
  syncSelection();save();return
 }
 if(op==='draft'&&s.phase==='draft'){
  s=Duel.run(s,['draft',marked]).state
  marked=[];return update()
 }
 if(op==='more')return show('回合选项','<p>提前结束行动会用剩余手牌补齐空位，本局后续回合不再行动，对手也不能再用战技指定你。</p><div class="row">'+button('close','继续对局')+button('confirm','结束本局行动')+'</div>')
 if(op==='play')return play(['play',selected])
 if(op==='draw'||op==='take')return play([op])
 if(op==='confirm'){popup.close();return play(['pass'])}
})
home()
