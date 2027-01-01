'use strict'
// A pending decision is saved as the original turn plus its answers. Replaying the same
// seeded transaction restores a skill, including nested reactions, without double draws.
const Duel=(()=>{
 const C=CARDS, name=i=>C[i].name, base=i=>C[i].power
 const without=(a,i)=>a.filter(x=>x!==i)
 const best=(a,fn)=>{let r,v=-Infinity;for(const x of a){const y=fn(x);if(y>v){r=x;v=y}}return r}
 const skill=i=>C[i].skills.find(t=>t.startsWith('战技'))
 const growth=[2,7,8,11,14,17,19,25,28,29,30,31,32,33,34,40,48,50,81,83,84,85,86,87,92,103,104,106,107,110,35,113,114]
 const attack=[5,9,15,21,23,112,36,38,51,52,54,80,82,84,93,97,91,102,105,109]
 const paths=[...new Set(main.map(i=>C[i].path))]
 function create(n,seed,packs,style=0,gods=false){
  const s=setup(n,seed,'draw',!!gods,undefined,packs)
  Object.assign(s,{paths:{},addedElements:{},guard:{},echo:{},watch:{},negative:{},shield:{},history:[],first:(seed>>>5)%n})
  s.players.forEach((p,k)=>{p.style=k===0?0:style||1+(k-1+seed)%3;p.title=['你','银羽','青岚','赤霄'][k]})
  return s
 }
 function benefit(p,i){
  if(!skill(i)||i===40&&p.topazUsed)return 0
  let v=growth.includes(i)?6:attack.includes(i)?4:3
  if(trailblazers.includes(i)||[25,29,13,49].includes(i))v+=3
  if(p.style===2&&growth.includes(i)||p.style===3&&attack.includes(i))v+=3
  if(p.style===1&&trailblazers.includes(i))v+=3
  return v
 }
 function worth(s,p,t=p.team,h=p.hand){
  const q={...p,hand:[],team:t.slice()}
  for(const i of h)if(q.team.length<capacity(s,q))q.team.push(i);else q.hand.push(i)
  if(together(s,q))return 500
  const points=score(s,q,true).total
  return points+(p.style===1?.38:0)*(points-q.team.reduce((a,x)=>a+base(x),0))+h.reduce((a,i)=>a+benefit(p,i)*.55,0)
 }
 const remove=(s,p,i)=>worth(s,p,without(p.team,i),without(p.hand,i))+(i===49?3:0)
 // Only public cards and this seat's own hand inform its plan.
 function plan(s,p,id){
  const own=[...p.team,...p.hand],others=own.filter(i=>i!==id)
  const crew=i=>trainSeats.some(row=>row.includes(i))
  if(trailblazers.includes(id))return 5+others.filter(crew).length*2
  if(crew(id)&&!trainSeats.some(row=>row.includes(id)&&row.some(i=>others.includes(i))))
   return (others.some(i=>trailblazers.includes(i))?5:2)+others.filter(crew).length
  if(id===40)return p.topazUsed?0:6
  if(id===83&&others.some(i=>[32,49,113].includes(i)))return 5
  if(others.some(i=>trailblazers.includes(i)&&tag(id,C[i].tags[1],s)))return 2
  return 0
 }
 function mulligan(s,p){
  if(p.difficulty===0)return p.hand.filter(i=>base(i)<6)
  // 同起手对照的常规策略。只评估已有手牌，整批锁定后才补牌。
  let hand=p.hand
  const swaps=[]
  while(hand.length){
   const now=worth(s,p,[],hand)
   let lowest=8.5,drop
   for(const id of hand){
    const marginal=now-worth(s,p,[],without(hand,id))+(p.difficulty===2?plan(s,p,id):0)
    if(marginal<lowest){lowest=marginal;drop=id}
   }
   if(!drop)break
   swaps.push(drop);hand=without(hand,drop)
  }
  return swaps
 }
 function decide(s){
  const p=active(s),{hand:h,team:t}=p
  if(s.phase==='draft')return ['draft',mulligan(s,p)]
  const q={...p,team:t.concat(h).slice(0,capacity(s,p))}
  if(together(s,q))return ['pass']
  if(p.difficulty===0&&(p.round+s.seed)%3===0){
   if(s.gods&&!p.god&&p.round===4){
    const god=best(availableGods(s),id=>resonance(s,{...p,god:id}))
    if(god)return ['claim',god]
   }
   if(canSearch(s)&&p.round%3===2)return ['draw']
   if(h.length&&t.length<capacity(s,p))return ['play',best(h,base)]
   if(s.pile.length&&t.length<capacity(s,p))return ['take']
   return [canSearch(s)?'draw':'pass']
  }
  const expert=p.difficulty===2
  if(s.gods&&!p.god){
   const options=availableGods(s).map(god=>({god,actual:resonance(s,{...p,god}),expected:resonance(s,{...q,god})}))
   const top=best(options,x=>x.expected*10+x.actual)
   if(top?.expected&&(top.actual>=4||p.round>=2&&top.expected===6||p.round>=s.limit-1))return ['claim',top.god]
  }
  const choices=[['pass',0,1]],other=s.players.filter(x=>!x.passes&&x!==p)
  const first=s.pile[0],now=worth(s,p)
  if(canSearch(s))choices.push(['draw',0,expert?5.6:p.style===1?4.5:3.3])
  if(first){
   const opts=[...t,...h].filter(i=>!hard(i)&&(t.length<capacity(s,p)||t.includes(i)))
   const delta=opts.map(i=>worth(s,p,[...without(t,i),first],without(h,i))-now)
   choices.push(['take',0,Math.max(...delta)+.2+(expert?plan(s,p,first)*.45:0)])
  }
  const current=resonance(s,p)
  if(t.length<capacity(s,p))for(const i of h){
   let v=benefit(p,i)
   if(!t.length&&[13,39,42,49,55,78,83,98,99,100,107,115,117].includes(i))v=0
   if(i!==54&&!other.some(o=>o.team.length)&&attack.includes(i))v=0
   if([27,42,49].includes(i))v=Math.min(8,t.length*1.9)
   if(i===86&&!t.includes(11)||i===110&&!t.includes(24)&&teamElements(s,[...t,i]).size<3)v=0
   if(i===83&&t.some(x=>[32,49,113,87].includes(x)))v+=3
   if(i===39&&t.some(x=>[35,89,109].includes(x)))v+=3
   if(i===78&&t.some(x=>[29,55].includes(x)))v+=3
   if(i===98&&t.includes(94))v+=3
   if(t.length+h.length>=capacity(s,p)&&growth.includes(i))v*=.65
   if(expert){
    if(trailblazers.includes(i)||i===40&&!p.topazUsed)v+=6
    if(i===83&&t.some(x=>[32,49,113].includes(x)))v+=9
    if(i===13&&t.some(x=>base(x)>=7)||i===49&&t.length>=3)v+=6
    if(i===1&&h.some(x=>trailblazers.includes(x)))v-=4
   }
   if(p.god){
    const next=resonance(s,{...p,team:[...t,i]})
    v+=next-current+(current<4&&next>=4?2:0)
   }
   choices.push(['play',i,v+base(i)*.04])
  }
  return best(choices,a=>a[2]).slice(0,2)
 }
 function run(start,cmd,answers=[],human=0){
  const s=structuredClone(start),ps=s.players,k=s.turn,p=active(s),messages=[]
  s.negative??={}
  for(const q of ps)for(const i of q.team)if(wounded(s,i))s.negative[i]=penalty(s,i)
  let cursor=0,locked=false
  const canUndo=k===human&&(cmd[0]==='play'||cmd[0]==='take')
  // A human can retract an uncommitted play only while every choice is public.
  // Recompute the boundary on replay so restoring a pending job cannot bypass it.
  const visible=i=>start.players[human].hand.includes(i)||start.pile.includes(i)||
   start.stock.includes(i)||start.players.some(q=>q.team.includes(i))
  const ask=(who,title,items,rank=()=>0,optional=false,labels=null,context=0,destination=null)=>{
   if(!items.length)return null
   if(who!==human){
    locked=true
    const x=ps[who].difficulty===0&&(ps[who].round+s.seed)%3===0&&!labels&&!optional?best(items,i=>destination==='pile'?-base(i):base(i)):best(items,rank)
    return optional&&rank(x)<=0?null:x
   }
   if(canUndo&&!locked){
    locked=s.rand!==start.rand||(!labels&&items.some(i=>!visible(i)))||
     p.hand.some(i=>!visible(i))||s.pile.some(i=>!visible(i))||
     ps.some(q=>q.team.some(i=>!visible(i)))
   }
   if(cursor===answers.length){
    const retract=canUndo&&!locked
    throw {question:{title,items,optional,labels,context,destination,retract}}
   }
   const x=answers[cursor++]
   if(x===null&&optional)return null
   if(!items.includes(x))throw Error('选项不在本次候选中')
   return x
  }
  const chooseFor=(zone,who,title,items,rank,optional=false)=>ask(who,title,items,rank,optional,null,0,zone)
  const say=x=>messages.push(x),owner=i=>ps.findIndex(q=>q.team.includes(i))
  const power=i=>owner(i)<0?base(i):score(s,ps[owner(i)]).values[i]
  const random=a=>a.length?a[(s.rand=(Math.imul(1664525,s.rand)+1013904223)>>>0)%a.length]:null
  const draw=j=>{if(s.deck.length)move(s,s.deck[0],'h'+j)}
  const extra=j=>{if(j===k&&!s.extra)s.again=true}
  const applyChange=(i,v,source)=>{
   if(!i||owner(i)<0||!v)return
   s.mod[i]=(s.mod[i]||0)+v
   s.markSources??={}
   ;(s.markSources[i]??=[]).push([source,v])
   if(v<0)s.negative[i]=(s.negative[i]||0)+v
   say(name(i)+(v>0?' +':' ')+v)
  }
  function afterDiscard(j,x){
   if(x===49)extra(j)
   if(x===20){
    const y=s.pile.find(i=>i!==x&&tag(i,'无名客',s))
    if(y&&ask(j,'米沙 · 邀请无名客入队',[y],()=>1,true))move(s,y,'t'+j)
   }
  }
  function discard(j,x){
   move(s,x,x===49?'out':'pile')
   say(ps[j].title+'弃置'+name(x));afterDiscard(j,x)
  }
  function fit(){
   for(let j=0;j<ps.length;j++){
    const q=ps[j]
    if(live(s,q,38)&&power(38)===0)discard(j,38)
    while(q.team.length>capacity(s,q)){
     const x=chooseFor('pile',j,'编队超员 · 选择离队角色',q.team.filter(i=>!hard(i)),i=>remove(s,q,i))
     if(x)discard(j,x);else move(s,q.team.at(-1),'stock')
    }
   }
  }
  function order(){
   const free=capacity(s,p)-p.team.length
   if(free<=0||p.hand.length<=free)return
   const a=p.hand.slice(),chosen=[]
   while(a.length&&p.team.length+chosen.length<capacity(s,{...p,team:p.team.concat(chosen)})){
    const x=chooseFor('team',k,'剩余位置有限 · 选择下一名入队角色',a,i=>worth(s,p,[...p.team,...chosen,i],[]))
    chosen.push(x);a.splice(a.indexOf(x),1)
   }
   p.hand=[...chosen,...a]
  }
  // Public card-to-card actions only. Replaying a pending choice rebuilds this list locally.
  const routes=[]
  const used=new Set()
  function resolve(j,id,src=id,priorTeam=null){
   const change=(i,v)=>applyChange(i,v,src)
   const q=ps[j],t=q.team,h=q.hand
   if(used.has(src)||!skill(src))return
   used.add(src)
   const others=ps.map((_,i)=>i).filter(i=>i!==j&&!ps[i].passes)
   const enemies=()=>others.flatMap(i=>ps[i].team).filter(i=>!s.guard[i])
   const mates=t.filter(x=>x!==id),enemy=enemies()
   const is=(x,r)=>pathsOf(s,x).includes(r),has=(x,r)=>tag(x,r,s)
   function aim(x,note=''){
    if(!x||x===id)return x
    let route=routes.find(r=>r.from===id&&r.to===x)
    if(!route){route={from:id,to:x};routes.push(route)}
    if(note)route.note=note
    return x
   }
   const select=(label,a,rank=base,opt=false,zone=null)=>ask(j,name(src)+' · '+label,a,rank,opt,null,src,zone)
   // 饮月不限敌我。只有指定队员的战技走这里，替换、超员和支付手牌代价不触发。
   function cancelWithUnder(x){
    if(x!==37)return false
    const seat=owner(x),attached=underCard(s)
    if(!attached||seat<0||!live(s,ps[seat],37))return false
    const title=name(src)+'指定了饮月，是否弃置下方的'+name(attached)+'取消这次指定？'
    if(!ask(seat,title,[attached],()=>seat===j?0:1,true,null,37,'pile'))return false
    releaseUnder(s)
    aim(x,'取消')
    say('饮月弃置下方的'+name(attached)+'，取消'+name(src)+'的指定')
    return true
   }
   const pick=(label,a,rank,opt,zone)=>{
    const x=select(label,a,rank,opt,zone)
    if(cancelWithUnder(x))return null
    if(x&&owner(x)>=0)aim(x)
    return x
   }
   const menu=(label,a,rank,opt=false)=>ask(j,name(src)+' · '+label,a,rank,opt,a,src)
   const player=(a=others)=>ask(j,name(src)+' · 选择玩家',a,i=>score(s,ps[i]).total+6*ps[i].hand.length,false,a.map(i=>ps[i].title),src)
   const weakest=x=>remove(s,q,x),value=x=>worth(s,q,[...t,x],h)+(q.difficulty===2?plan(s,q,x):0)
   const take=(x,d='t'+j)=>{if(x){move(s,x,d);if(d.startsWith('t')){aim(x,'入队');say(name(x)+'加入'+ps[+d.slice(1)].title+'的编队')}}}
   const drawOne=()=>draw(j)
   const putBottom=x=>{move(s,x,'deck');s.deck.push(s.deck.shift())}
   const cheapest=(opt=true,zone=null)=>pick('选择一张手牌',h,weakest,opt,zone)
   const leader=()=>player(others.filter(i=>ps[i].hand.length))
   const search=(a,opt=false)=>pick('选择检索目标',a.slice().sort((x,y)=>x-y),value,opt,src===40?null:'team')
   const multi=(a,n,v,distinct=false,bonus=()=>0)=>{
    let left=a.slice()
    for(let r=0;r<n&&left.length;r++){
     const x=select('选择队友 '+(r+1)+' / '+n,left,i=>s.lock[i]==null?base(i):0,true)
     if(!x)break
     left=left.filter(y=>y!==x&&(!distinct||!pathsOf(s,x).some(z=>is(y,z))))
     if(!cancelWithUnder(x))change(aim(x),v+bonus(x))
    }
   }
   function target(a,rank=power,opt=false,attempt=null){
    let x=select(src===54?'己方 +5（含自身），对手 −5':'选择目标',a,rank,opt)
    if(!x||owner(x)===j)return cancelWithUnder(x)?null:aim(x)
    const intended=x
    attempt?.add(x)
    const l=owner(x),r=ps[l]
    if(x!==38&&!attempt?.has(38)&&live(s,r,38)&&!s.guard[38]&&ask(l,'符玄 · 改由自身承受针对'+name(x)+'的战技',[38],()=>power(x)-power(38),true))x=38
    attempt?.add(x)
    if(x!==intended)say(name(x)+'替'+name(intended)+'承受战技')
    aim(x,x===intended?'':'代挡')
    if(s.shield[x]){aim(x,'抵消');delete s.shield[x];say(name(x)+'的护盾抵消了战技');return null}
    if(cancelWithUnder(x))return null
    if((live(s,r,16)||r.hand.includes(16))&&chooseFor('pile',l,'玲可 · 弃置自身保护'+name(x),[16],()=>power(x)-10,true)){aim(x,'保护');discard(l,16);return null}
    return x
   }
   const copy=x=>{if(x&&!used.has(x)&&skill(x)){say(name(id)+'复制'+name(x));resolve(j,id,x)}}
   const cleanse=x=>{
    const removed=cleanseMarks(s,x)
    if(removed)say(name(src)+'移除了'+name(x)+'的负面标记 −'+removed)
    return removed
   }
   const protect=x=>{s.shield[x]=id;say(name(x)+'获得护盾')}
   const fresh=a=>a.filter(i=>!used.has(i)&&skill(i))
   let x,y,l,a,b
   // Direct entry already ran the engine's automatic effects. On a copy only repeat the skill.
   switch(src){
    case 1:if(src!==id&&(s.deck.includes(37)||s.pile.includes(37))){move(s,id,'out');s.under=true;s.underId=id;take(37);shuffle(s,s.deck)}break
    case 2:case 7:case 11:case 12:case 17:case 25:case 29:case 34:case 63:case 86:case 87:case 110:case 113:
     if(src!==id){
      priorTeam=t.slice()
      entryEffect(s,q,j,id,src)
     }
     if(priorTeam)for(const x of t){
      if(C[x].kind==='衍生物'&&!priorTeam.includes(x))aim(x,'召唤')
      else if(src===87&&x===119)aim(x)
     }
     break
    case 3:if(mates.filter(i=>has(i,'无名客')).length>=2){x=pick('保护一名队友',mates,power);if(x)s.guard[x]=true}break
    case 5:x=target([...t,...enemy],i=>(power(i)-base(i))*(owner(i)===j?-1:1));if(x)s.lock[x]=base(x);break
    case 6:if(h.length&&(l=player())!=null){take(cheapest(false),'h'+l);take(random(ps[l].hand),'h'+j)}break
    case 8:
     a=Array.from({length:Math.min(3,s.pile.length)+1},(_,r)=>r)
     b=ask(j,'娜塔莎 · 洗回几张弃牌',a,i=>-i,false,a.map(i=>i+' 张'))
     for(let i=0;i<b;i++)move(s,s.pile[0],'deck')
     if(b)shuffle(s,s.deck)
     take(s.deck[0]);break
    case 9:x=target(enemy.filter(i=>power(i)<=6));if(x){aim(x,'离场');discard(owner(x),x)}break
    case 10:x=cheapest();if(x){
     if(mates.filter(i=>has(i,'空间站「黑塔」')).length>=2&&menu('选择效果',['加入编队','弃牌强化'],i=>i==='加入编队'?1:0)==='加入编队')take(x)
     else{discard(j,x);change(id,6)}
    }break
    case 13:x=pick('强化队友',mates);if(x)change(x,Math.min(8,base(x)));break
    case 14:x=cheapest(true,'pile');if(x){discard(j,x);take(s.deck[0]);take(s.deck[0])}break
    case 15:x=target(enemy.filter(i=>!s.echo[i]&&!Object.values(s.echo).includes(i)));if(x)s.echo[id]=aim(x,'复制');break
    case 18:copy(s.pile[0]);break
    case 19:take(pick('从弃牌堆招募',s.pile.filter(i=>base(i)<=power(id)),value));break
    case 20:multi(mates.filter(i=>has(i,'匹诺康尼')),3,2);break
    case 21:x=target([...enemy,...t],i=>owner(i)===j?-1:power(i)-base(i)+10);if(x){s.off[x]=true;say(name(x)+'技能失效')}break
    case 22:copy(target(fresh([...mates,...enemy].filter(i=>has(i,'贝洛伯格'))),i=>benefit(q,i)));break
    case 23:
     x=target(enemy,i=>power(i)<=6?15:power(i))
     if(x){change(x,-2);if(power(x)<=4)change(target(without(enemy,x),power,true),-2)}
     break
    case 24:if(h.length&&(x=target(enemy.filter(i=>base(i)<=6&&C[i].kind==='角色'),power,true))){
     l=owner(x);take(cheapest(false),'h'+l);take(x)
    }break
    case 26:
     change(id,2)
     x=pick('守护一名队友',mates,i=>power(i)+(has(i,'朗道家')?10:0))
     if(x){protect(x);if(has(x,'朗道家'))change(x,2)}
     break
    case 27:{
     const bonus=i=>Math.min(6,ps[i].team.filter(z=>!has(z,'无名客')).length)
     a=[j,...others];l=ask(j,'姬子 · 选择编队',a,bonus,false,a.map(i=>ps[i].title+'  +'+bonus(i)))
     change(id,bonus(l));break
    }
    case 28:take(pick('拿回弃牌',s.pile.slice(0,3),i=>value(i)+benefit(q,i),false,'hand'),'h'+j);break
    case 30:case 31:case 50:case 85:case 106:
     x=search([...s.deck,...s.pile].filter(i=>canRecruitFor(src,i)))
     if(x)aim(x,'检索')
     if(id===src&&j===k&&s.phase==='resolve')resolveRecruit(s,id,x)
     else{if(x){move(s,x,'t'+j);change(x,-3)}shuffle(s,s.deck)}
     say(x?'检索'+name(x)+'入队，战力 −3':'检索落空');break
    case 32:take(search(s.deck.filter(i=>has(i,'仙舟「罗浮」')&&base(i)<base(id))));shuffle(s,s.deck);break
    case 33:case 103:
     a=s.deck.slice(0,src===103?2:3);x=pick('选择加入手牌的角色',a,i=>value(i)+benefit(q,i),false,'hand')
     take(x,'h'+j);if(src===33)shuffle(s,s.deck)
     break
    case 35:if(pick('自身 −3，摸一张牌',[id],()=>wounded(s,id)?-1:1,true)){change(id,-3);drawOne()}break
    case 36:copy(target(fresh(enemy),i=>benefit(q,i)));break
    case 38:l=leader();if(l!=null){
     if(j===human)ask(j,'符玄 · 查看手牌，点任意牌继续',ps[l].hand)
     if(ps[l].hand.includes(12))take(12)
    }break
    case 39:
     a=mates.slice()
     for(let n=0;n<2;n++){
      x=select('汲取队友战力 '+(n+1)+' / 2',a,i=>[35,89,109].includes(i)?10:1,true)
      if(!x)break
      a=without(a,x)
      if(!cancelWithUnder(x)){change(aim(x),-1);change(id,2)}
     }break
    case 40:
     if(q.topazUsed){say('托帕的检索本局已用');break}
     q.topazUsed=true
     x=search([...s.deck,...s.pile].filter(i=>has(i,'星际和平公司')))
     if(x){y=pick('可弃手牌将目标拿到手中，跳过则直接入队',h,()=>0,true,'pile');if(y)discard(j,y);take(x,y?'h'+j:'t'+j)}shuffle(s,s.deck);break
    case 42:multi(mates.filter(i=>power(i)<power(id)),3,2);break
    case 44:{
     a=s.deck.slice(0,3);b=[]
     while(a.length){x=pick('依次放回牌顶，跳过则弃掉剩余牌',a,base,true);if(!x)break;b.push(x);a=without(a,x)}
     for(const i of a)discard(j,i)
     for(const i of b.reverse())move(s,i,'deck')
     if(mates.some(i=>has(i,'星际和平公司')))extra(j)
     break
    }
    case 45:
     a=s.deck.slice(0,others.length+1)
     for(let pos=0;pos<ps.length&&a.length;pos++){
      l=(j+pos)%ps.length;if(ps[l].passes)continue
      x=ask(l,'黑天鹅 · 选择一名角色',a,i=>worth(s,ps[l],[...ps[l].team,i]))
      take(x,(l===j?'h':'t')+l);a=without(a,x)
     }break
    case 46:{
     const all=[j,...others],pool=shuffle(s,all.flatMap(i=>ps[i].hand))
     for(const i of all)ps[i].hand=pool.splice(0,ps[i].hand.length)
     say('重新分配手牌');break
    }
    case 48:{
     const path=menu('选择一种命途',paths,r=>r==='智识'?1:0)
     x=s.deck.slice(0,6).find(i=>is(i,path))
     const first=x&&x===s.deck[0]
     take(x,first?'h'+j:'t'+j);if(!first)shuffle(s,s.deck);break
    }
    case 49:multi(mates,4,2);break
    case 51:x=target([...enemy,...mates].filter(i=>has(i,'星际和平公司')),i=>owner(i)===j?5-power(i):power(i),true)
     if(x){aim(x,owner(x)===j?'离场':'回手');if(owner(x)===j)discard(j,x);else take(x,'h'+owner(x));change(id,5)}break
    case 52:change(target(enemy),mates.some(i=>[50,84,102].includes(i))?-5:-3);break
    case 53:x=pick('收回队友',mates.filter(i=>C[i].kind==='角色'),i=>has(i,'星际和平公司')&&!(i===40&&q.topazUsed)?1:0,true)
     if(x){aim(x,'回手');if(has(x,'星际和平公司'))extra(j);take(x,'h'+j)}break
    case 54:{
     x=target([...t,...enemy],i=>s.lock[i]!=null||s.echo?.[i]?0:owner(i)===j?5:s.shield[i]?1:Math.min(5,power(i))+(power(i)>=5 ? .1 : 0))
     if(!x)break
     const prev=power(x),delta=owner(x)===j?5:-5
     change(x,delta)
     say(name(x)+(delta>0?' +5':' −5')+'（'+prev+' → '+power(x)+'）')
     break
    }
    case 55:x=pick('标记队友',mates);if(x)s.watch[id]=aim(x,'标记');break
    case 78:{
     const lesson=i=>[29,55].includes(i)?4:is(i,'巡猎')?3:2
     x=pick('选择师父',mates,lesson)
     if(x){change(x,lesson(x));change(id,lesson(x))}break
    }
    case 80:change(target(enemy),mates.some(i=>i===54||is(i,'巡猎'))?-4:-2);break
    case 81:if(id!==src)drawOne()
     x=pick('净化负面标记与锁定',t.filter(i=>wounded(s,i)||s.lock[i]!=null),i=>base(i)-power(i))
     if(x){cleanse(x);delete s.lock[x]}break
    case 82:{
     l=player(others.filter(i=>enemy.some(x=>owner(x)===i)))
     if(l==null)break
     const attempted=new Set(),hits=[]
     for(let r=0;r<3;r++){
      a=enemy.filter(i=>owner(i)===l&&!attempted.has(i))
      if(!a.length)break
      const before=attempted.size
      x=target(a,i=>power(i)<=5&&!hits.some(v=>power(v)<=4)?20:Math.max(1,power(i)),true,attempted)
      if(x){change(x,-1);hits.push(x)}
      else if(before===attempted.size)break
     }
     if(hits.some(i=>power(i)<=4))change(id,3)
     break
    }
    case 83:{
     const encore=i=>([32,49,113].includes(i)||is(i,'记忆'))&&!s.off[i]&&skill(i)&&!used.has(i)
     x=pick('选择受祝福的队友',mates,i=>encore(i)?20:base(i))
     if(!x)break
     change(x,2)
     if(encore(x)&&pick('让'+name(x)+'再发动战技',[x],()=>1,true)){
      say(name(x)+'再次发动战技')
      const prior=t.slice()
      entryEffect(s,q,j,x,x,false)
      resolve(j,x,x,prior)
     }
     break
    }
    case 84:x=target(enemy,i=>power(i)<=7?12:power(i));if(x){change(x,-3);if(power(x)<=4||mates.some(i=>i===13||i===14))drawOne()}break

    case 89:x=pick('弃一张手牌强化',h,i=>8-base(i),true,'pile');if(x){discard(j,x);change(id,4)}break
    case 90:x=pick('从己方编队弃置一名队友',mates.filter(i=>!hard(i)),i=>s.pile.length?10-power(i):0,true,'pile')
     if(x){aim(x,'离场');discard(j,x);take(pick('从弃牌堆选择另一名基础战力不超过8的角色入队',s.pile.filter(i=>i!==x&&base(i)<=8),value));change(id,4)}break
    case 91:{
     x=target(enemy.filter(i=>elementsOf(s,i).length<elements.length),i=>{
      const count=teamElements(s,ps[owner(i)].team).size
      return count===elements.length?0:count+(count%2?0:8)
     })
     if(!x)break
     const occupied=teamElements(s,ps[owner(x)].team)
     y=menu('为'+name(x)+'追加一种属性',elements.filter(e=>!elementsOf(s,x).includes(e)),e=>occupied.has(e)?0:1)
     if(addElement(s,x,y))say(name(x)+'获得'+y+'属性')
     break
    }
    case 92:
     if(s.deck.length){drawOne();say(name(src)+'摸一张牌')}
     x=pick('选一名队友净化并 +2，移除负面标记或选中遐蝶时再 +2',mates,i=>wounded(s,i)?20:i===90?15:1,true)
     if(x){
      const removed=cleanse(x),v=removed||x===90?4:2
      change(x,v)
      if(removed)aim(x,'净化 −'+removed+'，战技 +'+v)
     }break
    case 93:x=target(enemy.filter(i=>power(i)>power(id)));if(x){change(x,-2);change(id,2);if(power(x)>power(id))change(id,2)}break
    case 95:
     for(let r=0;r<2;r++){
      // 玲可可能在上一击中弃置自身。先确认还有目标，再支付下一张手牌。
      a=enemies()
      if(!a.length)break
      x=pick('弃手牌攻击',h,i=>5-base(i),true,'pile')
      if(!x)break
      discard(j,x);change(target(a),-3)
     }break
    case 97:change(target(enemy.filter(i=>wounded(s,i))),-2);break
    case 98:x=pick('选择队友',mates.filter(i=>i===94||base(i)<=6),i=>skill(i)?benefit(q,i):5);if(x){if(skill(x))copy(x);else change(x,5)}break
    case 99:x=pick('选择一名队友',mates,i=>trainSeats[1].includes(i)?20:12-power(i),true)
     if(x){if(trainSeats[1].includes(x))protect(x);else change(x,-2);change(id,4)}break
    case 100:
     a=mates.slice()
     for(let r=0;r<2&&a.length;r++){
      x=select('赋予护盾',a,power);a=without(a,x)
      if(!cancelWithUnder(x))protect(aim(x))
     }break
    case 102:change(target(enemy),-2-Math.min(3,mates.filter(i=>elementsOf(s,i).includes('火')).length+Number(mates.includes(52))));break
    case 104:if(h.length&&s.pile.length){x=cheapest(false,'pile');y=s.pile[0];take(y,'h'+j);move(s,x,'pile');drawOne()}break
    case 105:x=target(enemy,i=>power(i)<=6?15:power(i));if(x){change(x,-2);if(power(x)<=4){change(x,-2);change(id,2)}}break
    case 107:x=pick('锁定战力为 9',mates.filter(i=>base(i)<9),i=>has(i,'星核猎手')?15:10-base(i));if(x){s.lock[x]=9;if(has(x,'星核猎手'))drawOne()}break
    case 108:a=enemy.filter(i=>power(i)>power(id));if(a.length)change(target(a),-4);else change(id,2);break
    case 109:x=target(enemy,i=>wounded(s,i)?20:power(i));if(x)change(x,wounded(s,x)?-5:-2);break
    case 112:x=target(enemy);if(x){
     y=pick('可弃置一张手牌，改为令目标-5',h,i=>6-base(i)+(mates.includes(95)?4:0),true,'pile')
     if(y)discard(j,y)
     change(x,y?-5:-2);if(mates.includes(95))drawOne()
    }break
    case 114:y=menu('猜牌顶战力',['奇数','偶数'],()=>1);x=s.deck[0];if(x){say('展示'+name(x));if(base(x)%2===Number(y==='奇数'))take(x,'h'+j);else{putBottom(x);change(id,3)}}break
    case 115:x=pick('守护一名队友',mates,i=>wounded(s,i)&&(is(i,'欢愉')||has(i,'石心十人'))?20:power(i))
     if(x){protect(x);if(is(x,'欢愉')||has(x,'石心十人'))cleanse(x)}break
    case 116:a=s.deck.slice(0,2);for(const i of a)move(s,i,'out')
     if(fresh(a).length)copy(pick('复制战技',fresh(a),i=>benefit(q,i)));else change(id,5)
     for(const i of a)move(s,i,'deck')
     shuffle(s,s.deck);break
    case 117:multi(mates,3,2,true,i=>i===118?2:0);break
    case 118:x=pick('置于牌堆底',h,i=>C[i].element==='冰'?10:5-base(i),true,'bottom');if(x){putBottom(x);change(id,4);if(C[x].element==='冰'||mates.includes(117))drawOne()}break
   }
  }
  try{
   const [type,id]=cmd
   if(type==='draft'){
    action(s,type,id)
    if(s.phase!=='draft'){
     s.turn=s.first
     const counts=[...start.mulligans,id].map((ids,j)=>ps[j].title+'换 '+ids.length+' 张')
     s.history.push({actor:s.first,text:counts.join('，')+' · '+ps[s.first].title+'先手',step:0})
    }
    return {state:s}
   }
   const startTeam=ps.map(q=>q.team.slice())
   const drop=()=>{
    const opts=(s.phase==='space'||p.team.length>capacity(s,p)?p.team:[...p.hand,...p.team]).filter(i=>!hard(i))
    const prompt=s.phase==='space'?'满编 · 选择离队角色':p.team.length>capacity(s,p)?'替换 · 编队超员，请弃置一名己方队员':'替换 · 弃置一张手牌或一名己方队员'
    const x=chooseFor('pile',k,type==='take'?'接应'+name(start.pile[0])+' · '+prompt:prompt,opts,i=>remove(s,p,i))
    action(s,'drop',x);say('弃置'+name(x));afterDiscard(k,x)
   }
   if(type==='pass')order()
   action(s,type,id)
   if(type==='play'){
    say('打出'+name(id))
    if(s.phase==='space')drop()
    if((s.jia||0)>(start.jia||0))say('椒丘天赋 +1（'+s.jia+'/4）')
    resolve(k,id,id,startTeam[k])
   }else if(type==='draw'){
    const batch=s.deck.slice(0,searchSize(s))
    const x=chooseFor('hand',k,searchLabel(s)+' · 选一张加入手牌',batch,i=>worth(s,p,p.team,[...p.hand,i])+(p.difficulty===2?plan(s,p,i):0))
    action(s,'recruit',x);say((soloSearch(s)&&batch.length===2?'二选一 · ':batch.length===5?'共鸣 · 五选一 · ':'')+(k===human?'寻访'+name(x):'寻访一张牌'));drop()
   }else if(type==='take'){say('接应'+name(start.pile[0]));drop()}
   else if(type==='pass')say('跳过，手牌补入空位')
   else if(type==='claim')say('认领星神 · '+name(id))
   fit()
   if(!s.extra&&p.round+1>=s.limit&&!p.passes)order()
   const beforeFill=p.team.length
   action(s,'finish')
   const filled=p.team.slice(beforeFill)
   const arrived=p.team.filter(i=>!startTeam[k].includes(i)&&i!==id)
   if(arrived.length)say('新队员 '+arrived.map(name).join('、'))
   if(s.gods)for(const q of ps){
    const now=resonance(s,q),prev=resonance(start,start.players[q.seat])
    if(now!==prev)say(q.title+' · '+name(q.god)+'共鸣 +'+prev+' → +'+now)
   }
   s.history.push({actor:k,step:start.step,text:messages.join(' · '),...(type==='play'?{played:id}:{}),...(routes.length?{routes}:{}),...(filled.length?{filled}:{})})
   return {state:s}
  }catch(e){
   if(e.question)return {question:e.question,state:s}
   throw e
  }
 }
 function winners(s){
  const special=s.players.map(p=>together(s,p)),totals=s.players.map(p=>score(s,p,true).total)
  return {special:special.some(Boolean),totals,ids:s.players.map((p,i)=>i).filter(i=>special.some(Boolean)?special[i]:totals[i]===Math.max(...totals))}
 }
 return {run,create,decide,winners}
})()
