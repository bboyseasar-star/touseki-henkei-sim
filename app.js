'use strict';
const $=id=>document.getElementById(id), board=$('board'), teal='#007f78', navy='#173b59', coral='#cc5629';
const poly=(pts,c=teal,ghost=false)=>'<polygon points="'+pts.join(' ')+'" stroke="'+c+'" fill="'+c+'" fill-opacity="'+(ghost?0:.14)+'" stroke-width="3" '+(ghost?'stroke-dasharray="8 6"':'')+'/>';
const line=(a,b,c=navy,dash=false)=>'<line x1="'+a[0]+'" y1="'+a[1]+'" x2="'+b[0]+'" y2="'+b[1]+'" stroke="'+c+'" stroke-width="2.5" '+(dash?'stroke-dasharray="7 6"':'')+'/>';
function dot([x,y],name,move=false,dx=0,dy=-19){
 return '<g transform="translate('+x+' '+y+')">'+(move?'<circle r="17" fill="white" stroke="'+coral+'" stroke-width="3"/><circle r="9" fill="'+coral+'"/><circle r="26" fill="transparent" data-drag="1"/>':'<circle r="5" fill="'+navy+'"/>')+'<text x="'+dx+'" y="'+dy+'" text-anchor="middle">'+name+'</text></g>';
}
const button=(id,label,on)=>'<button id="'+id+'" '+(on===undefined?'':'aria-pressed="'+on+'"')+'>'+label+'</button>';
const cross=([x,y],[a,b])=>x*b-y*a, sub=(p,q)=>[p[0]-q[0],p[1]-q[1]], norm=([x,y])=>x*x+y*y;
let task=0, challenge=false, reason=-1, solved=false, drag=null, done=[], offline=false, hints=0;
try{let data=JSON.parse(localStorage.getItem(game.key));if(Array.isArray(data))done=game.tasks.map((_,i)=>data[i]===true)}catch{offline=true}
function status(write=false){
 if(write)try{localStorage.setItem(game.key,JSON.stringify(done))}catch{offline=true}
 $('save').textContent='達成　'+done.filter(Boolean).length+' / '+game.tasks.length+(offline?'　この画面を閉じると記録は残りません':'　この端末に保存');
 $('topicList').innerHTML=game.tasks.map((t,i)=>'<option value="'+i+'">'+(done[i]?'✓ ':'')+(i+1)+'　'+t.name+'</option>').join('');
 $('topicList').value=task;
}
function feedback(msg='',error=false){
 $('message').textContent=msg;$('message').className=error?'no':'';
}
function refresh(){
 board.innerHTML=game.draw();
 $('guide').textContent=game.guide();
 if(!challenge)$('panel').innerHTML=game.free();
}
function invalidate(){
 solved=false;reason=-1;feedback();document.querySelectorAll('.reason').forEach(b=>b.setAttribute('aria-pressed','false'));
}
function show(){
 invalidate();hints=0;
 const q=game.tasks[task];
 $('topic').textContent=q.name;
 $('quest').setAttribute('aria-pressed',challenge);$('free').setAttribute('aria-pressed',!challenge);
 $('tools').innerHTML=game.tools();
 if(challenge)$('panel').innerHTML='<h2>'+q.ask+'</h2><label>図を動かして、理由を１つ選ぼう</label>'+q.reasons.map((r,i)=>'<button class="reason" data-answer="'+i+'" aria-pressed="false">'+r+'</button>').join('')+button('check','確かめる');
 refresh();status();
}
function reset(){drag=null;game.init();show()}
$('free').onclick=()=>{if(challenge){challenge=false;reset()}};
$('quest').onclick=()=>{if(!challenge){challenge=true;reset()}};
$('topicList').onchange=e=>{task=+e.target.value;reset()};
$('reset').onclick=reset;
$('clear').onclick=async()=>{if(await AppModal.confirm(document.title+'の達成記録をすべて消しますか？',{title:'達成記録の消去',okLabel:'記録を消す',cancelLabel:'やめる',tone:'danger'})){done=[];status(true);reset()}};
$('hint').onclick=()=>{const tips=game.tasks[task].tips;feedback(tips[Math.min(hints++,tips.length-1)])};
function action(e){
 const b=e.target.closest('button');if(!b||drag!==null)return;
 if(b.classList.contains('reason')){
 invalidate();reason=+b.dataset.answer;b.setAttribute('aria-pressed','true');refresh();return
 }
 if(b.id!=='check'){game.act(b.id);return}
 const q=game.tasks[task],problem=game.test();
 if(reason<0)return feedback('まず理由を１つ選ぼう。',true);
 if(problem)return feedback(problem,true);
 if(reason!==q.correct)return feedback('図はできたよ。理由をもう一度選んでみよう。',true);
 solved=true;done[task]=true;status(true);refresh();feedback('達成！ '+q.explain);
}
$('panel').onclick=$('tools').onclick=action;
function move(x,y){
 if(game.move(x,y)){invalidate();refresh()}
}
board.onpointerdown=e=>{
 if(!e.target.hasAttribute('data-drag')||drag!==null)return;
 board.focus();drag=e.pointerId;board.setPointerCapture(drag);
};
board.onpointermove=e=>{
 if(drag!==e.pointerId)return;
 const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(board.getScreenCTM().inverse());
 move(Math.round(p.x),Math.round(p.y));
};
board.onlostpointercapture=board.onpointercancel=board.onpointerup=e=>{if(drag===e.pointerId)drag=null};
board.onkeydown=e=>{
 const d={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]}[e.key];
 if(!d)return;e.preventDefault();const p=game.point(),step=e.shiftKey?1:10;move(p[0]+step*d[0],p[1]+step*d[1]);
};
document.querySelector('h1').textContent=document.title;reset();
