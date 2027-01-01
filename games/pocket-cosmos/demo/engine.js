'use strict'
const list=(a,b)=>Array.from({length:b-a+1},(_,i)=>a+i)
const main=[...list(1,55),...list(78,118)]
const supplyIds=[...list(56,67),119]
function upgradeSupply(s){
 if(Object.values(zones(s)).some(ids=>ids.includes(119)))return false
 s.stock.push(119)
 return true
}
const hard=id=>[59,60,61,62,64,65,66,67].includes(id)
function shuffle(s,arr){
 for(let i=arr.length-1;i>0;i--){
  s.rand=(Math.imul(1664525,s.rand)+1013904223)>>>0
  const j=Math.floor((i+1)*s.rand/4294967296)
  ;[arr[i],arr[j]]=[arr[j],arr[i]]
 }
 return arr
}
const normalLimit=(n,gods=false)=>(n===4?7:8)+Number(!!gods)
function setup(n=2,seed=4801,mode='preset',gods=true,limit=normalLimit(n,gods),packs=null){
 if(packs&&(mode!=='draw'||packs.length!==n+1||new Set(packs).size!==n+1||packs.some(k=>!Number.isInteger(k)||k<1||k>8)))throw Error('请按人数选包')
 const roster=packs?poolFor(packs):main
 const s={n,seed,limit,packs,rand:seed,mode,gods,players:[],stock:[...supplyIds],pile:[],out:[],turn:0,step:1,extra:false,again:false,mod:{},lock:{},off:{},log:[],phase:mode==='draw'?'draft':'action'}
 // Keep the deck and starting hands identical for comparisons with the same seed.
 shuffle(s,list(68,77)) // 保留原种子的发牌顺序
 if(gods)s.log.push('公开星神 · '+availableGods(s).map(i=>CARDS[i].name).join('、'))
 const sets=[[78,79,80,81],[86,87,88,94],[99,100,101,102],[115,116,117,118]]
 for(let i=0;i<n;i++){
  const hand=mode==='preset'?main.filter(id=>CARDS[id].group===i+1):mode==='test'?sets[i]:[]
  s.players.push({seat:i,hand,team:[],god:0,passes:false,round:0,bonus:0})
 }
 s.deck=shuffle(s,roster.filter(id=>!s.players.some(p=>p.hand.includes(id))))
 if(mode==='draw'){
  s.mulligans=[]
  for(const p of s.players)p.hand=s.deck.splice(0,5)
 }
 s.log.push('种子 '+seed+' · '+n+' 人开局 · '+limit+' 回合')
 if(packs)s.log.push('本局 '+roster.length+' 张 · '+packNames(packs))
 return s
}
const active=s=>s.players[s.turn]
const availableGods=s=>s.gods?(s.packs?godsFor(s.packs):list(68,77)).filter(i=>!s.players.some(p=>p.god===i)):[]
const live=(s,p,id)=>p.team.includes(id)&&!s.off[id]
function baseCapacity(s){return s.n===4?7:8}
const capacity=(s,p)=>baseCapacity(s)+Number(live(s,p,4))
const tag=(id,k,s)=>CARDS[id].tags.includes(k)||id===6&&!s.off[6]
const trainSeats=[[1,37,100],[3,78],[27,110,24]]
const trailblazers=[30,31,50,85,106]
function together(s,p){
 const t=p.team
 if(t.length<5)return false
 // 先留出独立的地区席，再核对三组列车成员。同一张牌不能兼任两个位置。
 const crew=guest=>trainSeats.every(group=>group.some(x=>x!==guest&&t.includes(x)))
 return trailblazers.some(id=>live(s,p,id)&&t.some(x=>x!==id&&tag(x,CARDS[id].tags[1],s)&&crew(x)))
}
function canRecruitFor(id,x){
 return trailblazers.includes(id)&&CARDS[x].kind==='角色'&&!trailblazers.includes(x)&&CARDS[x].power<=7&&
  (CARDS[x].tags.includes('无名客')||CARDS[x].tags.includes(CARDS[id].tags[1]))
}
const recruitPenalty=3
function resolveRecruit(s,by,x){
 const p=active(s)
 if(s.phase!=='resolve'||!p.team.includes(by)||!trailblazers.includes(by))throw Error('无法发动该检索')
 const candidates=[...s.deck,...s.pile].filter(i=>canRecruitFor(by,i))
 if(candidates.length?!candidates.includes(x):!!x)throw Error('该牌不符合检索条件')
 if(x){
  move(s,x,'t'+s.turn)
  s.mod[x]=(s.mod[x]||0)-recruitPenalty
  s.negative??={};s.negative[x]=(s.negative[x]||0)-recruitPenalty
  s.markSources??={}
  ;(s.markSources[x]??=[]).push([by,-recruitPenalty])
 }
 shuffle(s,s.deck)
 s.log.push(CARDS[by].name+' · '+(x?'检索 '+CARDS[x].name+'，战力 −'+recruitPenalty:'未找到目标')+'，已洗主牌堆')
}
const elements=['物理','火','冰','雷','风','量子','虚数']
function elementsOf(s,id){return [CARDS[id].element,...(s.addedElements?.[id]||[])].filter(Boolean)}
function teamElements(s,t){return new Set(t.flatMap(i=>elementsOf(s,i)))}
function addElement(s,id,element){
 if(!elements.includes(element)||elementsOf(s,id).includes(element))return false
 s.addedElements??={}
 ;(s.addedElements[id]??=[]).push(element)
 return true
}
function rivalElements(s,p){
 // Final scoring includes players who have already passed. AI previews use a cloned player.
 return Math.max(0,...(s.players||[]).filter(q=>q!==p&&(p.seat==null?!q.team.includes(91):q.seat!==p.seat)).map(q=>teamElements(s,q.team).size))
}
function pathsOf(s,id){return [CARDS[id].path,...(s.paths?.[id]||[])]}
// Older saves can have only the net modifier, or individual sources without a total.
function penalty(s,id){
 const stored=s.negative?.[id]
 if(stored!=null)return Math.min(0,stored)
 const known=s.markSources?.[id]?.reduce((n,[,v])=>n+Math.min(0,v),0)||0
 return Math.min(known,s.mod[id]||0)
}
const wounded=(s,i)=>penalty(s,i)<0
function cleanseMarks(s,id){
 const removed=-penalty(s,id)
 if(removed)s.mod[id]=(s.mod[id]||0)+removed
 if(s.negative)delete s.negative[id]
 if(s.markSources?.[id])s.markSources[id]=s.markSources[id].filter(([,v])=>v>0)
 return removed
}
function underCard(s){
 const id=s.underId||1
 return s.under&&s.out.includes(id)?id:0
}
function releaseUnder(s){
 const id=underCard(s)
 s.under=false
 delete s.underId
 if(id)move(s,id,'pile')
}
// A team bonus never changes individual power, locks or the targets of skills.
function resonance(s,p){
 if(!s.gods||!p.god||!p.team.length)return 0
 const t=p.team
 const count=fn=>t.filter(fn).length
 const bonus=(points,extra)=>Math.min(4,points)+(extra?2:0)
 const matches=(path,...tags)=>i=>pathsOf(s,i).includes(path)||tags.some(k=>tag(i,k,s))
 const frequencies=new Map()
 if([70,74,75].includes(p.god)){
  for(const i of t)for(const k of new Set(pathsOf(s,i)))if(k)frequencies.set(k,(frequencies.get(k)||0)+1)
 }
 switch(p.god){
  case 68:return Math.min(6,2*count(i=>pathsOf(s,i).includes('毁灭')||wounded(s,i)))
  case 69:{
   const protector=matches('存护','筑城者','石心十人')
   return Math.min(6,3*count(i=>protector(i)||s.shield?.[i]||s.guard?.[i]))
  }
  case 70:return bonus(new Set(s.pile.map(i=>CARDS[i].path).filter(k=>frequencies.has(k))).size,t.some(matches('记忆','流光忆庭')))
  case 71:return bonus(count(i=>CARDS[i].power>=8),t.some(matches('巡猎','云骑军','巡海游侠')))
  case 72:return bonus(count(i=>CARDS[i].power<=6),t.some(matches('丰饶','丹鼎司')))
  case 73:{
   const marked=s.players.some(q=>q.seat!==p.seat&&q.team.some(i=>wounded(s,i)))
   return bonus(2*count(i=>pathsOf(s,i).includes('虚无')),marked)
  }
  case 74:return bonus([...frequencies.values()].filter(n=>n===1).length,t.some(matches('欢愉','假面愚者')))
  case 75:return bonus(2*Math.max(0,...[...frequencies.values()].map(n=>n-1)),t.some(i=>CARDS[i].kind==='衍生物'))
  case 76:return bonus(2*teamElements(s,t.filter(matches('智识','天才俱乐部'))).size,teamElements(s,t).size>=4)
  case 77:return Math.min(6,2*teamElements(s,t.filter(i=>tag(i,'无名客',s))).size)
  default:return 0
 }
}
const soloSearch=s=>s.players.filter(q=>!q.passes).length===1
const searchSize=(s,p=active(s))=>soloSearch(s)?2:resonance(s,p)>=4?5:4
const canSearch=s=>s.deck.length>0&&(s.limit!==12||!soloSearch(s))
function searchLabel(s,p=active(s),compact=false){
 const size=searchSize(s,p)
 if(s.deck.length===1)return '寻访 · 仅剩一张'
 if(size===2)return '寻访 · 二选一'
 if(s.deck.length<size&&s.deck.length)return '寻访 · 看 '+s.deck.length+' 张'
 return size===5?'寻访 · 五选一':compact?'寻访':'寻访 · 四选一'
}
const doubleBloom=(s,p)=>live(s,p,46)&&p.team.includes(104)
// Pair indicators show available partners, not a second scoring effect.
const bonds=[
 [46,104],
 [111,96],
 [112,95],
 [117,118],
 [87,119]
]
function bond(s,p,i){
 const b=bonds.find(([a,b])=>(i===a||i===b)&&p.team.includes(a)&&p.team.includes(b))
 if(!b)return ''
 const [a,x]=b
 return (a===117?!s.off[a]||!s.off[x]:!s.off[a===87?x:a])?CARDS[a].name+' × '+CARDS[x].name:''
}
function score(s,p,final=s.phase==='end'){
 const t=p.team,has=id=>live(s,p,id),count=fn=>t.filter(fn).length
 const path=k=>count(id=>pathsOf(s,id).includes(k))
 const types=key=>key==='element'?teamElements(s,t).size:new Set(t.map(x=>CARDS[x][key]).filter(Boolean)).size
 const distinct=s.paths?new Set(t.flatMap(i=>pathsOf(s,i))).size:types('path'),bloom=doubleBloom(s,p)
 const raw={}
 for(const id of t){
  const c=CARDS[id],other=fn=>count(x=>x!==id&&fn(x)),pair=(a,b)=>Number(t.includes(a))+Number(t.includes(b))
  let v=c.power+(s.mod[id]||0)
  for(const [source,k,b] of [[1,'无名客',2],[2,'空间站「黑塔」',1],[8,'地火',3],[14,'狐人',2],[22,'贝洛伯格',2],[26,'筑城者',2],[32,'仙舟「罗浮」',1],[36,'星核猎手',2],[37,'云上五骁',2],[43,'天才俱乐部',2]])
   if(id!==source&&has(source)&&tag(id,k,s))v+=b
  if(tag(id,'石心十人',s))v+=Math.min(2,2*(Number(id!==53&&has(53))+Number(id!==115&&has(115))))
  if(has(11)&&id!==11&&c.kind==='角色'&&pathsOf(s,id).includes('智识'))v++
  if(bloom&&(id===46||id===104))v+=3
  if(has(47)&&pathsOf(s,id).includes('虚无'))v+=path('虚无')>=3?2:1
  if(has(88)&&id!==88&&types('element')>=3&&c.power<=6)v++
  if(has(99)&&id!==99&&pathsOf(s,id).includes('记忆'))v+=2
  if(has(103)&&id!==103&&pathsOf(s,id).includes('欢愉'))v++
  if(has(113)&&id!==113&&(elementsOf(s,id).includes('风')||id===83))v+=2
  if(!s.off[id]){
   if(id===3&&trainSeats[0].some(x=>t.includes(x))&&t.some(x=>trailblazers.includes(x)))v+=6
   if(id===24&&(t.includes(27)||t.includes(110)))v+=4
   if(id===119&&t.includes(87))v+=2
   if(id===7)v+=pair(26,16)*4
   if(id===17)v+=pair(41,9)*4
   if(id===52&&t.some(x=>[30,31,50,85,106].includes(x)))v+=4
   for(const [x,y,z] of [[5,16,5],[12,38,-2],[18,19,5],[23,22,3],[27,24,4],[29,32,4],[55,29,4]])if(id===x&&t.includes(y))v+=z
   if(id===79)v+=2*Math.min(3,other(x=>pathsOf(s,x).includes('巡猎')||tag(x,'云骑军',s)||tag(x,'仙舟「曜青」',s)))
   if(id===86)v+=2*Math.min(2,path('智识')-1)
   if(id===97)v+=2*Math.min(2,path('虚无')-1)
   if(id===110)v+=Math.min(3,teamElements(s,t.filter(x=>x!==id&&tag(x,'无名客',s))).size)
  }
  raw[id]=s.lock[id]??Math.max(0,v)
 }
 if(s.echo)for(const [key,target] of Object.entries(s.echo)){
  const id=+key
  if(has(id)&&s.lock[id]==null){
   const owner=s.players.find(q=>q.team.includes(target))
   if(owner)raw[id]=score({...s,echo:null},owner,false).values[target]
  }
 }
 const values={...raw}
 if(final)for(const id of t){
  const others=t.filter(x=>x!==id),num=fn=>others.filter(fn).length
  let b=has(63)&&CARDS[id].skills.length===1?1:0
  if(id===96&&has(111))b+=3
  if(!s.off[id])switch(id){
   case 4:b+=Math.min(7,others.length);break
   case 16:b+=Math.min(8,2*s.pile.filter(x=>CARDS[x].tags.includes('贝洛伯格')).length);break
   case 35:if(wounded(s,id))b+=6;break
   case 41:if(others.length&&others.every(x=>raw[x]>raw[id]))b+=9;break
   case 43:b+=Math.min(8,2*Math.max(0,Math.floor((distinct+types('element')-4)/2)));break
   case 88:if(types('element')===3)b+=4;break
   case 89:if(!p.hand.length||wounded(s,id))b+=3;break
   case 91:b+=Math.ceil(rivalElements(s,p)/2);break
   case 94:b+=others.length?Math.min(6,num(x=>tag(x,'黄金裔',s))*2+s.pile.filter(x=>CARDS[x].tags.includes('黄金裔')).length):8;break
   case 96:b+=Math.min(6,num(x=>CARDS[x].skills.some(skill=>skill.startsWith('终结技')))*2);break
   case 100:b+=Math.min(2,t.filter(x=>s.shield?.[x]===100).length);break
   case 101:b+=Math.min(8,2*new Set(others.filter(x=>tag(x,'黄金裔',s)).flatMap(x=>pathsOf(s,x))).size);break
   case 108:if(num(x=>tag(x,'二相乐园',s)))b+=2;break
   case 109:if(wounded(s,id))b+=4;break
   case 111:if(t.includes(96))b+=3;else if(others.every(x=>CARDS[x].power<CARDS[id].power))b+=4;break
  }
  values[id]=s.lock[id]??(raw[id]+b)
 }
 const extra=resonance(s,p)
 return {values,resonance:extra,total:Object.values(values).reduce((x,y)=>x+y,p.bonus+extra)}
}
function zones(s){
 const z={deck:s.deck,pile:s.pile,stock:s.stock,out:s.out}
 s.players.forEach((p,i)=>{z['h'+i]=p.hand;z['t'+i]=p.team})
 return z
}
function move(s,id,dest){
 const z=zones(s),src=Object.keys(z).find(k=>z[k].includes(id))
 if(!src||!z[dest])throw Error('找不到该牌或目标位置')
 if(CARDS[id].kind==='衍生物'&&!dest.startsWith('t')&&dest!=='stock'&&!(id===63&&dest.startsWith('h')))dest='stock'
 if(dest==='stock'&&CARDS[id].kind!=='衍生物')throw Error('仅衍生物可以归还供应区')
 if(src==='out'&&src!==dest&&id===underCard(s)){s.under=false;delete s.underId}
 z[src].splice(z[src].indexOf(id),1)
 if(src.startsWith('t')&&src!==dest){
  if(id===54)delete s.jia
  for(const dict of [s.addedElements,s.paths,s.shield,s.guard,s.echo,s.watch,s.negative,s.markSources])if(dict)delete dict[id]
  if(s.echo||s.watch){
   for(const dict of [s.echo||{},s.watch||{}])for(const [by,target] of Object.entries(dict)){
    if(target!==id)continue
    if(dict===s.watch&&!s.off[by])s.mod[by]=(s.mod[by]||0)+Math.min(8,CARDS[id].power)
    delete dict[by]
   }
  }
  delete s.mod[id];delete s.off[id];delete s.lock[id]
  if(id===25&&z[src].includes(58))move(s,58,'stock')
  if(id===37&&s.under)releaseUnder(s)
 }
 if(dest==='deck'||dest==='pile')z[dest].unshift(id)
 else z[dest].push(id)
}
function action(s,type,id){
 const p=active(s),t='t'+s.turn,h='h'+s.turn,require=(ok,msg='当前不能执行此行动')=>{if(!ok)throw Error(msg)}
 const log=x=>s.log.push('P'+(s.turn+1)+'  '+x)
 const draw=()=>{if(s.deck.length)move(s,s.deck[0],h)}
 const discard=x=>{
  require(!hard(x),'飞剑与幼蛰虫不能主动弃置')
  move(s,x,x===49&&s.phase!=='draft'?'out':'pile')
  if(x===49&&s.phase!=='draft'&&!s.extra)s.again=true
  log('弃置 '+CARDS[x].name)
 }
 const next=()=>{
  if(s.players.some(x=>together(s,x))||!s.deck.length||s.players.every(x=>x.passes)){
   s.phase='end';s.log.push('终局 · 请核对结算');return
  }
  s.step++
  s.extra=!!(s.again&&!p.passes&&!s.extra)
  if(!s.extra)do{s.turn=(s.turn+1)%s.n}while(active(s).passes)
  s.again=false;s.phase='action'
 }
 const pass=()=>{
  while(p.hand.length&&p.team.length<capacity(s,p))move(s,p.hand[0],t)
  p.passes=true;log('跳过，停止行动')
 }
 if(type==='draft'){
  require(s.phase==='draft'&&s.mulligans?.length===s.turn,'调度已结束')
  require(Array.isArray(id)&&id.length<=5&&new Set(id).size===id.length&&id.every(x=>p.hand.includes(x)),'只能选择自己的起手牌，每张限选一次')
  const choices=[...s.mulligans,id.slice()]
  // Keep all decisions private until everyone has confirmed. Never trigger discard skills here.
  if(choices.length<s.n){s.mulligans=choices;s.turn++;return}
  require(s.players.every((q,j)=>q.hand.length===5&&choices[j].every(x=>q.hand.includes(x)))&&s.deck.length>=choices.flat().length,'起手牌或牌堆已被手动修改')
  for(const [j,q] of s.players.entries()){
   q.hand=q.hand.filter(x=>!choices[j].includes(x)).concat(s.deck.splice(0,choices[j].length))
  }
  s.pile.push(...choices.flat())
  shuffle(s,s.pile)
  s.log.push('起手调度 · '+choices.map((a,j)=>'P'+(j+1)+' 换 '+a.length+' 张').join('，'))
  delete s.mulligans
  s.turn=0;s.phase='action'
  return
 }
 if(type==='recruit'){
  const size=searchSize(s)
  require(s.phase==='recruit'&&s.deck.slice(0,size).includes(id),'请选择本次寻访中的角色')
  const batch=s.deck.splice(0,size)
  batch.splice(batch.indexOf(id),1);s.deck.push(...batch);p.hand.push(id)
  log('寻访 '+CARDS[id].name+'，待弃置');s.phase='discard';return
 }
 if(type==='drop'){
  require((s.phase==='discard'&&(p.team.includes(id)||p.hand.includes(id)))||(s.phase==='space'&&p.team.includes(id)))
  if(p.team.length>capacity(s,p))require(p.team.includes(id),'请弃置编队中的角色')
  discard(id)
  if(s.phase==='space'){s.phase='action';return action(s,'play',s.pending)}
  s.phase='resolve';return
 }
 if(type==='finish'){
  require(s.phase==='resolve')
  require(s.players.every(x=>x.team.length<=capacity(s,x)),'请先在调试台处理超员')
  if(!s.extra&&++p.round>=s.limit&&!p.passes)pass()
  next();return
 }
 require(s.phase==='action')
 if(type==='claim'){
  require(!p.passes&&!p.god&&availableGods(s).includes(id),'无法认领这位星神')
  p.god=id
  log('认领星神 '+CARDS[id].name)
  s.phase='resolve';return
 }
 if(type==='pass'){pass();s.phase='resolve';return}
 if(type==='draw'||type==='take'){
  if(type==='draw'){require(canSearch(s));if(s.limit!==12){s.phase='recruit';return}draw();log('摸一张，待弃置')}
  else{require(s.pile.length);log('接收 '+CARDS[s.pile[0]].name);move(s,s.pile[0],t)}
  s.phase='discard';return
 }
 require(type==='play'&&p.hand.includes(id))
 if(p.team.length>=capacity(s,p)){require(p.team.some(x=>!hard(x)));s.pending=id;s.phase='space';return}
 move(s,id,t);log('入场 '+CARDS[id].name);s.phase='resolve'
 entryEffect(s,p,s.turn,id,id)
}
function entryEffect(s,p,j,by,id,entering=true){
 const t='t'+j,draw=()=>{if(s.deck.length)move(s,s.deck[0],'h'+j)}
 if(entering&&by===id&&id!==54&&CARDS[id].path==='虚无'&&(s.jia||0)<4&&s.players.some(q=>live(s,q,54))){
  s.mod[54]=(s.mod[54]||0)+1
  s.jia=(s.jia||0)+1
  s.markSources??={}
  ;(s.markSources[54]??=[]).push([54,1])
  s.log.push(CARDS[id].name+'触发椒丘天赋 +1（'+s.jia+'/4）')
 }
 if(id===1&&(s.deck.includes(37)||s.pile.includes(37))){
  move(s,1,'out');s.under=true;s.underId=1;move(s,37,t);shuffle(s,s.deck);s.log.push('丹恒叠在饮月下方')
 }
 if(id===2||id===81||id===7&&p.hand.length<2||id===17&&p.team.some(x=>x!==by&&tag(x,'仙舟「罗浮」',s))||id===86&&p.team.includes(11)||id===110&&(p.team.includes(24)||teamElements(s,p.team).size>=3)||id===113&&p.team.some(x=>x===83||CARDS[x].kind==='衍生物'))draw()
 if(id===34){draw();if(s.players.some(q=>q.hand.length+q.team.length>=p.hand.length+p.team.length+2))draw()}
 if(id===12)s.mod[by]=(s.mod[by]||0)+Math.min(9,3*(p.team.filter(x=>[6,8].includes(CARDS[x].power)).length-1))
 if(id===87&&p.team.includes(119)){
  for(const x of [by,119])s.mod[x]=(s.mod[x]||0)+2
  return
 }
 const summon={11:[56,1],25:[58,1],29:[59,2],63:[64,2],87:[119,1]}[id]
 if(summon)for(const x of s.stock.filter(x=>CARDS[x].name===CARDS[summon[0]].name).slice(0,summon[1]))move(s,x,t)
}
