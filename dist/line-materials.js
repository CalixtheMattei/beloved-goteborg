// Multi-storey samples for prominent unsurveyed walls along the 10 and near Järntorget. These are
// material choices only. Never include these edges in the matched inventory.
const brick=['geoall122',[789,68,1129,140,1190,645,818,624],11,5];
const brown=['geoall122',[514,291,781,74,808,625,511,677],15,5];
const steel=['geoall422',[431,135,1144,158,1211,563,424,579],26,5];
const glass=['geoall424',[381,236,644,264,637,571,386,566],13,6];
const flats=['geoall1',[573,119,935,261,950,559,573,527],13,5];
const stone=['geoall89',[170,304,1264,381,1260,1490,167,1451],6.9,2];
const yellow=['guld5',[657,290,911,285,911,382,656,389],8.3,1];
const concrete=['geoall134',[672,328,969,342,969,393,672,382],15,1];
const styles=[
 [[10026,5],[['jarntorg',[1042,312,1230,266,1230,394,1042,428],25,4]]],
 [[10026,4],[glass]],[[9918,0],[steel]],[[10024,3],[glass]],[[10024,4],[steel]],
 [[3002,0],[steel,glass,steel]],[[3228,2],[flats,glass]],[[3779,2],[glass,steel]],
 [[346,0],[steel,glass,steel]],[[686,15],[brown,stone]],
 [[970,18],[brown,brick,brown]],[[1017,14],[brick,brown,brick,brown]],
 [[1005,21],[concrete]],[[8979,26],[brown,brick]],[[5658,13],[steel]],
 [[7918,6],[yellow]],[[7918,4],[yellow]],[[7918,8],[yellow]],
 [[29434,3],[yellow,concrete,yellow]],[[21434,0],[yellow,concrete]],
 [[20194,1],[concrete]],[[26615,1],[yellow]],[[7979,0],[yellow]],[[7981,0],[yellow]]
];
const materials=new Map(styles.map(([[id,e],s])=>[id+'/'+e,s]));
export function streetMaterial(key,length,height){
 const samples=materials.get(key);
 if(!samples)return;
 const rise=height();if(rise<6)return;
 return samples.map(([source,pixels,width,floors],i)=>{
  const n=samples.length;
  return {source,pixels,start:i/n,end:(i+1)/n,across:Math.max(1,Math.round(length/n/width)),
   up:Math.max(1,Math.round((rise-3.5)/(floors*3.24))),balcony:floors===1}
 })
}

export function usesStreetMaterial(id,edge){
 return materials.has(id+'/'+edge)&&new URLSearchParams(globalThis.location?.search).get('facades')!=='matched'
}
