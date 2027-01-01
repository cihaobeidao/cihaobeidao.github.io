'use strict'
// Bind only legal moves on the current table. A tap still goes through the normal click handler.
const CardDrag=(()=>{
 let drag=null,blockClick=false
 function bind(source,zones,label,commit){
  const targets=zones.filter(Boolean)
  if(!source||source.disabled||!targets.length)return
  source.classList.add('drag-source')
  if(source.closest('#desk'))source.title=[source.title,'拖动'+label].filter(Boolean).join(' · ')
  source.addEventListener('dragstart',e=>e.preventDefault())
  source.addEventListener('pointerdown',e=>{
   if(drag||!e.isPrimary||e.button!==0||source.matches('.draft .marked'))return
   drag={source,targets,label,commit,id:e.pointerId,x:e.clientX,y:e.clientY}
  })
 }
 function lift(d){
  d.source.setPointerCapture(d.id)
  const ghost=document.createElement('div')
  ghost.className='card-ghost'
  ghost.setAttribute('aria-hidden','true')
  const art=d.source.querySelector('img,svg')
  if(art)ghost.append(art.cloneNode(true))
  const caption=document.createElement('span')
  caption.textContent=d.label
  ghost.append(caption)
  document.body.append(ghost)
  d.ghost=ghost
  document.body.classList.add('card-dragging')
  d.source.classList.add('lifted')
  for(const zone of d.targets)zone.classList.add('drag-zone')
 }
 function hit(d){
  const el=document.elementFromPoint(d.x,d.y)
  return d.targets.find(zone=>zone.contains(el))
 }
 function track(d){
  const zone=hit(d)
  if(zone!==d.over){
   d.over?.classList.remove('drag-over')
   zone?.classList.add('drag-over')
   d.ghost.classList.toggle('ready',!!zone)
   d.over=zone
  }
  const left=d.x>innerWidth-122?d.x-112:d.x+18
  d.ghost.style.transform='translate('+Math.round(left)+'px,'+Math.max(4,Math.min(innerHeight-148,d.y-102))+'px)'
 }
 function tick(){
  const d=drag
  if(!d?.ghost)return
  d.frame=0
  track(d)
  if(!d.scroll||d.over)return
  const direction=d.y<34?-1:d.y>innerHeight-34?1:0
  if(direction){
   const old=scrollY
   window.scrollBy(0,direction*10)
   if(scrollY!==old)d.frame=requestAnimationFrame(tick)
  }
 }
 function cancel(){
  const d=drag
  drag=null
  if(!d?.ghost)return
  blockClick=true
  cancelAnimationFrame(d.frame)
  d.ghost.remove()
  document.body.classList.remove('card-dragging')
  d.source.classList.remove('lifted')
  for(const zone of d.targets)zone.classList.remove('drag-zone','drag-over')
  if(d.source.hasPointerCapture(d.id))d.source.releasePointerCapture(d.id)
 }
 window.addEventListener('pointerdown',e=>{if(e.isPrimary)blockClick=false},true)
 window.addEventListener('pointermove',e=>{
  const d=drag
  if(!d||d.id!==e.pointerId)return
  if(!d.source.isConnected||!(e.buttons&1))return cancel()
  if(!d.ghost){
   if(Math.hypot(e.clientX-d.x,e.clientY-d.y)<(e.pointerType==='touch'?11:7))return
   lift(d)
   d.scroll=!d.source.closest('.choice')
  }
  e.preventDefault()
  d.x=e.clientX;d.y=e.clientY
  if(!d.frame)d.frame=requestAnimationFrame(tick)
 },{passive:false})
 window.addEventListener('pointerup',e=>{
  const d=drag
  if(!d||d.id!==e.pointerId)return
  d.x=e.clientX;d.y=e.clientY
  const valid=d.ghost&&d.source.isConnected&&hit(d)
  cancel()
  if(valid)d.commit()
 })
 window.addEventListener('click',e=>{
  if(blockClick&&e.detail){blockClick=false;e.preventDefault();e.stopImmediatePropagation()}
 },true)
 window.addEventListener('pointercancel',e=>{if(e.pointerId===drag?.id)cancel()})
 window.addEventListener('lostpointercapture',e=>{if(e.target===drag?.source&&drag.ghost)cancel()})
 window.addEventListener('keydown',e=>{if(e.key==='Escape')cancel()})
 window.addEventListener('blur',cancel)
 return {bind,cancel}
})()
