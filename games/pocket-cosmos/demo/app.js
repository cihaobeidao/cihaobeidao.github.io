'use strict'
const $=id=>document.getElementById(id),modal=$('modal'),storage='honkai-desk-14'
let s=setup(),undo=[],chosen=1,focusSeat=0,timeout
try{const saved=JSON.parse(localStorage.getItem(storage));if(saved?.n){s=saved.phase==='draft'&&!saved.mulligans?setup(saved.n,saved.seed,'draw',saved.gods,saved.limit,saved.packs):saved;upgradeSupply(s);chosen=s.phase==='recruit'?s.deck[0]:active(s).hand[0];focusSeat=s.turn}}catch{}
const card=id=>CARDS[id],nameOf=id=>card(id)?.name||'无',tagline=id=>[card(id).path,card(id).element,...card(id).tags].filter(Boolean).join('　')
const esc=t=>String(t).replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;')
const btn=(act,title,enabled=true,css='',val='')=>'<button data-act="'+act+'" data-value="'+val+'" class="'+css+'" '+(enabled?'':'disabled')+'>'+title+'</button>'
const face=(id,act='pick')=>'<button class="card '+(s.phase==='draft'&&act==='pick'&&s.marked?.includes(id)?'swap-out':chosen===id?'picked':'')+'" data-act="'+act+'" data-value="'+id+'" title="'+nameOf(id)+'"><img loading="lazy" src="'+card(id).image+'" alt="'+nameOf(id)+'"></button>'
const seat=i=>['白','红','蓝','绿'][i]+'方'
const colors=['#dbebff','#ff9382','#85bcff','#8ae5b8']
const auto=[1,2,7,11,12,17,25,29,34,63,86,87,110,113]
const details=(id,full=false)=>markDetails(s,id,full)+card(id).skills.map(t=>'<p>'+esc(t).replace(/^(天赋|战技|终结技)：/,'<em>$1</em>　')+'</p>').join('')
function note(t){clearTimeout(timeout);$('toast').textContent=t;timeout=setTimeout(()=>$('toast').textContent='',3200)}
function change(fn){
 const before=structuredClone(s)
 try{
  fn()
  const ids=Object.values(zones(s)).flat()
  const expected=s.packs?poolFor(s.packs):main
  if(ids.length!==expected.length+supplyIds.length||new Set(ids).size!==ids.length||ids.some(id=>!expected.includes(id)&&!supplyIds.includes(id)))throw Error('牌区检查失败')
  undo.push(before);if(undo.length>150)undo.shift()
  if(before.turn!==s.turn||before.step!==s.step||s.phase==='draft'||s.phase==='action'&&before.phase==='draft'){
   focusSeat=s.turn;chosen=s.phase==='recruit'?s.deck[0]:active(s).hand[0]||active(s).team[0]||s.deck[0]
  }
  if(s.phase==='recruit')chosen=s.deck[0]
  render()
 }catch(e){s=before;note(e.message)}
}
function legalTargets(){
 return [...s.deck,...s.pile].filter(i=>canRecruitFor(s.searchBy,i)).sort((a,b)=>a-b)
}
function bindDeskDrag(){
 const table=$('desk'),find=selector=>table.querySelector(selector)
 const bin=find('.bin-count'),p=active(s)
 const team=[find('[data-act=seat][data-value="'+s.turn+'"]'),focusSeat===s.turn&&find('.slots').closest('.panel')]
 const draw=find('[data-act=draw]:enabled'),take=find('[data-act=take]:enabled')
 if(draw)CardDrag.bind(find('.stock-count'),[find('.stack:not(.slots)'),draw],s.limit===12?'摸牌替换':'寻访',()=>draw.click())
 if(take)CardDrag.bind(bin,[...team,take],'接应',()=>take.click())
 for(const card of table.querySelectorAll('.stack [data-act=pick]')){
  const id=+card.dataset.value,hand=card.classList.contains('card')
  const bind=(zones,label,act)=>CardDrag.bind(card,zones,label,()=>deskAction(act,id))
  if(s.phase==='action'&&hand)bind([...team,find('[data-act=play]')],'入场','play')
  if(s.phase==='recruit'&&hand)bind([find('.phase'),find('[data-act=recruit]')],'加入手牌','recruit')
  if(s.phase==='draft'&&hand&&!s.marked?.includes(id))CardDrag.bind(card,[bin,find('[data-act=draft]')],'标记换出',()=>card.click())
  const canDrop=hand?s.phase==='discard'&&p.team.length<=capacity(s,p):focusSeat===s.turn
  if(['discard','space'].includes(s.phase)&&canDrop&&!hard(id))bind([bin,find('[data-act=drop]')],'弃置','drop')
 }
}
function render(){
 CardDrag.cancel()
 try{localStorage.setItem(storage,JSON.stringify(s))}catch{}
 document.querySelector('[data-act="undo"]').disabled=!undo.length
 const p=active(s),view=s.players[focusSeat],q=s.phase,free=q==='action',top=s.pile[0],selected=p.hand.includes(chosen)
 const results=s.players.map(x=>score(s,x)),best=Math.max(...results.map(x=>x.total))
 const special=s.players.some(x=>together(s,x))
 const win=s.players.map((x,i)=>(special?together(s,x):results[i].total===best)?seat(i):'').filter(Boolean).join('、')
 const prompts={recruit:'拖一张到这里加入手牌，其余放回牌堆底。之后仍需弃一张。',draft:'仅可调度一次。点选或拖到弃牌堆标记换出，再点取消。全员确认后补至 5 张。',action:'拖手牌到己方编队入场，或选择替换、跳过。',discard:'弃置一张手牌或一名己方队员，完成替换。',space:'编队已满，请先选择一名己方队员弃置。',resolve:'核对技能和标记。未自动处理的效果可在调试台结算。',end:(special?'同行达成 · ':'终局 · ')+win+'获胜。可在调试台修正战力。'}
 const seats=s.players.map((x,i)=>'<button data-act="seat" data-value="'+i+'" class="seat '+(i===focusSeat?'selected':'')+'">'+(x.god?'<img src="'+card(x.god).image+'">':'')+'<div style="color:'+colors[i]+'">'+seat(i)+'　'+(x.passes?'已跳过':i===s.turn&&q!=='end'?'◆ 行动中':'')+'</div><b>'+results[i].total+'</b> 战力 <small>编队 '+x.team.length+'/'+capacity(s,x)+'　手牌 '+x.hand.length+'　'+nameOf(x.god)+'</small></button>').join('')
 let actions=''
 if(q==='recruit'&&soloSearch(s))prompts.recruit='只剩你行动，寻访固定看顶上两张，不足时全看。选一张加入手牌，再弃一张。'
 if(q==='recruit')actions=btn('recruit','招募 · '+nameOf(chosen),s.deck.slice(0,searchSize(s)).includes(chosen),'gold')
 if(q==='draft')actions=btn('toggleAll',s.marked?.length===5?'全部取消':'全部选中')+btn('draft',s.marked?.length?'确认换 '+s.marked.length+' 张':'全部保留',true,'gold')
 if(q==='space'||q==='discard')actions=btn('drop','弃置 '+nameOf(chosen),p.team.includes(chosen)||q==='discard'&&selected,'gold')
 if(free)actions=btn('play',selected?'入场 · '+nameOf(chosen):'选择手牌',selected,'gold')+btn('draw',s.limit!==12?searchLabel(s):'摸牌替换',canSearch(s))+btn('take','取弃牌顶',!!top)+btn('pass','跳过')
 if(q==='resolve')actions=btn('tools','手动结算')+btn('finish','结束回合 →',true,'jade')
 if(q==='resolve'&&s.searchBy){
  const targets=legalTargets()
  actions='<select id="target" aria-label="同行检索目标">'+(targets.length?options(targets.map(i=>[i,nameOf(i)+' · 基础 '+card(i).power+' · '+(s.pile.includes(i)?'弃牌堆':'主牌堆')]),targets[0]):'<option value="0">没有合法目标</option>')+'</select>'+btn('fetch',targets.length?'入队 −3 并洗牌':'洗牌结束检索',true,'gold')+btn('tools','手动结算')+btn('skipSearch','已手动处理')
  prompts.resolve='检索基础战力不超过 7 的指定阵营角色或无名客，不可选开拓者。该角色入队后战力 −'+recruitPenalty+'，天赋照常生效。'
 }
 if(q==='end')actions=btn('history','导出记录')+btn('restart','按原种子重开')+btn('new','新对局',true,'gold')
 $('desk').innerHTML=(s.packs?'<div class="packnote">'+btn('roster','本局 '+poolFor(s.packs).length+' 张')+' <small>'+packNames(s.packs)+'</small></div>':'')+godRow(s,p,true)+'<div class="seats">'+seats+'</div><section class="panel"><div class="row"><h3>'+seat(focusSeat)+'编队　<em>'+view.team.length+' / '+capacity(s,view)+'</em></h3><div>'+ (view.god?btn('pick','✧ '+nameOf(view.god),true,'',view.god):s.gods?'尚未认领':'未启用星神')+'</div></div><div class="stack slots">'+view.team.map(id=>'<button class="unit" data-act="pick" data-value="'+id+'"><img src="'+card(id).image+'" alt="'+nameOf(id)+'">'+markBadge(s,id)+'<b>'+results[focusSeat].values[id]+'</b><span>'+nameOf(id)+(bond(s,view,id)?' · 连携':'')+'</span></button>').join('')+Array.from({length:Math.max(0,capacity(s,view)-view.team.length)},(_,i)=>'<div class="slot">'+(i+view.team.length+1)+'</div>').join('')+'</div><small>'+(view.god?'<em>共鸣 +'+results[focusSeat].resonance+' / 6</em>　'+esc(card(view.god).skills[0].slice(3))+'　达到 +4 时寻访五选一，只剩一人行动时固定二选一。':'基础上限 '+baseCapacity(s)+' 人')+'</small>'+bonds.map(([i])=>bond(s,view,i)).filter(Boolean).map(label=>'<small><em>连携</em>　'+label+'</small>').join('')+(view.team.some(id=>trailblazers.includes(id)&&!s.off[id])?'<small><em>同行</em>　'+(together(s,view)?'已集齐':('丹恒 ＋ 三月七 ＋ 姬子或瓦尔特 ＋ 另一名指定阵营队员'))+'</small>':'')+'</section>'+
 '<section class="panel"><div class="row"><h2><em>'+seat(s.turn)+'</em> · '+(q==='end'?'终局':q==='draft'?'起手调度':roundBadge(s))+'</h2>'+Piles.bar(s,true)+'</div><div class="phase">'+prompts[q]+'</div>'+
 '<div class="stack">'+((q==='recruit'?s.deck.slice(0,searchSize(s)):p.hand).map(id=>face(id)).join('')||'<p>手牌已用完。</p>')+'</div><div class="flex" style="margin-top:10px">'+actions+'</div></section>'+
 '<div class="row"><small>同机测试　/　种子 '+s.seed+'　/　行动 '+s.step+'</small><small>'+esc(s.log.at(-1))+'</small></div>'
 bindDeskDrag()
 const c=card(chosen)
 $('info').innerHTML=c?'<img class="hero" data-act="zoom" data-value="'+chosen+'" src="'+c.image+'" alt="'+c.name+'"><div class="row"><h2>'+c.name+'</h2><span class="badge">#'+String(chosen).padStart(3,'0')+'　'+(c.power??'星神')+'</span></div><small>'+tagline(chosen)+'</small>'+details(chosen)+'<hr><small>战技　'+(auto.includes(chosen)?'入场自动处理':trailblazers.includes(chosen)?'入场后从菜单选取目标':chosen===81?'自动摸牌，手动净化':c.skills.some(x=>x.startsWith('战技'))?'请用调试台结算':'无')+'　·　点击大图放大</small><div class="flex" style="margin-top:10px">'+btn('tools','调试这张牌',c.kind!=='星神')+btn('catalog','浏览牌库')+'</div>':'选择卡牌查看详情。'
}
function openPanel(title,body){
 modal.innerHTML='<div class="row"><h2>'+title+'</h2>'+btn('close','关闭 ×')+'</div>'+body
 if(!modal.open)modal.showModal()
 modal.scrollTop=0
}
const packSelection=()=>Array.from(modal.querySelectorAll('.packtile input:checked:not(:disabled)'),e=>+e.value)
function packPanel(){
 const tile=(pack,i)=>'<label class="packtile"><img src="'+card(pack.ids[0]).image+'" alt=""><div><b>'+pack.key+'　'+pack.name+'</b> <em>'+pack.ids.length+' 张</em><small>'+pack.hook+'　✦ '+pack.gods.map(nameOf).join('、')+'</small><span>'+pack.ids.map(nameOf).join('、')+'</span></div><input type="checkbox" value="'+i+'" '+(!i?'disabled checked':'')+'></label>'
 openPanel('阵营组局 · 试行','<div class="packbar"><select id="pn" aria-label="玩家人数">'+options([2,3,4].map(n=>[n,n+' 人 · 选 '+(n+1)+' 包']),s.n)+'</select><label>种子 <input type="number" id="ps" min="0" max="4294967295" value="'+s.seed+'"></label><button id="roll">重新随机</button><label><input type="checkbox" id="pg" '+(s.gods?'checked':'')+'> 星神共鸣</label></div><p>列车与空间站常驻。可直接勾选或取消下方卡包。星神随卡包公开，每人可花一个行动认领一位，不能更换。共鸣达到 +4 时寻访五选一，只剩一人行动时固定二选一。双人和三人 8 回合，四人 7 回合，开启星神后每人多一回合。</p>'+tile(PACKS[0],0)+'<div id="packgrid">'+PACKS.map((p,i)=>i?tile(p,i):'').join('')+'</div><div class="row packfoot"><div id="packcount"></div>'+btn('launchPacks','洗牌开局',true,'gold')+'</div>')
 const update=()=>{
  const keys=packSelection(),missing=+$('pn').value+1-keys.length
  const ok=$('ps').value!==''&&$('ps').checkValidity()
  $('packcount').textContent='主牌 '+poolFor(keys).length+' 张　·　星神 '+godsFor(keys).length+' 位　·　'+(!ok?'请输入有效种子':missing>0?'再选 '+missing+' 包':missing<0?'请取消 '+(-missing)+' 包':'已选 '+keys.length+' 包')
  modal.querySelector('[data-act="launchPacks"]').disabled=!!missing||!ok
 }
 function select(keys){for(const el of modal.querySelectorAll('#packgrid input'))el.checked=keys.includes(+el.value);update()}
 const roll=()=>select(randomPacks(+$('pn').value,+$('ps').value))
 $('pn').onchange=roll;$('ps').oninput=roll
 $('roll').onclick=()=>{$('ps').value=Math.floor(Math.random()*1000000);roll()}
 for(const e of modal.querySelectorAll('#packgrid input'))e.onchange=update
 if(s.packs)select(s.packs);else roll()
}
function gallery(ids,title){
 openPanel(title,'<input id="filter" style="width:100%" placeholder="搜索名字、阵营、命途、技能、版本或编号"><div id="gallery" class="gallery"></div>')
 const update=()=>{const term=$('filter').value.trim().toLowerCase()
 $('gallery').innerHTML=ids.filter(id=>[id,nameOf(id),tagline(id),card(id).skills,card(id).version].join(' ').toLowerCase().includes(term)).map(id=>face(id,'zoom')).join('')||'没有匹配项'}
 $('filter').oninput=update;update()
}
const options=(data,v)=>data.map(([k,t])=>'<option value="'+k+'" '+(k==v?'selected':'')+'>'+t+'</option>').join('')
function tools(){
 const z=zones(s),names={deck:'主牌堆',pile:'弃牌堆',stock:'衍生物',out:'移出 / 叠放'}
 s.players.forEach((p,i)=>{names['h'+i]=seat(i)+'手牌';names['t'+i]=seat(i)+'编队'})
 const rows=Object.entries(z).flatMap(([k,ids])=>ids.map((id,i)=>[id,names[k]+' '+(i+1)+'　'+nameOf(id)+'　'+card(id).power+'　'+(card(id).path||'')]))
 const current=rows.some(([i])=>i===chosen)?chosen:rows[0][0]
 openPanel('调试台 · 手动结算','<div class="control"><input id="query" placeholder="按牌名或区域检索">'+btn('shuffle','洗主牌堆')+btn('extra',s.again?'取消额外回合':'追加回合',!s.extra&&!active(s).passes)+'</div><select id="edit" size="8"></select><div id="hint"></div><div class="control"><select id="dest">'+options(Object.entries(names),'t'+s.turn)+'</select>'+btn('move','移入所选区域',true,'gold')+btn('bottom','移至牌堆底')+btn('first','优先加入编队')+'</div><div class="control"><input id="mark" type="number" style="width:95px" value="1">'+btn('add','加减战力')+btn('lock','锁定至该值')+btn('mute','切换失效')+btn('clear','清除修正')+'<select id="wardBy" aria-label="护盾来源">'+options([[26,'杰帕德'],[99,'长夜月'],[100,'丹恒·腾荒'],[115,'真珠'],[0,'其他来源']],chosen)+'</select>'+btn('ward','放置护盾')+btn('unward','移除护盾')+btn('cleanse','净化负面标记')+'<select id="element" aria-label="追加属性">'+options(elements.map(e=>[e,e]),'火')+'</select>'+btn('addElement','追加属性')+btn('guard','切换保护')+'<select id="relation" aria-label="关联目标">'+options(s.players.flatMap((q,k)=>q.team.map(i=>[i,seat(k)+' · '+nameOf(i)])),0)+'</select>'+btn('echo','复制目标战力')+btn('watch','标记队友离场')+'</div><small>移至主牌堆或弃牌堆时放在顶端。优先加入用于调整跳过时的手牌顺序。调试操作可越过普通行动限制。</small><hr><div class="control"><select id="who">'+options(s.players.map((p,i)=>[i,seat(i)]),s.turn)+'</select><input id="delta" type="number" style="width:90px" value="1">'+btn('bonus','修正队伍总分')+'</div>')
 const fill=()=>{$('edit').innerHTML=options(rows.filter(([id,t])=>t.includes($('query').value)),current);if($('edit').selectedIndex<0&&$('edit').length)$('edit').selectedIndex=0;hint()}
 const hint=()=>{let i=+$('edit').value;$('hint').innerHTML=i?'<em>'+nameOf(i)+'</em>　修正 '+(s.mod[i]||0)+'　锁定 '+(s.lock[i]??'无')+(s.off[i]?'　已失效':'')+details(i):'无匹配结果'}
 $('query').oninput=fill;$('edit').onchange=hint;fill()
}
document.addEventListener('click',e=>{
 const el=e.target.closest('[data-act]');if(!el||el.disabled)return
 const a=el.dataset.act,v=+el.dataset.value,p=active(s)
 if(a==='close')return modal.close()
 if(a==='offer'){
  const can=s.phase==='action'&&!p.god&&!p.passes&&availableGods(s).includes(v)
  return openPanel(nameOf(v)+' · '+card(v).path,'<div class="god-detail"><img src="'+card(v).image+'"><div>'+details(v,true)+'<p>'+godPrompt(s,p,v)+'</p>'+(can?btn('claim',seat(s.turn)+'认领 · 消耗 1 次行动',true,'gold',v):'')+'</div></div>')
 }
 if(a==='claim'){modal.close();return deskAction('claim',v)}
 if(a==='seat'){focusSeat=v;return render()}
 if(a==='toggleAll'&&s.phase==='draft'){s.marked=s.marked?.length===5?[]:p.hand.slice();return render()}
 if(a==='pick'){
  if(s.phase==='draft'&&p.hand.includes(v)){
   s.marked??=[]
   s.marked=s.marked.includes(v)?s.marked.filter(x=>x!==v):[...s.marked,v]
  }
  chosen=v;return render()
 }
 if(a==='zoom'){
  const prev=modal.open?modal.innerHTML:'',scroll=modal.scrollTop,query=modal.querySelector('.discard-query')?.value
  openPanel(nameOf(v),'<img class="full" src="'+card(v).image+'">'+details(v,true)+btn('select','选中并返回桌面',true,'gold',v))
  if(prev)modal.querySelector('[data-act=close]').onclick=ev=>{ev.stopPropagation();if(query!=null){modal.innerHTML=prev;modal.querySelector('.discard-query').value=query}else gallery([...main,...supplyIds,...list(68,77)],'牌库 · 96 角色 / 13 衍生物 / 10 星神');modal.scrollTop=scroll}
  return
 }
 if(a==='select'){chosen=v;modal.close();return render()}
 if(a==='catalog')return gallery([...main,...supplyIds,...list(68,77)],'牌库 · 96 角色 / 13 衍生物 / 10 星神')
 if(a==='pile')return openPanel(Piles.title(s),Piles.panel(s,true))
 if(a==='deckInfo')return gallery(s.packs?poolFor(s.packs):main,'本局全部主牌 · 牌堆剩余 '+s.deck.length+' 张')
 if(a==='tools'&&s.phase!=='recruit')return tools()
 if(a==='legend')return openPanel('标记速查','<article class="rules">'+RULES.split('## 6　标记速查')[1].split('## ')[0].split('\n').filter(Boolean).map(l=>ruleLine(l,esc)).join('')+'</article>')
 if(a==='rules')return openPanel('说明书', '<article class="credits"><p>《指尖寰宇》是 Keyan Zhang 制作的非官方同人桌游，仅供免费试玩与交流，不作商业用途。</p><p>本作使用的角色名称、形象、立绘、图标和背景等素材来自米哈游《崩坏：星穹铁道》。相关素材及联动内容的权利归米哈游及各自权利人所有。</p><p>桌游规则、卡牌数值和技能效果为同人设计，与原作游戏内容有所不同。</p></article><article class="rules">'+btn('legend','标记速查')+RULES.split('\n').map(l=>l.startsWith('#')?'<h2>'+l.replace(/^#+ /,'')+'</h2>':ruleLine(l,esc)).join('')+'</article>')
 if(a==='history')return openPanel('行动记录',btn('export','保存对局记录')+s.log.map(esc).map(t=>'<p>'+t+'</p>').join(''))
 if(a==='export'){
  const link=document.createElement('a');link.href=URL.createObjectURL(new Blob([JSON.stringify({...s,score:s.players.map(x=>score(s,x))},null,2)],{type:'application/json'}))
  link.download='指尖寰宇-'+s.seed+'-'+s.step+'.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000);return
 }
 if(a==='tools'&&s.phase==='recruit')return note('请先完成寻访，或撤销本次寻访。')
 if(a==='packs')return packPanel()
 if(a==='roster')return gallery(poolFor(s.packs),'本局主牌 · '+poolFor(s.packs).length+' 张')
 if(a==='launchPacks'){
  const keys=packSelection(),game=setup(+$('pn').value,+$('ps').value,'draw',$('pg').checked,undefined,keys)
  modal.close();focusSeat=0;chosen=game.players[0].hand[0];return change(()=>{s=game})
 }
 if(a==='new')return openPanel('新对局 · 全牌池','<div id="opts">'+btn('packs','试用阵营组局',true,'jade')+'<label>玩家人数<select id="num">'+options([2,3,4].map(n=>[n,n+' 人']),s.n)+'</select></label><small>双人和三人 8 回合 · 四人 7 回合 · 开启星神每人多一回合</small><label>起手方式<select id="mode">'+options([['draw','随机 · 5 张调度一次'],['preset','教学 · 原版四组'],['test','扩展 · 新牌试组']],'draw')+'</select></label><label>随机种子<input id="seed" type="number" value="'+(Date.now()%1000000)+'"></label><label><input id="god" style="display:inline;width:auto" type="checkbox" checked> 启用星神共鸣（公开认领）</label>'+btn('start','开始对局',true,'gold')+'</div>')
 if(a==='fetch'||a==='skipSearch')return change(()=>{
  if(a==='fetch'){
   const x=+$('target').value
   resolveRecruit(s,s.searchBy,x)
   if(x)chosen=x
  }
  delete s.searchBy
 })
 if(a==='undo'){if(undo.length){s=undo.pop();focusSeat=s.turn;chosen=s.phase==='recruit'?s.deck[0]:active(s).hand[0]||active(s).team[0];render()}return}
 if(a==='restart'||a==='start'){
  const game=a==='restart'?setup(s.n,s.seed,s.mode,s.gods,undefined,s.packs):setup(+$('num').value,+$('seed').value,$('mode').value,$('god').checked)
  modal.close();chosen=game.players[0].hand[0];focusSeat=0;return change(()=>{s=game})
 }
 if(modal.open){
  const id=+$('edit').value,d=$('dest').value,m=+$('mark').value,who=+$('who').value,delta=+$('delta').value
  if(!id&&!['shuffle','extra','bonus'].includes(a))return
  modal.close();return change(()=>{
   if(a==='move')move(s,id,d)
   if(a==='bottom'){move(s,id,'deck');if(s.deck[0]===id)s.deck.push(s.deck.shift())}
   if(a==='first'&&p.hand.includes(id)){p.hand.splice(p.hand.indexOf(id),1);p.hand.unshift(id)}
   if(a==='shuffle')shuffle(s,s.deck)
   if(a==='add'){
    s.negative??={}
    if(m<0)s.negative[id]=(s.negative[id]??Math.min(s.mod[id]||0,0))+m
    s.mod[id]=(s.mod[id]||0)+m
   }
   if(a==='addElement'){
    if(!s.players.some(q=>q.team.includes(id)))throw Error('请先选择编队中的队员')
    const attr=$('element').value
    if(!addElement(s,id,attr))throw Error('目标已有该属性')
   }
   if(['echo','watch','guard'].includes(a)){
    const target=+$('relation').value
    const team=s.players.find(q=>q.team.includes(id))
    if(!team)throw Error('请选择编队中的队员')
    s[a]??={}
    if(a==='guard'){if(s.guard[id])delete s.guard[id];else s.guard[id]=true}
    else{
     if(!target||target===id||team.team.includes(target)!==(a==='watch'))throw Error(a==='watch'?'请选择另一名己方队员':'请选择一名对手队员')
     if(a==='echo'&&(s.echo[target]||Object.values(s.echo).includes(id)))throw Error('不能连锁复制战力')
     s[a][id]=target
    }
   }
   if(a==='ward'){
    s.shield??={}
    s.shield[id]=+$('wardBy').value||-1
   }
   if(a==='unward'&&s.shield)delete s.shield[id]
   if(a==='cleanse'){
    s.mod[id]=(s.mod[id]||0)-(s.negative?.[id]??Math.min(0,s.mod[id]||0))
    if(s.negative)delete s.negative[id]
   }
   if(a==='lock')s.lock[id]=m
   if(a==='clear')for(const marks of [s.addedElements,s.negative,s.mod,s.off,s.lock,s.shield,s.guard,s.watch,s.echo])if(marks)delete marks[id]
   if(a==='mute')s.off[id]=!s.off[id]
   if(a==='extra')s.again=!s.again
   if(a==='bonus')s.players[who].bonus+=delta
   s.log.push('手动 · '+el.textContent+' '+(a==='bonus'?seat(who)+' '+delta:['shuffle','extra'].includes(a)?'':nameOf(id)+' '+(a==='addElement'?$('element').value:a==='move'?$('dest').selectedOptions[0].textContent:['add','lock'].includes(a)?m:'')))
   if(id)chosen=id
  })
 }
 deskAction(a)
})
function deskAction(a,id=chosen){
 change(()=>{
  chosen=id
  const played=a==='play'?chosen:a==='drop'&&s.phase==='space'?s.pending:0
  if(a==='draft'){
   action(s,a,s.marked||[])
   delete s.marked
  }else action(s,a,chosen)
  if(s.phase==='resolve'&&trailblazers.includes(played))s.searchBy=played
  if(s.phase==='resolve'&&played===40){
   const p=active(s)
   s.log.push(p.topazUsed?'托帕检索本局已用，不能再次发动':'托帕检索 · 请在调试台结算，本局限一次')
   p.topazUsed=true
  }
  if(a==='finish')delete s.searchBy
 })
}
render()
