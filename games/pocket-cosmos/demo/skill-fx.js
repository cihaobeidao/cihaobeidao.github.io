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
 function draw(board,before,routes,cards,effects,quick){
  const hits=new Map(),launches=new Map()
  const scale=quick ? .33 : 1
  let end=0
  if(!board||!routes.length)return {hits,launches,end}
  const rect=board.getBoundingClientRect(),positions=new Map()
  const layer=document.createElement('div')
  layer.className='skill-layer'
  layer.setAttribute('aria-hidden','true')
  // Read card positions once. A removed target uses a short-lived portrait in its former slot.
  function locate(id){
   if(positions.has(id))return positions.get(id)
   let node=cards.get(id)
   const gone=!node
   if(gone){
    const k=before.players.findIndex(p=>p.team.includes(id))
    if(k<0)return null
    const row=board.querySelector('[data-seat="'+k+'"] .team')
    if(!row?.children.length)return null
    node=row.children[Math.min(before.players[k].team.indexOf(id),row.children.length-1)]
   }
   const r=node.getBoundingClientRect()
   const box={x:r.left-rect.left+r.width/2,y:r.top-rect.top+r.height/2,w:r.width,h:r.height}
   if(gone){
    const ghost=document.createElement('div')
    ghost.className='departing'
    Object.assign(ghost.style,{left:r.left-rect.left+'px',top:r.top-rect.top+'px',width:r.width+'px',height:r.height+'px'})
    const img=document.createElement('img')
    img.src=CARDS[id].image;ghost.append(img)
    const title=document.createElement('small')
    title.textContent=CARDS[id].name
    ghost.append(title);layer.append(ghost)
    cards.set(id,ghost)
   }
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
 return {describe,draw}
})()
