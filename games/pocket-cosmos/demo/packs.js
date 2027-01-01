'use strict'
// 每包附带的星神单独发放。跨包重复的星神只有一张。
const PACKS=[
 ['列车与空间站','同行胜利 · 检索与智识',[1,37,3,24,27,110,30,2,10,11,43,86]],
 ['贝洛伯格','朗道一家 · 地火与筑城者',[31,22,23,26,7,16,5,8,15,4,25,6]],
 ['罗浮与云骑','师徒配合 · 弃牌与召唤',[32,29,55,39,28,12,38,9,17,41,18,19]],
 ['仙舟演武','狐人增益 · 巡猎与拜师',[79,80,54,78,14,13,84,81,34,100]],
 ['公司与游侠','石心十人 · 检索与回手',[40,48,53,114,115,44,51,82,105,42]],
 ['匹诺康尼','家族与无名客 · 换牌与干扰',[50,20,21,49,113,83,45,47,102,99]],
 ['翁法罗斯','黄金裔 · 多命途计分',[85,87,88,89,90,91,92,93,94,97,98,101]],
 ['星核猎手与二相乐园','猎手联动 · 欢愉与锁定',[36,33,35,52,107,109,106,108,46,103,104,116]],
 ['异界来客','英灵与异界 · 手牌换战力',[95,96,111,112,117,118]]
].map(([name,hook,ids],i)=>{
 const key='★ABCDEFGH'[i]
 return {name,hook,ids,key,gods:list(68,77).filter(id=>CARDS[id].packCodes.includes(key))}
})
function godsFor(keys){
 return keys?[...new Set([0,...keys].flatMap(i=>PACKS[i].gods))]:list(68,77)
}
function randomPacks(n,seed){
 const state={rand:(seed^0x5c3f8da1)>>>0}
 return shuffle(state,[1,2,3,4,5,6,7,8]).slice(0,n+1).sort((a,b)=>a-b)
}
function poolFor(keys){return [0,...keys].flatMap(i=>PACKS[i].ids)}
function packNames(keys){return [0,...keys].map(i=>PACKS[i].name).join('、')}
