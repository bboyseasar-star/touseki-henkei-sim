'use strict';
// SVG の座標で計算。四角形の８つの変形先はすべて 1/4 単位で表せる。
const base=[[200,330],[400,330],[260,180]], quad=[[210,258],[385,258],[375,158],[235,158]];
const sub=(p,q)=>[p[0]-q[0],p[1]-q[1]];
const cross=(p,q)=>p[0]*q[1]-p[1]*q[0];
const dot=(p,q)=>p[0]*q[0]+p[1]*q[1];
const turn=(a,b,c)=>cross(sub(b,a),sub(c,a));
const dist=(p,q)=>Math.hypot(...sub(p,q));
const add=(p,d,t=1)=>[p[0]+t*d[0],p[1]+t*d[1]];
const area2=v=>Math.abs(v.reduce((sum,p,i)=>sum+cross(p,v[(i+1)%v.length]),0));
const bound=(n,a,b)=>Math.min(b,Math.max(a,n));
function valid(v){
 const turns=v.map((p,i)=>turn(v[(i+3)%4],p,v[(i+1)%4]));
 if(v.some((p,i)=>v.some((q,j)=>i!==j&&dist(p,q)<24)))return false;
 // 交差を除く。一直線のときは真ん中の点が線分上にあること。
 if(turns.some((t,i)=>!t&&dot(sub(v[(i+3)%4],v[i]),sub(v[(i+1)%4],v[i]))>=0))return false;
 return turns.filter(t=>t<0).length>=3;
}
function intersection([p,u],[q,v]){
 const det=cross(u,v);
 return det?add(p,u,cross(sub(q,p),v)/det):null;
}
function project(p,[a,v]){
 return add(a,v,dot(sub(p,a),v)/dot(v,v));
}
function targets(i){
 const l=quad[(i+3)%4],r=quad[(i+1)%4],o=quad[(i+2)%4];
 return [l,r].map(n=>intersection([quad[i],sub(l,r)],[o,sub(n,o)]));
}
function displaced(i,p){return quad.map((v,j)=>j===i?p:v)}
function triangle(v){return v.findIndex((p,i)=>turn(v[(i+3)%4],p,v[(i+1)%4])===0)}
function snap(i,p,lines,radius){
 const closest=points=>points.filter(a=>a&&dist(p,a)<radius).sort((a,b)=>dist(p,a)-dist(p,b))[0];
 const near=closest(targets(i));
 if(near)return near;
 const corners=[],feet=[];
 for(const [k,l] of lines.entries()){
   feet.push(project(p,l));
   for(const other of lines.slice(k+1))corners.push(intersection(l,other));
 }
 const q=closest(corners)||closest(feet)||p;
 return q.map(x=>Math.round(x*4)/4);
}
const questions=[
 {name:'形と面積',free:'点 P をどう動かすと、面積が変わる？ 変わらないのはどんなとき？',ask:'高さを表す垂線の足が辺 AB の外にあっても、元と同じ面積の三角形は作れる？',
 tips:['元の三角形と今の三角形で、共通の辺はどこ？','「測る」で、底辺と高さのどちらが変わったか比べよう。','高さは辺 AB を延長した直線までの垂直な距離。足が辺の外にあっても測れるよ。']},
 {name:'同じ面積になる場所',free:'元と同じ面積になる点 P はどこにある？ いくつ見つかるかな？',ask:'元と同じ面積になる場所を、元の頂点以外に３つ見つけよう。どんな並びになる？',
 tips:['一度見つけた場所から、少し離れた場所でも試そう。','底辺 AB は同じ。面積が等しい２つの三角形の高さはどうなる？','見つけた２点を結ぶ直線と辺 AB の向きを比べよう。']},
 {name:'四角形から三角形へ',free:'１つの頂点を動かして、面積を変えずに三角形を作れるかな？',ask:'どの頂点をどこへ動かせば、面積が同じ三角形になる？ 動かせるのは１点だけ。',
 tips:['三角形に見えるのは、どの３点がどんな並びになるとき？','四角形を２つの三角形に分けると、動かない部分はどこ？','動かす頂点の両隣を結んで底辺にしよう。高さを変えずに動かせる向きは？']}
];
