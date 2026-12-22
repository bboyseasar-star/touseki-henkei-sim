'use strict';
const $=id=>document.getElementById(id),board=$('board'), key='touseki-henkei-sim:v1';
const letters='ABCD',teal='#06796f',navy='#364f72',red='#b74c1b',gold='#bb7612';
const btn=(id,t,pressed)=>`<button id="${id}" ${pressed===undefined?'':`aria-pressed="${pressed}"`}>${t}</button>`;
const line=(a,b,color=navy,dash='')=>`<line x1="${a[0]}" y1="${a[1]}" x2="${b[0]}" y2="${b[1]}" stroke="${color}" stroke-width="2" stroke-dasharray="${dash}"/>`;
const text=([x,y],t,c=navy,size=20)=>`<text x="${x}" y="${y}" fill="${c}" font-size="${size}" text-anchor="middle">${t}</text>`;
const circle=([x,y],r,fill,c=fill)=>`<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}" stroke="${c}" stroke-width="2"/>`;
const poly=(pts,c,ghost=false)=>`<polygon points="${pts.join(' ')}" stroke="${c}" stroke-width="${ghost?2.5:3}" stroke-linejoin="round" fill="${c}" fill-opacity="${ghost?0:.12}" stroke-dasharray="${ghost?'7 6':''}"/>`;
const name=i=>letters[(i+4)%4];
let task=0,challenge=false,done=[],offline=false,s,undo=[],drag=null,stage='',reason=-1,hit=false,hints=0,paths=[],mode='',picks=[],predict=null;
try{const old=JSON.parse(localStorage.getItem(key));if(Array.isArray(old))done=questions.map((_,i)=>old[i]===true)}catch{offline=true}
function status(write){
 if(write)try{localStorage.setItem(key,JSON.stringify(done))}catch{offline=true}
 $('save').textContent=`達成 ${done.filter(Boolean).length} / 3　${offline?'閉じると記録は残りません':'この端末に保存'}`;
 $('topicList').innerHTML=questions.map((q,i)=>`<option value="${i}">${done[i]?'✓ ':''}${i+1}　${q.name}</option>`).join('');
 $('topicList').value=task;
}
function start(){
 s={i:task===2?3:2,p:task===2?quad[3]:task?[340,100]:base[2],lines:[],marks:[],measure:false,lock:false};
 undo=[];drag=null;mode='';picks=[];predict=null;hints=0;
 $('hints').textContent='';clearResult();status(false);
 $('free').setAttribute('aria-pressed',!challenge);$('quest').setAttribute('aria-pressed',challenge);
 $('question').textContent=questions[task][challenge?'ask':'free'];
 $('condition').textContent=task===2?'破線の四角形と、今の図を比べよう。':'底辺 AB は固定。P は AB より上で自由に動きます。';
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
function draw(){
 const v=points(),[x,y]=s.p;let html='';
 if(task!==2){
  const [a,b,p0]=base;
  html=poly(base,navy,true)+poly(v,teal);
  if(dist(s.p,p0)>24)html+=circle(p0,5,'white',navy)+text([p0[0]-18,p0[1]-8],'P₀');
  for(const [j,m] of s.marks.entries())html+=circle(m,6,gold)+text([m[0],m[1]+29],j+1,gold,16);
  if(s.lock)html+=line([15,y],[585,y],navy,'6 6');
  if(s.measure){
   if(x<200||x>400)html+=line([x,330],x<200?a:b,navy,'5 5');
   html+=line(s.p,[x,330],red)+`<path d="M${x} 318h${x<300?12:-12}v12" fill="none" stroke="${red}" stroke-width="2"/>`;
   html+=text([bound(x+(x>480?-42:42),48,552),(330+y)/2],(330-y)/50+' cm',red,17)+text([300,369],'4 cm',teal);
  }
  if(stage==='reason'||hit)html+=line([16,180],[584,180],teal,'8 6');
 }else{
  const i=s.i,l=quad[(i+3)%4],r=quad[(i+1)%4],o=quad[i];
  html=poly(quad,navy,true)+poly(v,teal);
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
 if(task!==2)html=btn('measure',s.measure?'測定を閉じる':'測る',s.measure)+btn('lock',s.lock?'上下の固定を外す':'今の高さで固定',s.lock);
 else if(mode){
  html=letters.split('').map((c,j)=>btn('ref'+j,c,picks.includes(j))).join('')+btn('back','やめる');
 }else{
  html=btn('line','直線を引く')+btn('parallel','平行線を引く')+btn('erase','補助線を消す');
 }
 $('tools').innerHTML=html;
 if($('erase'))$('erase').disabled=!s.lines.length;
 $('guide').textContent=mode?(picks.length===2?'平行線を通す頂点を選ぼう':(mode==='line'?'元の図の２点を選ぼう':'基準の直線を元の図の２点で選ぼう')+'　'+picks.map(name).join('・')):
 task===2?'点をドラッグ。別の点を選ぶと前の点は元に戻ります。':'点 P をドラッグ、または矢印キーで移動';
}
function observe(){
 let html='';
 if(task!==2){
  if(!challenge&&task===0)html='<p>次に動かすと面積はどうなる？</p><div class="options">'+['増える','変わらない','減る'].map((t,i)=>btn('pred'+i,t,predict?.i===i)).join('')+'</div>';
  if(s.measure)html+=`<div class="measure">底辺 AB　4 cm　／　高さ　${(330-s.p[1])/50} cm<b>今　4 × ${(330-s.p[1])/50} ÷ 2 ＝ ${(330-s.p[1])/25} cm²</b>元　4 × 3 ÷ 2 ＝ 6 cm²</div>`;
  if(task===1)html+=`<div class="marks">見つけた位置　${s.marks.length} か所</div>`;
 }else{
  html='<p>動かす頂点</p><div class="options">'+letters.split('').map((c,i)=>btn('point'+i,c,s.i===i)).join('')+'</div>';
  if(s.lines.length)html+='<div class="lines">'+s.lines.map((l,i)=>btn('remove'+i,l.title+' ×')).join('')+'</div>';
  if(paths.length)html+='<p>見つけた変形　'+paths.length+' 通り</p>';
 }
 $('observe').innerHTML=html;
}
function render(){
 const focused=document.activeElement.id;
 draw();tools();observe();$('undo').disabled=!undo.length;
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
function result(t){$('response').textContent=t}
function check(){
 clearResult();
 const diff=delta(), comparison=diff>0?'元より大きい':diff<0?'元より小さい':'元と同じ';
 if(task===0){
  const change=predict?area2(points())-predict.area:0;
  const prefix=predict&&dist(s.p,predict.p)>0?(Math.sign(change)===1-predict.i?'予想どおり。':'予想と比べよう。'):'';
  if(!challenge)return result(prefix+'面積は'+comparison+'。'+(diff?'どこが変わったのかな？':'違う形でも同じ面積にできるかな？'));
  if(diff||s.p[0]>=200&&s.p[0]<=400)return result('面積は'+comparison+'。'+(diff?'どの長さを比べればよいかな？':'垂線の足はまだ辺 AB 上にあるよ。'));
 }else if(task===1){
  if(diff)return result('面積は'+comparison+'。ほかの位置も試してみよう。');
  if(dist(s.p,base[2])<1)return result('元の頂点とは別の場所を探そう。');
  if(!s.marks.some(p=>dist(p,s.p)<1)){
   saveStep();s.marks.push(s.p.slice());draw();observe();$('undo').disabled=false;
  }else if(s.marks.length<3)return result('そこは記録済み。離れた場所も探そう。');
  if(s.marks.length<3)return result('同じ面積だね。もう１か所見つかるかな？');
  if(!challenge)return result('点はどう並んだ？ 次の場所を測る前に予想してみよう。');
 }else{
  const flat=triangle(points());
  if(flat<0||diff)return result((flat<0?'まだ四角形だね。':'三角形になったね。')+'面積は'+comparison+'。');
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
 if(picks.includes(j)){picks=picks.filter(k=>k!==j);return render()}
 picks.push(j);
 if(picks.length===(mode==='line'?2:3)){
  const [i,k,m]=picks, u=sub(quad[k],quad[i]),a=quad[m??i];
  const title=name(i)+name(k)+(m==null?'':' に平行・'+name(m)+' を通る');
  if(!s.lines.some(l=>cross(l.u,u)===0&&cross(sub(a,l.a),u)===0)){
   saveStep();s.lines.push({a,u,title});
  }else result('その直線はすでに引いてあるよ。');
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
  p=[bound(Math.round(x),35,565),s.lock?s.p[1]:!keyboard&&Math.abs(y-180)<=5?180:y];
 }
 if(dist(p,s.p)<.001)return;
 if(keyboard)saveStep();
 s.p=p;clearResult();draw();if(s.measure)observe();$('undo').disabled=false;
}
board.onpointerdown=e=>{
 const target=e.target.closest('[data-point]');
 if(!target||drag||e.button!==0)return;
 const j=+target.dataset.point;
 if(mode)return toolPoint(j);
 board.focus({preventScroll:true});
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
 if(id==='help')return AppModal.alert('オレンジの点をドラッグします。点を選んで矢印キーでも動かせます。\n\n自由操作では好きなだけ試せます。チャレンジでは図を確かめた後に理由を選びます。\n\n四角形の補助線は元の頂点を基準に引きます。直線は２点、平行線は基準の２点と通る点を選びます。交点の近くでは点が吸い付きます。',{title:'使い方'});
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
 if(id==='test')return check();
 if(id==='check')return judge();
 if(id.startsWith('why')){
  reason=+id.slice(-1);$('message').textContent='';
  document.querySelectorAll('#reasons [aria-pressed]').forEach(b=>b.setAttribute('aria-pressed',b.id===id));return;
 }
 if(id.startsWith('pred')){predict={i:+id.slice(-1),p:s.p.slice(),area:area2(points())};result('予想を選んだね。点を動かしたら図を確かめよう。');return render()}
 if(id.startsWith('ref'))return toolPoint(+id.slice(-1));
 if(['line','parallel','back'].includes(id)){mode=id==='back'?'':id;picks=[];return render()}
 if(id==='measure'){s.measure=!s.measure;return render()}
 if(id==='undo'){if(!undo.length)return;s=undo.pop();picks=[];mode='';clearResult()}
 else if(id==='lock'){saveStep();s.lock=!s.lock}
 else if(id==='erase'){saveStep();s.lines=[]}
 else if(id.startsWith('remove')){saveStep();s.lines.splice(+id.slice(6),1)}
 else if(id.startsWith('point')){if(+id.slice(-1)===s.i)return;saveStep();switchPoint(+id.slice(-1));mode='';picks=[]}
 render();
});
start();


window.addEventListener('resize',draw);
