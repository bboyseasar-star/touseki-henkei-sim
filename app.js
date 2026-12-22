'use strict';
const $=id=>document.getElementById(id),board=$('board'), key='touseki-henkei-sim:v1';
const letters='ABCD',teal='#06796f',navy='#364f72',red='#b74c1b',gold='#bb7612';
const btn=(id,t,pressed)=>`<button id="${id}" ${pressed===undefined?'':`aria-pressed="${pressed}"`}>${t}</button>`;
const line=(a,b,color=navy,dash='')=>`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${color}" stroke-width="2" stroke-dasharray="${dash}"/>`;
const text=([x,y],t,c=navy,size=20)=>`<text x="${x}" y="${y}" fill="${c}" font-size="${size}" text-anchor="middle">${t}</text>`;
const circle=([x,y],r,fill,c=fill)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${c}" stroke-width="2"/>`;
const poly=(pts,c,ghost=false)=>`<polygon points="${pts.join(' ')}" stroke="${c}" stroke-width="${ghost?2.5:3}" stroke-linejoin="round" fill="${c}" fill-opacity="${ghost?0:.12}" stroke-dasharray="${ghost?'7 6':''}"/>`;
const name=i=>letters[(i+4)%4];
let notice='';
const NEAR=15; // これより近い点は、画面で重なって見えるので同じ場所とみなす
let task=0,challenge=false,done=[],offline=false,s,undo=[],drag=null,stage='',reason=-1,hit=false,hints=0,paths=[],mode='',picks=[],predict=null;
try{const old=JSON.parse(localStorage.getItem(key));if(Array.isArray(old))done=questions.map((_,i)=>old[i]===true)}catch{offline=true}
function status(write){
 if(write)try{localStorage.setItem(key,JSON.stringify(done))}catch{offline=true}
 $('save').textContent=`達成 ${done.filter(Boolean).length} / 3　${offline?'閉じると記録は残りません':'この端末に保存'}`;
 $('topicList').innerHTML=questions.map((q,i)=>`<option value="${i}">${done[i]?'✓ ':''}${i+1}　${q.name}</option>`).join('');
 $('topicList').value=task;
}
function start(){
 s={i:task===2?3:2,p:task===2?quad[3]:[340,100],lines:[],marks:[],measure:false};
 notice='';undo=[];drag=null;mode='';picks=[];predict=null;hints=0;
 $('hints').textContent='';clearResult();status(false);
 $('free').setAttribute('aria-pressed',!challenge);$('quest').setAttribute('aria-pressed',challenge);
 $('question').textContent=questions[task][challenge?'ask':'free'];
 $('condition').textContent=[
  '点線が元の三角形、色つきが今の三角形です。同じ矢印の印は平行のしるし。P を動かして「面積を確かめる」を押そう。',
  '点線が元の三角形、色つきが今の三角形です。「平行線を引く」で辺 AB と点 P₀ を選ぼう。P を動かして「この位置を調べる」を押すと、面積が元と同じ場所だけが記録されます（P₀ は数えません）。'+(challenge?'３か所そろったら、最後に理由を選びます。':''),
  '下の①と②の両方に合う図ができたと思ったら「図を確かめる」を押そう。'+(challenge?'合っていたら、最後に理由を選びます。':'')
 ][task];
 $('actions').innerHTML=btn('test',['面積を確かめる','この位置を調べる','図を確かめる'][task])+btn('hint','ヒント');
 $('hints').hidden=true;
 render();document.querySelector('aside').scrollTop=0;
}
function saveStep(){undo.push(structuredClone(s));if(undo.length>80)undo.shift()}
function clearResult(){
 stage='';reason=-1;hit=false;document.body.classList.remove('reasoning');if($('test'))$('test').hidden=false;
 for(const id of ['reasons','response','message'])$(id).replaceChildren();
}
function switchPoint(i){
 if(i===s.i)return;
 s.i=i;s.p=quad[i];clearResult();
}
function points(){return task===2?displaced(s.i,s.p):[base[0],base[1],s.p]}
function delta(){
 const d=area2(points())-area2(task===2?quad:base);
 return sign(d)&&d;
}
function corner(i,p){
 const [x,y]=p,active=i===s.i,movable=task===2||active;
 const label=task===2?name(i):active?'P':name(i);
 const offset=task!==2?(active?[0,-25]:[i?16:-16,27]):[x<300?-21:21,y<210?-17:24];
 const xy=[bound(x+offset[0],16,584),bound(y+offset[1],22,408)];
 return `<g ${movable?'data-point="'+i+'"':''}>`+(movable?circle(p,active?14:10,'white',red)+circle(p,active?7:4,red):circle(p,5,navy))+
 text(xy,label,active?red:navy,22)+(movable?circle(p,Math.max(23,22/(board.getScreenCTM()?.a||1)),'transparent'):'')+'</g>';
}
const original=()=>task===2?quad:base;
const labelOf=j=>task===1&&j===2?'P₀':name(j);
function references(){
 const v=original();
 const edges=v.map((a,j)=>{
  const k=(j+1)%v.length;
  return {a,u:sub(v[k],a),title:labelOf(Math.min(j,k))+labelOf(Math.max(j,k)),edge:true};
 });
 return task===2?edges.concat(s.lines.map(l=>({...l,title:lineName(l)}))):edges;
}
const constructed=()=>s.lines.some(l=>l.u[1]===0&&l.a[1]===base[2][1]);
const lineName=l=>'線'+l.n;
const lineLabels=()=>task!==2?'':s.lines.map(({a,u,n})=>{
 // 画面の内側で直線の端を求め、番号を添える
 const ts=[0,1].flatMap(k=>u[k]?[[[26,574],[26,396]][k][0],[[26,574],[26,396]][k][1]].map(e=>(e-a[k])/u[k]):[]);
 const len=Math.hypot(...u),at=t=>add(add(a,u,t),[u[1]/len,-u[0]/len],14);
 let p=at(Math.min(...ts.filter(t=>t>0)));
 if(dist(p,s.p)<55)p=at(Math.max(...ts.filter(t=>t<0))); // 動かす点と重なるときは反対の端へ
 return `<text x="${bound(p[0],22,578)}" y="${bound(p[1]+6,20,408)}" fill="${gold}" stroke="white" stroke-width="4" paint-order="stroke" font-size="16" text-anchor="middle">${lineName({n})}</text>`;
}).join('');
function addLine(l){
 s.lines.push({...l,n:Math.max(0,...s.lines.map(h=>h.n))+1});
 if(task!==2||dist(s.p,quad[s.i])<.001)return;
 // 先に置いた点が新しい線とほぼ重なるときは、線の上に乗せる
 const p=snap(s.i,s.p,s.lines.map(h=>[h.a,h.u]),4);
 if(valid(displaced(s.i,p))&&dist(p,s.p)>0){s.p=p;clearResult()}
}
const extended=l=>[add(l.a,l.u,-12),add(l.a,l.u,12)];
function parallelMarks(){
 const x=[360,310,230].find(t=>Math.abs(t-s.p[0])>24&&s.marks.every(p=>Math.abs(t-p[0])>18))||360;
 return [180,330].map(y=>`<path d="M${x-8} ${y-7}l10 7 -10 7" fill="none" stroke="${teal}" stroke-width="3.5" stroke-linejoin="round"/>`).join('');
}
function parallelBoard(){
 const v=original(),sel=picks[0]||{};
 let html=poly(v,navy,true);
 references().forEach((l,i)=>{
  const [a,b]=l.edge?[l.a,add(l.a,l.u,1)]:extended(l);
  const active=i===sel.ref;
  html+='<g data-ref="'+i+'" class="reference">'+line(a,b,active?teal:navy).replace('width="2"','width="'+(active?6:3)+'"')+
    line(a,b,'transparent').replace('width="2"','width="'+Math.max(24,28/board.getScreenCTM().a)+'"')+'</g>';
 });
 board.innerHTML=html+lineLabels()+v.map((p,j)=>{
  const on=sel.pt===j;
  return '<g class="reference" data-point="'+j+'">'+circle(p,16,on?teal:'white',on?teal:red)+
   text([p[0],p[1]+6],labelOf(j),on?'white':red,18).replace('<text ','<text class="refLabel" ')+
   circle(p,Math.max(22,21/board.getScreenCTM().a),'transparent')+'</g>';
 }).join('');
}
function selectParallel(next){
 const last=picks[0]||{};
 const {ref,pt}={...last,...next};
 notice='';
 if(ref==null||pt==null){picks=[next];return render()}
 const l=references()[ref],a=original()[pt],u=l.u;
 if(cross(sub(a,l.a),u)===0){
  notice='その点は、選んだ線の上にあるよ。別の点か線を選ぼう。';
 }else if(task===2&&s.lines.some(h=>cross(h.u,u)===0&&cross(sub(a,h.a),u)===0)){
  notice='その直線はすでにあります。';
 }else{
  saveStep();clearResult();
  const title=labelOf(pt)+' を通り '+l.title+' に平行';
  if(task===1)s.lines=[];
  addLine({a,u,title:labelOf(pt)+' を通る平行線'});
  notice=title+'な線を引きました。'+(task===1&&!constructed()?'P₀ を通り AB に平行な線に引き直そう。':task===1&&s.marks.length>2?'「この位置を調べる」を押そう。':'点を動かせます。');
  mode='';picks=[];
 }
 render();
}
function draw(){
 if(mode==="parallel")return parallelBoard();
 const v=points(),[x,y]=s.p;let html='';
 if(task!==2){
  const [a,b,p0]=base;
  html=poly(base,navy,true)+poly(v,teal);
  if(dist(s.p,p0)>=NEAR)html+=circle(p0,5,'white',navy)+text([p0[0]-18,p0[1]-8],'P₀');
  for(const [j,m] of s.marks.entries())html+=circle(m,6,gold)+text([m[0],m[1]+29],j+1,gold,16);
  if(!task||constructed())html+=line([15,180],[585,180],teal,'7 5')+parallelMarks();
  else if(s.lines.length&&!mode)html+=line(...extended(s.lines[0]),gold,'7 5');
  if(s.measure){
   if(x<200||x>400)html+=line([x,330],x<200?a:b,navy,'5 5');
   html+=line(s.p,[x,330],red)+`<path d="M${x} 318h${x<300?12:-12}v12" fill="none" stroke="${red}" stroke-width="2"/>`;
   html+=text([bound(x+(x>480?-42:42),48,552),(330+y)/2],(330-y)/50+' cm',red,17)+text([300,369],'4 cm',teal);
  }

 }else{
  const i=s.i,l=quad[(i+3)%4],r=quad[(i+1)%4],o=quad[i];
  html=poly(quad,navy,true)+poly(v,teal);
  if(mode){
   html='<g opacity=".35">'+html+'</g>';
   for(const {a,u} of s.lines)html+=line(add(a,u,-10),add(a,u,10),gold,'7 4');
   if(picks.length===2){
    const [a,b]=picks.map(j=>quad[j]),u=sub(b,a);
    html+=line(add(a,u,-9),add(a,u,9),teal)+line(a,b,teal);
   }
   board.innerHTML=html+lineLabels()+quad.map((p,j)=>{
    const on=picks.includes(j),c=on?teal:red;
    return '<g class="reference" data-point="'+j+'">'+circle(p,14,on?teal:'white',c)+
      text([p[0],p[1]+6],name(j),on?'white':red,18).replace('<text ','<text class="refLabel" ')+
      circle(p,Math.max(22,22/(board.getScreenCTM()?.a||1)),'transparent')+'</g>';
   }).join('');
   return;
  }
  if(dist(s.p,o)>24)html+=circle(o,5,'white',navy)+text([o[0]-14,o[1]-13],name(i)+'₀');
  for(const {a,u} of s.lines)html+=line(add(a,u,-10),add(a,u,10),gold,'7 4');
  if(stage==='reason'||hit){
   html+=poly([l,quad[(i+2)%4],r],navy)+poly([l,r,s.p],gold)+line(l,r,navy)+line(o,s.p,gold,'6 5');
  }
 }
 board.innerHTML=html+lineLabels()+v.map((p,i)=>corner(i,p)).join('');
}
function tools(){
 let html='';
 const guide=$('guide');
 guide.classList.toggle('drawing',!!mode);
 if(mode==='parallel'){
  const sel=picks[0]||{},refs=references();
  const edge=sel.ref!=null?refs[sel.ref].title:'線',pt=sel.pt!=null?labelOf(sel.pt):'点';
  guide.textContent=notice||(sel.ref!=null?edge+' に平行な線を通す点を選ぼう':sel.pt!=null?pt+' を通る線を、どの線と平行にする？':'図の線と、その平行線を通す点を１つずつ選ぼう。どちらが先でもOK。');
  if(sel.ref==null)html+=refs.map((l,j)=>btn('edge'+j,l.title)).join('');
  else html+=original().map((_,j)=>btn('ref'+j,labelOf(j))).join('');
  html+=btn('back','やめる');
 }else if(mode==='line'){
  html=letters.split('').map((c,j)=>btn('ref'+j,c,picks.includes(j))).join('')+btn('back','やめる');
  guide.textContent=picks.length?name(picks[0])+' と、もう１点を選ぼう':'元の図で直線が通る２点を選ぼう。辺を延ばすときはその両端を選びます。';
 }else{
  if(task!==2)html=btn('measure',s.measure?'測定を閉じる':'測る',s.measure);
  else html=btn('line','直線・辺の延長');
  if(task)html+=btn('parallel',task===1&&s.lines.length?'平行線を引き直す':'平行線を引く');
  if(task===2)html+=btn('erase','線を全消去');
  guide.textContent=notice||(task===2?'点をドラッグしよう。直線や平行線を引くと、動かす場所の目安になります。':'P は AB より上で、上下左右に動かせます。ドラッグまたは矢印キーで移動。');
 }
 $('tools').innerHTML=html;
 if($('erase'))$('erase').disabled=!s.lines.length;
 $('undo').textContent=mode?'↶ 選び直す':'↶ 戻す';
 $('undo').disabled=mode?!picks.length:!undo.length;
 $('test').disabled=!!mode;
}
function observe(){
 let html='';
 if(task!==2){
  if(!challenge&&task===0)html='<p>今の三角形の面積は、元の三角形（点線）と比べてどう？ 予想しよう。</p><div class="options">'+['元より大きい','元と同じ','元より小さい'].map((t,i)=>btn('pred'+i,t,predict?.i===i)).join('')+'</div>';
  if(s.measure)html+=`<div class="measure">底辺 AB　4 cm　／　高さ　${(330-s.p[1])/50} cm<b>今　4 × ${(330-s.p[1])/50} ÷ 2 ＝ ${(330-s.p[1])/25} cm²</b>元　4 × 3 ÷ 2 ＝ 6 cm²</div>`;
  if(task===1)html+=`<div class="marks">${constructed()?"✓ 平行線を引いた":s.lines.length?"P₀ を通り AB に平行な線ではないよ。引き直そう":"平行線はまだ引いていない"}<br>記録　${s.marks.length} か所　${s.marks.length<3?"あと "+(3-s.marks.length)+" か所":"３か所以上見つけたね"}</div>`;
 }else{
  html='<div class="goals"><div id="shape">① ３つの頂点が一直線に並び、図形が三角形になっている</div><div id="equal">② 面積が元の四角形と同じ</div></div>';
  if(mode)html+='<p>作図中は、元の４点を使います。線を引くと、また点を動かせます。</p>';
  else html+='<p>動かす頂点（選び直すと元の形に戻ります）</p><div class="options">'+letters.split('').map((c,i)=>btn('point'+i,c,s.i===i)).join('')+'</div>';
  if(s.lines.length&&!mode)html+='<div class="lines">'+s.lines.map((l,i)=>btn('remove'+i,lineName(l)+'　'+l.title+' ×')).join('')+'</div>';
  if(paths.length)html+='<p>見つけた作り方　'+paths.length+' 通り</p>';
 }
 $('observe').innerHTML=html;
}
function render(){
 const focused=document.activeElement.id;
 draw();tools();observe();
 if(focused&&$(focused)&&document.activeElement===document.body)$(focused).focus({preventScroll:true});
}
const tri=(...k)=>'三角形 '+k.map(name).sort().join('');
const parts=()=>[tri(s.i-1,s.i+1,s.i+2),tri(s.i-1,s.i,s.i+1)]; // 動かない部分、形が変わる部分
function reasons(){
 const i=s.i,[still,moved]=parts();
 const diag=[name(i-1),name(i+1)].sort().join('');
 if(task===2)return [
 still+' は元のまま。'+moved+' も、底辺 '+diag+' が共通で、高さが元と同じだから',
 '動かした点につながる２辺の長さがどちらも変わらないから',
 '頂点を１つだけ動かせば、どこに置いても面積は等しいから'];
 if(task===1)return ['A から P までの長さが、どこでも同じだから','底辺 AB が共通で、高さがどこでも同じだから','三角形の３つの辺の長さが、どれも変わらないから'];
 return ['２本の斜めの辺が元と同じ長さだから','底辺だけが同じなら、どんな高さでも面積は同じだから','底辺 AB が共通で、垂直に測った高さも同じだから'];
}
function result(t){
 $('response').textContent=t;
 $('response').scrollIntoView({block:'nearest'});
}
function check(){
 clearResult();
 const diff=delta(), comparison=diff>0?'元より大きい':diff<0?'元より小さい':'元と同じ';
 if(task===0){
  const prefix=predict?(sign(diff)===1-predict.i?'予想どおり！ ':'予想とはちがったね。'):'';
  if(diff)return result(prefix+'面積は'+comparison+'よ。'+(challenge?'P を緑の平行線にのせよう。':'P を別の場所に動かして、また確かめよう。'));
  if(dist(s.p,base[2])<NEAR)return result(prefix+'P が P₀ と重なっているから、面積は元と同じだよ。P₀ とは別の場所でも試そう。');
  if(challenge){done[0]=true;status(true)}
  hit=true;stage='solved';
  $('message').innerHTML=btn('next','次のテーマへ →');
  result(prefix+(challenge?'達成！ ':'面積が元と同じになったね！ ')+'底辺 AB は共通。平行線の間の距離はどこも同じ。だから高さも同じで、面積も同じだね。'+(challenge?'':'チャレンジでも試そう。'));
  return $('message').scrollIntoView({block:'nearest'});
 }else if(task===1){
  if(diff)return result('面積は'+comparison+'ので、記録されません。ほかの場所も試そう。');
  if(dist(s.p,base[2])<NEAR)return result('P₀ の場所は数えません。P を別の場所に動かそう。');
  if(!s.marks.some(p=>dist(p,s.p)<NEAR)){
   saveStep();s.marks.push(s.p.slice());draw();observe();$('undo').disabled=false;
  }else if(s.marks.length<3)return result('そこはもう記録したよ。番号のついた点とは別の場所も探そう。');
  if(s.marks.length<3)return result('元と同じ面積！ この場所を記録したよ。番号のついた点とは別の場所も探そう。');
  if(!constructed())return result('３点を記録したね。次に、P₀ を通り AB に平行な線を引こう。引けたら、もう一度「この位置を調べる」を押そう。');
  if(!challenge)return result(s.marks.length>3?'ここも元と同じ面積！ 平行線の上なら、どこでも高さが同じだね。チャレンジでも試そう。':'３か所とも平行線の上にあるね。線の上のほかの場所でも面積は同じかな？ P を動かして調べよう。');
 }else{
  const flat=triangle(points());
  if(flat<0||diff)return result('① 形　'+(flat<0?'まだ四角形':'✓ 三角形')+'　② 面積　'+(diff?'':'✓ ')+comparison);
  const id=s.i+'-'+flat;
  if(!paths.includes(id))paths.push(id);
  observe();
  if(!challenge){hit=true;draw();return result('同じ面積の三角形ができた！ '+parts()[0]+' は動いていない部分、'+parts()[1]+' は形が変わった部分だよ。ほかの頂点でも試そう。');}
 }
 stage='reason';document.body.classList.add('reasoning');draw();
 result(task===1?'平行線の上なら、P をどこに置いても面積が同じなのはなぜ？ １つ選ぼう。':'図ができたね。面積が元の四角形と同じなのはなぜ？ １つ選ぼう。');
 $('reasons').innerHTML=reasons().map((t,i)=>btn('why'+i,t,false)).join('')+btn('check','理由を確かめる');
 $('test').hidden=true;
 guardReasons();
 $('reasons').scrollIntoView({block:'nearest'});
}
// 直前のボタンと同じ場所に選択肢が出るので、続けて押しても選ばれず、カーソルを動かすまで光らないようにする
let guardTimer=0;
function guardReasons(){
 const c=$('reasons').classList;
 c.add('locked','quiet');
 clearTimeout(guardTimer);guardTimer=setTimeout(()=>c.remove('locked'),500);
}
document.addEventListener('pointermove',e=>{if(e.movementX||e.movementY)$('reasons').classList.remove('quiet')});
function judge(){
 if(stage!=='reason')return;
 if(reason!==[2,1,0][task]){
  $('message').textContent=reason<0?'理由を１つ選ぼう。':task===2?'図は正しいけれど、理由がちがうよ。'+parts().join(' と ')+' を、それぞれ元の図と比べよう。':'その理由ではないよ。P を動かしても変わらないものは何かな？';
 }else{
  hit=true;stage='solved';document.body.classList.remove('reasoning');done[task]=true;status(true);
  const explanation=task===2?parts()[0]+' はそのまま。'+parts()[1]+' も、底辺と高さが元と同じ。だから全体の面積も同じだね。':task===1?'平行線の間の距離はどこも同じ。底辺も高さも同じだから、面積も同じだね。':'垂線の足が辺の外でも、高さが等しければ面積は同じだね。';
  $('reasons').replaceChildren();result('達成！ '+explanation);
  $('message').innerHTML=task===2?btn('again','別の方法で試す'):btn('next','次のテーマへ →');
 }
 $('message').scrollIntoView({block:'nearest'});
}
function toolPoint(j){
 if(mode==='parallel')return selectParallel({pt:j});
 if(picks.includes(j)){picks=picks.filter(k=>k!==j);return render()}
 picks.push(j);
 if(picks.length===2){
  const [i,k]=picks, u=sub(quad[k],quad[i]),a=quad[i];
  const title=name(i)+name(k);
  if(!s.lines.some(l=>cross(l.u,u)===0&&cross(sub(a,l.a),u)===0)){
   saveStep();addLine({a,u,title:'直線 '+title});notice='直線 '+title+' を引きました。点を動かせます。';
  }else notice='その直線はすでにあります。点をドラッグできます。';
  mode='';picks=[];
 }
 render();
}
function move(x,y,keyboard=false){
 let p;
 if(task===2){
  p=snap(s.i,[bound(x,30,570),bound(y,35,387)],s.lines.map(l=>[l.a,l.u]),keyboard?4:12);
  if(!valid(displaced(s.i,p)))return;
 }else{
  y=bound(Math.round(y/5)*5,55,295);
  p=[bound(Math.round(x),35,565),!keyboard&&Math.abs(y-180)<=5?180:y];
 }
 if(dist(p,s.p)<.001)return;
 if(keyboard)saveStep();
 s.p=p;clearResult();draw();if(s.measure||predict){predict=null;observe()}$('undo').disabled=false;
}
board.onpointerdown=e=>{
 const ref=e.target.closest('[data-ref]');
 if(mode==='parallel'&&ref&&e.button===0)return selectParallel({ref:+ref.dataset.ref});
 const target=e.target.closest('[data-point]');
 if(!target||drag||e.button!==0)return;
 const j=+target.dataset.point;
 if(mode)return toolPoint(j);
 notice='';board.focus({preventScroll:true});
 saveStep();if(task===2)switchPoint(j);
 drag={id:e.pointerId,from:[e.clientX,e.clientY],p:s.p.slice(),changed:false};
 board.setPointerCapture(e.pointerId);render();
};
board.onpointermove=e=>{
 if(!drag||drag.id!==e.pointerId)return;
 const k=board.getScreenCTM().a;
 const dx=(e.clientX-drag.from[0])/k,dy=(e.clientY-drag.from[1])/k;
 if(!drag.changed&&Math.hypot(dx,dy)<2)return;
 drag.changed=true;move(drag.p[0]+dx,drag.p[1]+dy);
};
board.onlostpointercapture=board.onpointerup=board.onpointercancel=e=>{
 if(!drag||drag.id!==e.pointerId)return;
 if(!drag.changed&&undo.at(-1)?.i===s.i)undo.pop();
 drag=null;render();
};
board.onkeydown=e=>{
 const v={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
 if(!v||drag||mode)return;
 e.preventDefault();move(...add(s.p,v,e.shiftKey?5:10),true);
};
$('topicList').onchange=e=>{task=+e.target.value;start()};
document.addEventListener('click',async e=>{
 const id=e.target.closest('button')?.id;
 if(!id||drag||AppModal.isOpen())return;
 if(id==='help')return AppModal.alert('オレンジの点をドラッグして動かします。点を選んで矢印キーでも動かせます（Shift を押しながらだと、細かく動きます）。\n\n自由操作：好きなだけ試せます。達成の記録はつきません。\nチャレンジ：課題ができると達成の記録がつきます。テーマ２と３では、最後に理由も選びます。\n\n平行線の引き方（テーマ２・３）：「平行線を引く」を押し、平行にしたい線と、通る点を１つずつ選びます。\n直線の引き方（テーマ３）：「直線・辺の延長」を押し、通る点を２つ選びます。\n\nテーマ３では、引いた線の近くに点を動かすと、線にぴったり重なります。',{title:'使い方'});
 if(id==='clear'){
  if(await AppModal.confirm('この端末の３テーマの達成記録を消しますか？',{title:'達成記録を消す',cancelLabel:'やめる',okLabel:'消す'})){done=[];paths=[];status(true);start()}return;
 }
 if(id==='quest'||id==='free'){if(challenge!==(id==='quest')){challenge=id==='quest';start()}return}
 if(id==='next'){task++;return start()}
 if(id==='reset'||id==='again'){return start()}
 if(id==='hint'){
  if(stage==='reason'&&!hints)hints=1; // １つ目は図の作り方のヒント
  $('hints').hidden=false;$('hints').textContent=questions[task].tips[hints++];
  $('hint').textContent=hints===3?'最初のヒント':'次のヒント';hints%=3;
  $('hints').scrollIntoView({block:'nearest'});return;
 }
 if(id==='test'&&!mode){notice='';tools();return check()}
 if(id==='check')return judge();
 if(id.startsWith('why')){
  reason=+id.slice(-1);$('message').textContent='';
  document.querySelectorAll('#reasons [aria-pressed]').forEach(b=>b.setAttribute('aria-pressed',b.id===id));return;
 }
 if(id.startsWith('pred')){clearResult();predict={i:+id.slice(-1)};result('予想を選んだね。「面積を確かめる」を押そう。');return render()}
 notice='';
 if(mode&&id==='undo'){picks.pop();return render()}
 if(id.startsWith('edge')&&mode==='parallel')return selectParallel({ref:+id.slice(4)});
 if(id.startsWith('ref'))return toolPoint(+id.slice(-1));
 if(['line','parallel','back'].includes(id)){mode=id==='back'?'':id;picks=[];return render()}
 if(id==='measure'){s.measure=!s.measure;render();if(s.measure)document.querySelector('.measure').scrollIntoView({block:'nearest'});return}
 if(id==='undo'){if(!undo.length)return;s=undo.pop();predict=null;picks=[];mode='';clearResult()}

 else if(id==='erase'){saveStep();s.lines=[]}
 else if(id.startsWith('remove')){saveStep();s.lines.splice(+id.slice(6),1)}
 else if(id.startsWith('point')){if(+id.slice(-1)===s.i)return;saveStep();switchPoint(+id.slice(-1));mode='';picks=[]}
 render();
});
start();


window.addEventListener('resize',draw);
