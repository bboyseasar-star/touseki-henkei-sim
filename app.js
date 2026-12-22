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
let task=0,challenge=false,done=[],offline=false,s,undo=[],drag=null,stage='',reason=-1,hit=false,hints=0,paths=[],mode='',picks=[],predict=null;
try{const old=JSON.parse(localStorage.getItem(key));if(Array.isArray(old))done=questions.map((_,i)=>old[i]===true)}catch{offline=true}
function status(write){
 if(write)try{localStorage.setItem(key,JSON.stringify(done))}catch{offline=true}
 $('save').textContent=`達成 ${done.filter(Boolean).length} / 3　${offline?'閉じると記録は残りません':'この端末に保存'}`;
 $('topicList').innerHTML=questions.map((q,i)=>`<option value="${i}">${done[i]?'✓ ':''}${i+1}　${q.name}</option>`).join('');
 $('topicList').value=task;
}
function start(){
 s={i:task===2?3:2,p:task===2?quad[3]:[340,100],lines:[],marks:[],measure:false,serial:1};
 notice='';undo=[];drag=null;mode='';picks=[];predict=null;hints=0;
 $('hints').textContent='';clearResult();status(false);
 $('free').setAttribute('aria-pressed',!challenge);$('quest').setAttribute('aria-pressed',challenge);
 $('question').textContent=questions[task][challenge?'ask':'free'];
 $('condition').textContent=[
  '同じ矢印の印は平行のしるし。P₀ は元の頂点です。P を動かして「図を確かめる」を押そう。',
  '「平行線を引く」で辺 AB と点 P₀ を選ぼう。P を動かし「この位置を調べる」で P₀ 以外の３か所を記録しよう。',
  '動かすのは A〜D のうち１点だけ。'
 ][task];
 $('actions').innerHTML=btn('test',task===1?'この位置を調べる':'図を確かめる')+btn('hint','ヒント');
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
function delta(){return area2(points())-area2(task===2?quad:base)}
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
 return task===2?edges.concat(s.lines):edges;
}
const constructed=()=>s.lines.some(l=>l.u[1]===0&&l.a[1]===base[2][1]);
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
 board.innerHTML=html+v.map((p,j)=>{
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
  notice='その点は基準の線上にあります。選び直そう。';
 }else if(task===2&&s.lines.some(h=>cross(h.u,u)===0&&cross(sub(a,h.a),u)===0)){
  notice='その直線はすでにあります。';
 }else{
  saveStep();clearResult();
  const title=labelOf(pt)+' を通り '+l.title+' に平行';
  if(task===1)s.lines=[];
  s.lines.push({a,u,title:task===2?'補助線'+(s.serial++)+'（'+labelOf(pt)+'）':title});
  notice=title+'な線を引きました。点を動かせます。';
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
  if(dist(s.p,p0)>24)html+=circle(p0,5,'white',navy)+text([p0[0]-18,p0[1]-8],'P₀');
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
   board.innerHTML=html+quad.map((p,j)=>{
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
 board.innerHTML=html+v.map((p,i)=>corner(i,p)).join('');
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
  guide.textContent=notice||(task===2?'点をドラッグ。対角線は「直線・辺の延長」で引けます。':'P は AB より上で、上下左右に動かせます。ドラッグまたは矢印キーで移動。');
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
  if(!challenge&&task===0)html='<p>次に動かすと面積はどうなる？</p><div class="options">'+['増える','変わらない','減る'].map((t,i)=>btn('pred'+i,t,predict?.i===i)).join('')+'</div>';
  if(s.measure)html+=`<div class="measure">底辺 AB　4 cm　／　高さ　${(330-s.p[1])/50} cm<b>今　4 × ${(330-s.p[1])/50} ÷ 2 ＝ ${(330-s.p[1])/25} cm²</b>元　4 × 3 ÷ 2 ＝ 6 cm²</div>`;
  if(task===1)html+=`<div class="marks">${constructed()?"✓ 平行線":s.lines.length?"線を見直そう":"平行線は未作図"}　／　記録　${s.marks.length} か所　${s.marks.length<3?"あと "+(3-s.marks.length)+" か所":"３か所以上見つけたね"}</div>`;
 }else{
  html='<div class="goals"><div id="shape">① ３点が一直線に並び、外側が三角形</div><div id="equal">② 面積が元の四角形と同じ</div></div>';
  if(mode)html+='<p>作図中は、元の４点を使います。線を引くと、また点を動かせます。</p>';
  else html+='<p>動かす頂点（選び直すと元の形に戻ります）</p><div class="options">'+letters.split('').map((c,i)=>btn('point'+i,c,s.i===i)).join('')+'</div>';
  if(s.lines.length&&!mode)html+='<div class="lines">'+s.lines.map((l,i)=>btn('remove'+i,l.title+' ×')).join('')+'</div>';
  if(paths.length)html+='<p>見つけた変形　'+paths.length+' 通り</p>';
 }
 $('observe').innerHTML=html;
}
function render(){
 const focused=document.activeElement.id;
 draw();tools();observe();
 if(focused&&$(focused)&&document.activeElement===document.body)$(focused).focus({preventScroll:true});
}
function reasons(){
 const i=s.i;
 const diag=[name(i-1),name(i+1)].sort().join('');
 if(task===2)return [
 '残った三角形が共通で、変形した部分は底辺 '+diag+' と高さが同じだから',
 '動かした点につながる２辺の長さがどちらも変わらないから',
 '頂点を１つだけ動かせば、どこに置いても面積は等しいから'];
 if(task===1)return ['３点は AB に垂直な直線上にある','３点は AB に平行な直線上にあり、高さが等しい','３点は A からの距離がすべて等しい'];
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
  const change=predict?area2(points())-predict.area:0;
  const prefix=predict&&dist(s.p,predict.p)>0?(Math.sign(change)===1-predict.i?'予想どおり。':'予想と比べよう。'):'';
  if(diff)return result(prefix+'面積は'+comparison+'。P を平行線上に移すとどうなる？');
  if(dist(s.p,base[2])<1)return result('P₀ と重ならない場所で試そう。');
  if(challenge){done[0]=true;status(true)}
  hit=true;stage='solved';
  $('message').innerHTML=btn('next','次のテーマへ →');
  result(prefix+'達成！ 底辺 AB は共通。平行線の間の距離が高さだから、面積も同じだね。');
  return $('message').scrollIntoView({block:'nearest'});
 }else if(task===1){
  if(diff)return result('面積は'+comparison+'。ほかの位置も試してみよう。');
  if(dist(s.p,base[2])<1)return result('元の頂点とは別の場所を探そう。');
  if(!s.marks.some(p=>dist(p,s.p)<1)){
   saveStep();s.marks.push(s.p.slice());draw();observe();$('undo').disabled=false;
  }else if(s.marks.length<3)return result('そこは記録済み。離れた場所も探そう。');
  if(s.marks.length<3)return result('同じ面積だね。印のない場所も探そう。');
  if(!constructed())return result('３点を記録したね。P₀ を通り AB に平行な線を引いて、もう一度確かめよう。');
  if(!challenge)return result('点はどう並んだ？ 次の場所を測る前に予想してみよう。');
 }else{
  const flat=triangle(points());
  if(flat<0||diff)return result('① 形　'+(flat<0?'まだ四角形':'✓ 三角形')+'　② 面積　'+(diff?'':'✓ ')+comparison);
  const id=s.i+'-'+flat;
  if(!paths.includes(id))paths.push(id);
  observe();
  if(!challenge){hit=true;draw();return result('同じ面積の三角形ができた！ 変わらない部分はどこ？ ほかの作り方も探そう。');}
 }
 stage='reason';document.body.classList.add('reasoning');draw();
 result(task===1?'３点はどう並んでいる？':'図ができたね。なぜ面積が同じなのかな？');
 $('reasons').innerHTML=reasons().map((t,i)=>btn('why'+i,t,false)).join('')+btn('check','理由を確かめる');
 $('test').hidden=true;
 $('reasons').scrollIntoView({block:'nearest'});
}
function judge(){
 if(stage!=='reason')return;
 if(reason!==[2,1,0][task]){
  $('message').textContent=reason<0?'理由を１つ選ぼう。':'図はできているよ。'+(task===2?'色分けした２つの部分を比べよう。':'高さをどこからどこまで測るか考えよう。');
 }else{
  hit=true;stage='solved';document.body.classList.remove('reasoning');done[task]=true;status(true);
  const explanation=task===2?'共通の部分に、同じ底辺と高さをもつ三角形を加えたね。別の頂点ならどうなる？':task===1?'同じ側で高さが等しい点は、AB に平行な直線上に並ぶね。':'垂線の足が辺の外でも、高さが等しければ面積は同じだね。';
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
   saveStep();s.lines.push({a,u,title});notice='直線 '+title+' を引きました。点を動かせます。';
  }else notice='その直線はすでにあります。点をドラッグできます。';
  mode='';picks=[];
 }
 render();
}
function move(x,y,keyboard=false){
 let p;
 if(task===2){
  p=snap(s.i,[bound(x,30,570),bound(y,35,387)],keyboard?[]:s.lines.map(l=>[l.a,l.u]),keyboard?4:12);
  if(!valid(displaced(s.i,p)))return;
 }else{
  y=bound(Math.round(y/5)*5,55,295);
  p=[bound(Math.round(x),35,565),!keyboard&&Math.abs(y-180)<=5?180:y];
 }
 if(dist(p,s.p)<.001)return;
 if(keyboard)saveStep();
 s.p=p;clearResult();draw();if(s.measure)observe();$('undo').disabled=false;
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
 if(id==='help')return AppModal.alert('オレンジの点をドラッグします。点を選んで矢印キーでも動かせます。\n\n自由操作では好きなだけ試せます。チャレンジの２と３では図を確かめた後に理由を選びます。\n\n四角形の補助線は元の頂点を基準に引きます。直線は２点、平行線は辺や引いた直線と、通る点を選びます。点と線はどちらを先に選んでもかまいません。交点の近くでは点が吸い付きます。',{title:'使い方'});
 if(id==='clear'){
  if(await AppModal.confirm('この端末の３テーマの達成記録を消しますか？',{title:'達成記録を消す',cancelLabel:'やめる',okLabel:'消す'})){done=[];paths=[];status(true);start()}return;
 }
 if(id==='quest'||id==='free'){if(challenge!==(id==='quest')){challenge=id==='quest';start()}return}
 if(id==='next'){task++;return start()}
 if(id==='reset'||id==='again'){return start()}
 if(id==='hint'){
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
 if(id.startsWith('pred')){predict={i:+id.slice(-1),p:s.p.slice(),area:area2(points())};result('予想を選んだね。点を動かしたら図を確かめよう。');return render()}
 notice='';
 if(mode&&id==='undo'){picks.pop();return render()}
 if(id.startsWith('edge')&&mode==='parallel')return selectParallel({ref:+id.slice(4)});
 if(id.startsWith('ref'))return toolPoint(+id.slice(-1));
 if(['line','parallel','back'].includes(id)){mode=id==='back'?'':id;picks=[];return render()}
 if(id==='measure'){s.measure=!s.measure;render();if(s.measure)document.querySelector('.measure').scrollIntoView({block:'nearest'});return}
 if(id==='undo'){if(!undo.length)return;s=undo.pop();picks=[];mode='';clearResult()}

 else if(id==='erase'){saveStep();s.lines=[]}
 else if(id.startsWith('remove')){saveStep();s.lines.splice(+id.slice(6),1)}
 else if(id.startsWith('point')){if(+id.slice(-1)===s.i)return;saveStep();switchPoint(+id.slice(-1));mode='';picks=[]}
 render();
});
start();


window.addEventListener('resize',draw);
