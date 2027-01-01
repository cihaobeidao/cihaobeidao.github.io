'use strict'
// Render committed public targets, never inferred aura changes or unconfirmed choices.
const SkillFx=(()=>{
 const tones={harm:'#ff796c',gain:'#50f3c7',ward:'#76cbff',other:'#ffd784'}
 function describe(routes,names,effects){
  const groups=new Map()
  for(const {from,to,note} of routes||[]){
   if(!groups.has(from))groups.set(from,[])
   const value=effects?.get(to)?.[1]
   const label=names(to)+(note?'（'+note+'）':'')+(value&&value!==note?' '+value:'')
   groups.get(from).push(label)
  }
  return [...groups].map(([id,list])=>{
   const own=effects?.get(id)?.[1]
   return names(id)+' → '+list.join('、')+(own&&groups.size===1?'　·　自身 '+own:'')
  }).join('　·　')
 }
 function path(a,b){
  const dx=b.x-a.x,dy=b.y-a.y
  // Same-row casts arch above the other portraits. Cross-row shots bend away from the centre.
  const same=Math.abs(dy)<8
  const x=a.x+(same?Math.sign(dx)*a.w*.13:0)
  const y=a.y+(same?-a.h*.11:Math.sign(dy)*a.h*.13)
  const u=b.x-(same?Math.sign(dx)*b.w*.12:0)
  const v=b.y+(same?-b.h*.15:-Math.sign(dy)*b.h*.14)
  const bend=Math.min(90,Math.hypot(dx,dy)*.18)
  const cx=(x+u)/2+(same?0:(dx>=0?-1:1)*bend)
  const cy=(y+v)/2-(same?Math.min(a.h*.95,Math.abs(dx)*.48+18):0)
  // The quadratic curve lies inside the bounds of its three control points.
  // Keep each animated SVG local to that region, especially for multi-target skills.
  const left=Math.floor(Math.min(x,cx,u))-6,top=Math.floor(Math.min(y,cy,v))-6
  const width=Math.ceil(Math.max(x,cx,u))-left+6,height=Math.ceil(Math.max(y,cy,v))-top+6
  const d='M '+(x-left)+' '+(y-top)+' Q '+(cx-left)+' '+(cy-top)+' '+(u-left)+' '+(v-top)
  return {d,left,top,width,height,x:x-left,y:y-top,u:u-left,v:v-top}
 }
 function exitLabel(after,id){
  if(after.pile.includes(id))return '弃置'
  if(after.players.some(q=>q.hand.includes(id)))return '回手'
  if(after.stock.includes(id))return '归还'
  if(after.deck.includes(id))return '回牌堆'
  return '离场'
 }
 // Positions are measured once, relative to the current board. A hidden hand
 // receives a card back with no image URL, identifier or readable label.
 function transfer(board,source,target,face,kind,delay,duration){
  if(!source||!target)return 0
  const a=source.getBoundingClientRect?.()||source,b=target.getBoundingClientRect()
  if(!a.width||!b.width)return 0
  const r=board.getBoundingClientRect(),el=document.createElement('div')
  const point=box=>[box.left-r.left+box.width/2,box.top-r.top+box.height/2]
  const [x,y]=point(a),[u,v]=point(b)
  const width=box=>Math.max(28,Math.min(box.width,box.height*.6,170))
  const w=width(a),z=width(b),mid=Math.max(w,z,Math.min(100,r.width*.13))
  const frame=(left,top,size,tilt)=>'translate('+left+'px,'+top+'px) translate(-50%,-50%) rotate('+tilt+'deg) scale('+size/mid+')'
  el.className='card-flight flight-'+kind
  el.setAttribute('aria-hidden','true')
  el.style.width=mid+'px'
  const back=document.createElement('i')
  back.textContent='✦';el.append(back)
  const timing={delay,duration,easing:'cubic-bezier(.25,.62,.32,1)',fill:'both'}
  if(face){
   const img=document.createElement('img')
   img.src=CARDS[face].image;img.alt='';el.append(img)
   if(kind==='draw'){
    img.animate([{opacity:0},{opacity:0,offset:.37},{opacity:1,offset:.55},{opacity:1}],timing)
    back.animate([{opacity:1},{opacity:1,offset:.37},{opacity:0,offset:.55},{opacity:0}],timing)
   }else back.remove()
  }
  board.append(el)
  const lift=Math.min(74,Math.hypot(x-u,y-v)*.23)
  const animation=el.animate([
   {opacity:0,transform:frame(x,y,w,0)},
   {opacity:1,offset:.09,transform:frame(x+(u-x)*.05,y+(v-y)*.05-lift*.15,w,0)},
   {opacity:1,offset:.5,transform:frame((x+u)/2,(y+v)/2-lift,mid,u>x?8:-8)},
   {opacity:1,offset:.93,transform:frame(u,v,z,0)},
   {opacity:0,transform:frame(u,v,z,0)}
  ],timing)
  animation.onfinish=()=>el.remove()
  const image=target.querySelector('img')
  if(image&&face&&image.getAttribute('src')===CARDS[face].image){
   image.animate([{opacity:0},{opacity:1}],{duration:65,delay:delay+duration*.86,fill:'backwards'})
  }
  return delay+duration
 }
 function handMoves(board,before,after,cmd,origins,quick,delay){
  const stock=board.querySelector('.table-stack[data-op=draw],.stock-count')
  const pile=board.querySelector('.table-stack[data-op=pile],.bin-count')
  const hand=(k,id)=>k===0?board.querySelector('.handcard[data-v="'+id+'"]'):
   board.querySelector('[data-seat="'+k+'"] .seatTitle>small:last-child')
  let end=0,step=0
  const fly=(a,b,id,kind)=>{
   end=Math.max(end,transfer(board,a,b,id,kind,delay+step,quick?180:470))
   step+=quick?50:135
  }
  for(const [k,p] of after.players.entries()){
   for(const id of p.hand){
    if(before.deck.includes(id))fly(stock,hand(k,id),k?0:id,'draw')
    else if(before.pile.includes(id))fly(pile,hand(k,id),k?0:id,'recover')
   }
  }
  for(const id of after.pile.slice().reverse()){
   if(before.pile.includes(id))continue
   const k=before.players.findIndex(p=>p.hand.includes(id))
   if(k>=0)fly(k?hand(k,id):origins.get(id),pile,id,'discard')
   else if(before.deck.includes(id)){
    if(cmd[0]==='draw'&&before.turn!==0){
     const owner=hand(before.turn,id)
     fly(stock,owner,0,'draw');step+=quick?120:330
     fly(owner,pile,id,'discard')
    }else fly(stock,pile,id,'discard')
   }
  }
  return end
 }
 // Preserve the old formation through the impact. Never aim at a survivor
 // that happens to inherit the removed card's index in the committed team.
 function reserveExits(board,before,after,cards,quick,waiting){
  const groups=[]
  for(const [k,p] of before.players.entries()){
   const gone=p.team.filter(id=>!cards.has(id))
   if(!gone.length)continue
   const row=board.querySelector('[data-seat="'+k+'"] .team')
   const original=[...row.children],cap=original.length
   const staged=p.team.map(id=>{
    if(!gone.includes(id))return after.players[k].team.includes(id)?cards.get(id):null
    const el=document.createElement('div')
    el.className='slot departing'
    el.dataset.leaving=id
    el.setAttribute('aria-hidden','true')
    const img=document.createElement('img')
    img.src=CARDS[id].image;el.append(img)
    const name=document.createElement('small')
    name.textContent=waiting?CARDS[id].name:exitLabel(after,id);el.append(name)
    if(!waiting)el.classList.add('pending-exit')
    cards.set(id,el)
    return el
   }).filter(Boolean)
   for(const el of original)if(el.matches('.piece')&&!staged.includes(el)){
    const id=+el.dataset.v
    if(waiting&&after.history.at(-1)?.filled?.includes(id)){waiting.add(id);continue}
    staged.push(el)
   }
   for(const el of original)if(el.matches('.slot')&&staged.length<cap)staged.push(el)
   while(staged.length<cap){
    const blank=document.createElement('div')
    blank.className='slot'
    blank.textContent='✧'
    staged.push(blank)
   }
   row.style.setProperty('--cap',staged.length)
   row.replaceChildren(...staged)
   groups.push({row,original,gone})
  }
  return (hits,end,arrive)=>{
   const lower=underCard(before)
   const released=lower&&after.pile.includes(lower)?transfer(board,cards.get(37),board.querySelector('.discard-stack .table-stack'),lower,'discard',hits.get(37)||0,quick?160:440):0
   if(!groups.length)return released
   const scale=quick ? .33 : 1,fade=450*scale,slide=245*scale
   const impact=Math.max(0,...hits.values())
   const start=impact+340*scale
   const close=Math.max(start+fade,end-80*scale)
   for(const {gone} of groups)for(const id of gone){
    const el=cards.get(id),hand=exitLabel(after,id)==='回手'
    const owner=hand?after.players.findIndex(p=>p.hand.includes(id)):-1
    const dest=hand?board.querySelector(owner===0?'.handcard[data-v="'+id+'"]':'[data-seat="'+owner+'"] .seatTitle>small:last-child'):
     after.pile.includes(id)?board.querySelector('.table-stack[data-op=pile]'):null
    if(dest){
     transfer(board,el,dest,id,hand?'return':'discard',start,fade)
     el.animate([{opacity:1},{opacity:0}],{delay:start,duration:50*scale,fill:'forwards'})
     continue
    }
    el.animate([{opacity:1,transform:'none'},{opacity:0,transform:'translateY('+(hand?'-':'')+'25%) scale(.78)'}],
     {delay:start,duration:fade,easing:'ease-in',fill:'forwards'})
   }
   setTimeout(()=>{
    if(!board.isConnected)return
    const moved=groups.flatMap(g=>g.original.filter(el=>el.matches('.piece')&&el.isConnected))
    const old=moved.map(el=>el.getBoundingClientRect())
    for(const {row,original} of groups){
     row.style.setProperty('--cap',original.length)
     row.replaceChildren(...original)
    }
    for(const id of waiting)arrive(id)
    const next=moved.map(el=>el.getBoundingClientRect())
    moved.forEach((el,i)=>{
     const dx=old[i].left-next[i].left,dy=old[i].top-next[i].top
     if(Math.abs(dx)+Math.abs(dy)>1)el.animate([{transform:'translate('+dx+'px,'+dy+'px)'},{transform:'none'}],{duration:slide,easing:'ease-out'})
    })
   },close)
   return close+(waiting.size?830*scale:slide)
  }
 }
 function draw(board,routes,cards,effects,quick){
  const hits=new Map(),launches=new Map()
  const scale=quick ? .33 : 1
  let end=0
  if(!board||!routes.length)return {hits,launches,end}
  const rect=board.getBoundingClientRect(),positions=new Map()
  const layer=document.createElement('div')
  layer.className='skill-layer'
  layer.setAttribute('aria-hidden','true')
  // Departing cards still occupy their own slots until the last impact.
  function locate(id){
   if(positions.has(id))return positions.get(id)
   const node=cards.get(id)
   if(!node)return null
   const r=node.getBoundingClientRect()
   const box={x:r.left-rect.left+r.width/2,y:r.top-rect.top+r.height/2,w:r.width,h:r.height}
   positions.set(id,box)
   return box
  }
  for(const [index,{from,to}] of routes.entries()){
   const a=locate(from),b=locate(to)
   if(!a||!b||from===to)continue
   const {d,left,top,width,height,x,y,u,v}=path(a,b)
   const kind=effects.get(to)?.[0]||'other'
   const start=Math.max((110+Math.min(index,4)*95)*scale,hits.get(from)||0)
   const fly=440*scale,hit=start+fly
   hits.set(to,hit)
   if(!launches.has(from))launches.set(from,start)
   end=Math.max(end,hit+790*scale)
   const beam=document.createElement('div')
   beam.className='skill-route '+kind
   beam.dataset.from=from;beam.dataset.to=to
   beam.style.cssText='--ray:'+tones[kind]+';--start:'+start+'ms;--fly:'+fly+'ms;--hit:'+hit+'ms;--fade:'+400*scale+'ms'
   Object.assign(beam.style,{left:left+'px',top:top+'px',width:width+'px',height:height+'px'})
   // Distinct dark edge, coloured trail and bright core stay legible over light artwork.
   beam.innerHTML='<svg class="route-path"><path class="ray-edge" pathLength="1" d="'+d+'"/><path class="ray-colour" pathLength="1" d="'+d+'"/><path class="ray-core" pathLength="1" d="'+d+'"/></svg>'+
    '<i class="ray-origin" style="left:'+x+'px;top:'+y+'px"></i>'+
    '<i class="ray-head"></i><i class="ray-hit" style="left:'+u+'px;top:'+v+'px"></i>'
   beam.querySelector('.ray-head').style.offsetPath='path("'+d+'")'
   layer.append(beam)
  }
  if(end){
   board.append(layer)
   setTimeout(()=>layer.remove(),end+30)
  }
  return {hits,launches,end}
 }
 // Store only public faces and numeric deltas. In particular, a search never
 // records its options or the identity of the card that went into a hand.
 function summary(before,after,cmd,routes,entrants,effects){
  const k=before.turn,p=after.players[k],prev=before.players[k],kind=cmd[0]
  const lead=kind==='play'||kind==='claim'?cmd[1]:kind==='take'?before.pile[0]:0
  const rows=new Map()
  const team=(state,i)=>state.players.find(q=>q.team.includes(i))
  function add(i,label='',tone='other'){
   if(!i||rows.has(i))return
   const now=team(after,i),prior=team(before,i)
   const [color,change]=effects.get(i)||[]
   const inactive=now&&after.off[i]&&!before.off[i]&&trailblazers.includes(i)
   const tags=[label,inactive?change?.replace('失效','同行失效'):change].filter(Boolean)
   if(!tags.length)tags.push(now?'入队':'离场')
   rows.set(i,{id:i,seat:(now||prior)?.seat,text:[...new Set(tags)].join(' · '),tone:inactive?'harm':color||tone})
  }
  for(const {to,note} of routes)add(to,team(before,to)&&!team(after,to)?exitLabel(after,to):note||(!effects.has(to)?'目标':''))
  for(const i of entrants)if(i!==lead)add(i,after.history.at(-1).filled?.includes(i)?'补位':CARDS[i].kind==='衍生物'?'召唤':'入队','gain')
  for(const i of after.pile)if(!before.pile.includes(i))add(i,'弃置','harm')
  for(const q of before.players)for(const i of q.team){
   if(!team(after,i))add(i,exitLabel(after,i),'harm')
  }
  for(const [i] of effects)if(i!==lead)add(i)
  const bonus=resonance(after,p)-resonance(before,prev)
  const hand=p.hand.length-prev.hand.length+(kind==='play'?1:0)
  const details=[]
  if(lead&&effects.has(lead))details.push('自身 '+effects.get(lead)[1])
  if(kind==='draw')details.push('看 '+Math.min(searchSize(before),before.deck.length)+' 选 1')
  if(kind==='play'&&hand>0)details.push('手牌 +'+hand)
  if(kind==='claim'||bonus)details.push('共鸣 '+(bonus>=0?'+':'')+bonus)
  if(after.extra&&after.turn===k)details.push('额外回合')
  const from=score(before,prev,false).total,to=score(after,p,false).total
  return {kind,lead,from,to,details,rows:[...rows.values()]}
 }
 return {describe,draw,summary,exitLabel,reserveExits,handMoves}
})()
