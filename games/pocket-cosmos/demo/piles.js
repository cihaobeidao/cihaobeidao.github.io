'use strict'
function roundBadge(s){
 const n=Math.min(active(s).round+(s.extra?0:1),s.limit),last=!s.extra&&n===s.limit
 const text=s.extra?'额外回合':last?'最后回合':'第 '+n+' 回合'
 return '<span class="round-badge'+(last?' last':s.extra?' bonus':'')+'" role="status"><b>'+text+'</b><small>'+n+' / '+s.limit+'</small></span>'
}
const godColors=['#ff9263','#f1bd67','#a2dfff','#77d2ff','#68e4ac','#b699ff','#fc829d','#ff84c0','#f6cb90','#81ebe2']
function godArt(id){
 return '<i class="god-art"><img src="'+CARDS[id].image+'" alt=""></i>'
}
// 两个桌面共用公开星神区，只按当前编队预览，不读取任何人的手牌。
function godRow(s,p,desk=false){
 if(!s.gods)return ''
 const ids=availableGods(s)
 const labels=desk?'data-act="offer" data-value':'data-op="offer" data-v'
 const preview=s.phase==='action'&&!p.god&&!p.passes
 const label=preview&&p===active(s)?'认领星神':s.phase==='draft'?'本局星神':'可选星神'
 if(!ids.length)return ''
 return '<div class="god-row"><strong>'+label+'</strong>'+ids.map(id=>{
  const c=CARDS[id],v=preview?resonance(s,{...p,god:id}):0
  return '<button '+labels+'="'+id+'" style="--god-color:'+godColors[id-68]+'" title="'+c.name+' · '+c.skills[0]+'">'+godArt(id)+'<span>'+c.name+'</span>'+(v?'<b class="'+(v>=4?'lit':'')+'">+'+v+'</b>':'')+'</button>'
 }).join('')+'</div>'
}
function godPrompt(s,p,id){
 if(p.god)return '已认领'+CARDS[p.god].name+'，本局不能更换。'
 if(s.phase==='draft')return '调度结束后，可在自己的回合花一个行动认领。'
 const value=resonance(s,{...p,god:id})
 return '当前编队共鸣 +'+value+'。共鸣随编队变化，达到 +4 后寻访五选一。只剩你行动时固定二选一。每人限领一位，不能更换。'
}
// Both tables and the reference page share labels, colors and rule text.
const markTypes={'−3':'minus','+3':'plus','锁 5':'lock','盾':'shield','护':'guard','失':'mute','+风':'element','仿':'echo','记':'watch','叠':'under','连携':'bond'}
const markRules=Object.fromEntries(RULES.split('\n').map(line=>line.split('　')).filter(([code])=>Object.hasOwn(markTypes,code)).map(([code,txt])=>[markTypes[code],txt]))
function ruleLine(line,escape){
 const [code,txt]=line.split('　'),type=markTypes[code]
 return type&&txt?'<p class="mark-rule"><i class="mark-token '+type+'-chip">'+code+'</i>'+escape(txt)+'</p>':'<p>'+escape(line)+'</p>'
}
function marksOn(s,id){
 if(!s)return []
 const marks=[],add=(type,code,desc)=>marks.push({type,code,desc})
 const neg=Math.min(0,s.negative?.[id]??s.mod?.[id]??0),pos=(s.mod?.[id]||0)-neg
 const name=x=>CARDS[x]?.name||'其他来源'
 if(neg)add('minus','−'+(-neg),'负面标记 −'+(-neg))
 if(pos>0)add('plus','+'+pos,'正面标记 +'+pos)
 if(s.lock?.[id]!=null)add('lock','锁 '+s.lock[id],'战力锁定 '+s.lock[id])
 if(s.shield?.[id])add('shield','盾','护盾 · '+name(s.shield[id])+'施加')
 if(s.guard?.[id])add('guard','护','保护 · 对手战技不能指定')
 if(s.off?.[id])add('mute','失','技能失效')
 const attrs=(s.addedElements?.[id]||[]).filter(e=>elements.includes(e))
 if(attrs.length)add('element','+'+attrs[0]+(attrs.length>1?'…':''),'追加属性 '+attrs.join('、'))
 for(const type of ['echo','watch'])for(const [by,to] of Object.entries(s[type]||{})){
  if(id!==+by&&id!==to)continue
  if(type==='echo')add(type,'仿',id===to?'战力被'+name(by)+'复制':'复制'+name(to)+'的战力')
  else add(type,'记',id===to?'被'+name(by)+'标记':'标记了'+name(to))
 }
 if(id===37&&s.under)add('under','叠','下方叠放 '+name(s.underId||1))
 return marks
}
function markBadge(s,id){
 const marks=marksOn(s,id)
 if(!marks.length)return ''
 const visible=marks.length>3?marks.slice(0,2).concat({type:'more',code:'…'+(marks.length-2)}):marks
 return '<span class="mark-stack" aria-label="'+marks.map(m=>m.desc).join('，')+'">'+visible.map(m=>'<i class="mark-token '+m.type+'-chip">'+m.code+'</i>').join('')+'</span>'
}
function markDetails(s,id,full=false){
 if(!s)return ''
 const list=marksOn(s,id),p=s.players.find(q=>q.team.includes(id))
 if(full&&p&&bond(s,p,id))list.push({type:'bond',desc:bond(s,p,id)})
 if(id===91&&p)list.push({type:'element',desc:'对手单队最多 '+rivalElements(s,p)+' 种属性'})
 if(!list.length)return ''
 return '<div class="mark-details'+(full?' expanded':'')+'">'+list.map(({type,desc})=>'<div><i class="mark-token '+type+'-chip">'+desc+'</i>'+(full?'<small>'+markRules[type].split('。').slice(1).join('。')+'</small>':'')+'</div>').join('')+'</div>'
}
// Both tables expose only the draw count and public discards. Never render draw order.
const Piles=(()=>{
 const face=i=>'<span class="pile-art"><img alt="" src="'+CARDS[i].image+'"></span>'
 const symbol='<svg viewBox="0 0 32 36" aria-hidden="true"><rect x="3" y="6" width="20" height="28" rx="3" transform="rotate(-9 13 20)"/><rect x="8" y="2" width="21" height="29" rx="3"/><path d="m18.5 6 2 7.5 5.5 3-5.5 2.5-2 8-2-8-5.5-2.5 5.5-3Z"/></svg>'
 function bar(state,desk=false){
  const n=state.deck.length,d=state.pile.length,top=state.pile[0],draft=state.phase==='draft'
  const badge=(label,count)=>'<span class="pile-label">'+label+'</span><strong>'+count+'</strong>'
  const content=draft?'待洗混':!top?'暂无弃牌':CARDS[top].name
  const tip=n===0?'主牌堆已空':state.phase==='action'?'主牌堆剩余 '+n+' 张，本回合寻访可看 '+Math.min(n,searchSize(state))+' 张':'查看本局角色名单'
  return '<div class="piles" role="group" aria-label="公共牌区">'+
   '<button class="pile-button stock-count'+(n<=4?' low':'')+'" '+(desk?'data-act="deckInfo"':'data-op="packs"')+' title="'+tip+'">'+symbol+badge('主牌堆',n)+'</button>'+
   '<button class="pile-button bin-count" '+(desk?'data-act':'data-op')+'="pile" title="查看弃牌堆，按从顶到底排列">'+badge('弃牌堆',d)+
   '<span class="pile-top">'+(top&&!draft?face(top)+'<span class="pile-label">堆顶</span>':'')+'<span class="top-name">'+content+'</span></span><span class="pile-arrow" aria-hidden="true">›</span></button></div>'
 }
 function title(state){return '弃牌堆 · '+state.pile.length+' 张'}
 function panel(state,desk=false){
  if(state.phase==='draft')return '<p>起手选牌时，每人可以调度一次。全员补足 5 张后，换出的牌混洗组成公共弃牌堆。无人换牌时，弃牌堆起始为空。</p>'
  if(!state.pile.length)return '<p>弃牌堆为空，暂时无法接应。</p>'
  const rows=state.pile.map((id,i)=>{
   const c=CARDS[id]
   const attrs=desk?'data-act="zoom" data-value="'+id+'"':'data-op="zoom" data-v="'+id+'"'
   return '<button class="discard-row'+(i===0?' first-discard':'')+'" '+attrs+' data-id="'+id+'">'+
    '<span class="pile-index">'+(i===0?'堆顶':String(i+1).padStart(2,'0'))+'</span>'+face(id)+
    '<span class="discard-info"><strong>'+c.name+'</strong><span>'+[c.element,c.path,...c.tags].filter(Boolean).join(' · ')+'</span></span>'+
    '<span class="pile-power" title="基础战力">'+c.power+'</span></button>'
  }).join('')
  return '<div class="pile-controls"><input type="search" class="discard-query" placeholder="搜索角色、命途、阵营或技能" aria-label="搜索弃牌" autocomplete="off"><span>从顶到底 · 基础战力</span></div>'+
   '<div class="discards">'+rows+'</div><p class="discard-empty" hidden>没有匹配的弃牌。</p>'
 }
 document.addEventListener('input',e=>{
  if(!e.target.matches('.discard-query'))return
  const box=e.target.closest('dialog'),term=e.target.value.trim().toLowerCase()
  let count=0
  for(const row of box.querySelectorAll('.discard-row')){
   const c=CARDS[row.dataset.id]
   row.hidden=![c.name,c.element,c.path,...c.tags,...c.skills].join(' ').toLowerCase().includes(term)
   if(!row.hidden)count++
  }
  box.querySelector('.discard-empty').hidden=count>0
 })
 return {bar,title,panel}
})()
