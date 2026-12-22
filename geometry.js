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
// 直線上へ吸着した点は小数になるので、計算誤差だけを 0 とみなす。
const EPS=1e-6, sign=n=>Math.abs(n)<EPS?0:Math.sign(n);
const bound=(n,a,b)=>Math.min(b,Math.max(a,n));
function valid(v){
 const turns=v.map((p,i)=>sign(turn(v[(i+3)%4],p,v[(i+1)%4])));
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
function triangle(v){return v.findIndex((p,i)=>sign(turn(v[(i+3)%4],p,v[(i+1)%4]))===0)}
function snap(i,p,lines,radius){
 const closest=points=>points.filter(a=>a&&dist(p,a)<radius).sort((a,b)=>dist(p,a)-dist(p,b))[0];
 const near=closest(targets(i));
 if(near)return near;
 const corners=[],feet=[];
 for(const [k,l] of lines.entries()){
   feet.push(project(p,l));
   for(const other of lines.slice(k+1))corners.push(intersection(l,other));
 }
 const on=closest(corners)||closest(feet);
 if(on)return on; // 丸めると線から外れるため、そのまま返す
 return p.map(x=>Math.round(x*4)/4);
}
const questions=[
 {name:'形と面積',free:'P を、平行線にのせたり、線からはなしたりしてみよう。面積が元と同じになるのは、P がどこにあるとき？',ask:'P を、P₀ を通る緑の平行線の上で、P₀ とは別の場所に動かそう。面積が元と同じか、ボタンで確かめよう。',
 tips:['元の三角形と今の三角形で、共通の辺はどこ？','「測る」を押して、底辺と高さがそれぞれ元と変わったか比べよう。','高さは、P から直線 AB に垂直に引いた線の長さ。その線が辺 AB の外側に来ることもあるよ。']},
 {name:'同じ面積になる場所',free:'P₀ を通り、辺 AB に平行な直線を引こう。元の三角形と同じ面積になる P の場所を３か所見つけよう。',ask:'P₀ を通り AB に平行な直線を引こう。その線上の３か所で面積を確かめよう。',
 tips:['一度見つけた場所から、少し離れた場所でも試そう。','底辺 AB は同じ。面積が等しい２つの三角形の高さはどうなる？','見つけた２点を結ぶ直線と辺 AB の向きを比べよう。']},
 {name:'四角形から三角形へ',free:'A〜D の頂点を１つだけ動かして、四角形と同じ面積の三角形を作ろう。',ask:'A〜D の頂点を１つだけ動かして、四角形と同じ面積の三角形を作ろう。できたら、面積が変わらない理由を選ぼう。',
 tips:['辺を延長した線の上に頂点を動かすと、形はどうなる？','動かす頂点の両隣を結ぶ対角線で、四角形を２つの三角形に分けよう。動かない三角形はどっち？','動かす頂点の両隣を結んで底辺にしよう。高さを変えずに動かせる向きは？']}
];
