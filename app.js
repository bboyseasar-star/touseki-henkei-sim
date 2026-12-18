'use strict';
const $=id=>document.getElementById(id), board=$('board'), teal='#007f78', navy='#173b59', coral='#cc5629';
const poly=(pts,c=teal,ghost=false)=>'<polygon points="'+pts.join(' ')+'" stroke="'+c+'" fill="'+c+'" fill-opacity="'+(ghost?0:.14)+'" stroke-width="3" '+(ghost?'stroke-dasharray="8 6"':'')+'/>';
const line=(a,b,c=navy,dash=false)=>'<line x1="'+a[0]+'" y1="'+a[1]+'" x2="'+b[0]+'" y2="'+b[1]+'" stroke="'+c+'" stroke-width="2.5" '+(dash?'stroke-dasharray="7 6"':'')+'/>';
function dot([x,y],name,move=false,dx=0,dy=-19){
 return '<g transform="translate('+x+' '+y+')">'+(move?'<circle r="17" fill="white" stroke="'+coral+'" stroke-width="3"/><circle r="9" fill="'+coral+'"/><circle r="26" fill="transparent" data-drag="1"/>':'<circle r="5" fill="'+navy+'"/>')+'<text x="'+dx+'" y="'+dy+'" text-anchor="middle">'+name+'</text></g>';
}
const button=(id,label,on,title)=>'<button id="'+id+'" '+(on===undefined?'':'aria-pressed="'+on+'" ')+(title?'title="'+title+'"':'')+'>'+label+'</button>';
const cross=([x,y],[a,b])=>x*b-y*a, sub=(p,q)=>[p[0]-q[0],p[1]-q[1]], norm=([x,y])=>x*x+y*y;
// 図の記号（平行の矢印・等しい長さの印・直角の印・名前）
const r1=v=>Math.round(v*10)/10;
const unit=(a,b)=>{const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1;return[dx/l,dy/l]};
const along=(a,b,t)=>[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
const pathOf=(pts,c,w=2.5)=>'<path d="M'+pts.map(([x,y])=>r1(x)+' '+r1(y)).join('L')+'" stroke="'+c+'" fill="none" stroke-width="'+w+'" stroke-linecap="round" stroke-linejoin="round"/>';
function arrowMark(a,b,t=.5,c=navy){
 const [ux,uy]=unit(a,b),[mx,my]=along(a,b,t),nx=-uy,ny=ux,s=9,w=7;
 return pathOf([[mx-s*ux+w*nx,my-s*uy+w*ny],[mx,my],[mx-s*ux-w*nx,my-s*uy-w*ny]],c,3);
}
function tickMark(a,b,t=.5,c=navy){
 const [ux,uy]=unit(a,b),[mx,my]=along(a,b,t),nx=-uy*9,ny=ux*9;
 return [-3,3].map(k=>pathOf([[mx+k*ux+nx,my+k*uy+ny],[mx+k*ux-nx,my+k*uy-ny]],c,2.5)).join('');
}
function rightMark(o,p,q,c=navy,s=15){
 const u=unit(o,p),v=unit(o,q);
 return pathOf([[o[0]+s*u[0],o[1]+s*u[1]],[o[0]+s*u[0]+s*v[0],o[1]+s*u[1]+s*v[1]],[o[0]+s*v[0],o[1]+s*v[1]]],c,2);
}
const nameAt=([x,y],s,cls='')=>'<text x="'+r1(x)+'" y="'+r1(y)+'" text-anchor="middle" class="'+cls+'">'+s+'</text>';
// 用語の説明（ⓘ）
const TERMS={
 '底辺':['底辺・高さ','底辺は、面積を計算するときに下に置く辺。\n高さは、頂点から底辺をふくむ直線までの、いちばん短い長さ（垂直に測る）。'],
 '垂線':['垂線・垂線の足','垂線は、点から直線に垂直に下ろした線。\n垂線の足は、垂線が直線とぶつかる点。'],
 '延長':['延長','辺を、まっすぐ先までのばした線。'],
 '平行':['平行（∥）','どこまでのばしても交わらない２本の直線。\n２本の間のはばは、どこでも同じ。'],
 '等積':['等積','面積が等しいこと（形はちがってよい）。'],
 '合同':['合同','ぴったり重なること（裏返して重なるのもふくむ）。'],
 '仮定':['仮定・結論','「○○ならば△△」の、○○が仮定、△△が結論。'],
 '反例':['反例','仮定は成り立つのに、結論が成り立たない例。\n１つ見つかれば「いつでも成り立つ」とは言えない。'],
 '対角線':['対角線','となり合わない頂点どうしを結んだ線分。'],
 '四角形':['長方形・ひし形・平行四辺形','長方形は、４つの角がすべて直角な四角形。\nひし形は、４つの辺がすべて等しい四角形。\n平行四辺形は、２組の向かい合う辺がそれぞれ平行な四角形。']
};
const TERM_RE=/\[\[([^\]|]+)(?:\|([^\]]+))?\]\]/g;
const plain=s=>String(s).replace(TERM_RE,(m,k,l)=>l||k);
function mark(s,seen){
 return String(s).replace(TERM_RE,(m,k,l)=>{
 const text=l||k;
 if(!TERMS[k]||seen.has(k))return text;
 seen.add(k);
 return text+'<button type="button" class="term" data-term="'+k+'" aria-label="「'+TERMS[k][0]+'」の説明">ⓘ</button>';
 });
}
const INTRO='① 右の「テーマを選ぶ」で、やってみたいテーマを選ぶ。\n② まず「自由操作」。オレンジの輪がついた点を指でずらしてみよう（点を選んで矢印キーでも動く）。何が変わって、何が変わらないかを見つけよう。自由操作には正解も記録もありません。\n③ わかってきたら「チャレンジ」。お題のとおりに図を動かし、理由を１つ選んで「確かめる」。図と理由の両方が合えば達成。何回やり直してもOK。\n④ こまったら「ヒントを見る」。押すたびに少しずつくわしくなります。\n⑤「↺ 初期位置に戻す」で図が最初にもどります（達成の記録は消えません）。';
const CIRCLED='①②③④⑤⑥⑦⑧';
let task=0, challenge=false, reason=-1, solved=false, drag=null, done=[], offline=false, hints=0, hintText='';
try{let data=JSON.parse(localStorage.getItem(game.key));if(Array.isArray(data))done=game.tasks.map((_,i)=>data[i]===true)}catch{offline=true}
function status(write=false){
 if(write)try{localStorage.setItem(game.key,JSON.stringify(done))}catch{offline=true}
 $('save').textContent='達成　'+done.filter(Boolean).length+' / '+game.tasks.length+(offline?'　この画面を閉じると記録は残りません':'　この端末に保存');
 $('topicList').innerHTML=game.tasks.map((t,i)=>'<option value="'+i+'">'+(done[i]?'✓ ':'')+(i+1)+'　'+t.name+'</option>').join('');
 $('topicList').value=task;
}
function feedback(msg='',error=false){
 hintText='';$('message').textContent=plain(msg);$('message').className=error?'no':'';
 if(msg)try{$('message').scrollIntoView({block:'nearest'})}catch{}
}
// 描き直してもキーボードの位置（フォーカス）を保つ
function keepFocus(fn){
 const a=document.activeElement;
 const sel=a&&a!==document.body&&a!==board&&(a.id?'#'+CSS.escape(a.id):a.dataset&&a.dataset.answer!==undefined?'[data-answer="'+a.dataset.answer+'"]':a.dataset&&a.dataset.term?'[data-term="'+a.dataset.term+'"]':'');
 fn();
 if(sel&&!a.isConnected){const n=document.querySelector(sel);if(n)n.focus({preventScroll:true})}
}
function stepsHTML(list,seen){
 if(!list||!list.length)return '';
 return '<div class="steps"><p class="steps-title">やること</p><ol>'+list.map(([t,ok],i)=>'<li class="'+(ok?'ok':'')+'"><span class="num">'+(ok?'✓':CIRCLED[i])+'</span><span>'+mark(t,seen)+'</span></li>').join('')+'</ol></div>';
}
function refresh(){
 keepFocus(()=>{
 const q=game.tasks[task],seen=new Set();
 board.innerHTML=game.draw();
 $('guide').textContent=game.guide();
 $('rule').innerHTML='<b class="tag">この図の約束</b><span>'+mark(game.rule(),seen)+'</span>';
 let html='<h2>'+mark(challenge?q.ask:q.freeTitle,seen)+'</h2>'+stepsHTML(game.steps(),seen)+'<div class="live">'+mark(game.live(),seen)+'</div>';
 if(challenge)html+='<p class="reason-label">'+mark(q.reasonLabel||game.reasonLabel||'理由を１つ選ぼう',seen)+'</p>'+q.reasons.map((r,i)=>'<button class="reason" data-answer="'+i+'" aria-pressed="'+(reason===i)+'">'+r+'</button>').join('');
 const cleared=challenge&&solved;
 html+='<div class="actions'+(cleared?' cleared':'')+'">'+(cleared?'<b class="cleared-word">達成！</b>'+(task<game.tasks.length-1?button('next','次のテーマへ →'):'<span class="next-note">おつかれさま！ほかのテーマもためしてみよう。</span>'):'')+(challenge?button('check','確かめる'):'')+button('hint','ヒントを見る')+'</div>';
 $('panel').innerHTML=html;$('panel').className=challenge?'challenge':'';
 });
 fit();
}
// チャレンジで、理由３つと「確かめる」「ヒント」が右枠を送らずに見えるよう、文字と余白を段階的に詰める
const FIT=['fit1','fit2','fit3','fit4','fit5'];
function fit(){
 const a=document.querySelector('aside'),m=$('message');
 a.classList.remove(...FIT);if(!challenge)return;
 const over=()=>a.scrollHeight-(m.textContent?m.offsetHeight+10:0)>a.clientHeight+1;
 for(const c of FIT){if(!over())break;a.classList.add(c)}
}
window.addEventListener('resize',fit);
function invalidate(){
 solved=false;reason=-1;feedback();document.querySelectorAll('.reason').forEach(b=>b.setAttribute('aria-pressed','false'));
}
function show(){
 const keep=hintText;invalidate();
 if(keep){$('message').textContent=keep;$('message').className='';hintText=keep}
 const q=game.tasks[task];
 $('topic').textContent=q.name;
 $('quest').setAttribute('aria-pressed',challenge);$('free').setAttribute('aria-pressed',!challenge);
 keepFocus(()=>{$('tools').innerHTML=game.tools()});
 refresh();status();
 try{document.querySelector('aside').scrollTop=0}catch{}
}
function reset(){drag=null;hints=0;hintText='';game.init();show()}
const INTRO_HEADS=['① 右の「テーマを選ぶ」で、','② まず「自由操作」。','③ わかってきたら「チャレンジ」。','④ こまったら「ヒントを見る」。','⑤「↺ 初期位置に戻す」で'];
function showIntro(){
 const shown=AppModal.alert(INTRO,{title:'このアプリの進め方',okLabel:'はじめる'});
 try{
 const box=document.querySelector('.app-modal-message'),lines=INTRO.split('\n');
 if(box&&box.textContent===INTRO&&lines.length===INTRO_HEADS.length&&lines.every((l,i)=>l.startsWith(INTRO_HEADS[i]))){
 box.textContent='';
 lines.forEach((l,i)=>{const item=document.createElement('span'),head=document.createElement('b');item.className='intro-item';head.textContent=INTRO_HEADS[i];item.append(head,l.slice(INTRO_HEADS[i].length));box.append(item)});
 }
 }catch{}
 return shown;
}
$('help').onclick=showIntro;
$('free').onclick=()=>{if(challenge){challenge=false;reset()}};
$('quest').onclick=()=>{if(!challenge){challenge=true;reset()}};
$('topicList').onchange=e=>{task=+e.target.value;reset()};
$('reset').onclick=reset;
$('clear').onclick=async()=>{if(await AppModal.confirm(document.title+'の達成記録をすべて消しますか？',{title:'達成記録の消去',okLabel:'記録を消す',cancelLabel:'やめる',tone:'danger'})){done=[];status(true);reset()}};
function showHint(){
 const q=game.tasks[task],tips=(challenge?q.tips:q.freeTips)||q.tips,i=hints%tips.length;
 hints++;feedback('ヒント '+(i+1)+'/'+tips.length+'　'+tips[i]);hintText=$('message').textContent;
}
document.addEventListener('click',e=>{
 const t=e.target.closest&&e.target.closest('.term');
 if(!t||!TERMS[t.dataset.term])return;
 e.stopPropagation();
 const [title,text]=TERMS[t.dataset.term];AppModal.alert(text,{title,okLabel:'とじる'});
},true);
function action(e){
 const b=e.target.closest('button');if(!b||drag!==null||b.classList.contains('term'))return;
 if(b.classList.contains('reason')){
 invalidate();reason=+b.dataset.answer;refresh();try{$('check').scrollIntoView({block:'nearest'})}catch{}return
 }
 if(b.id==='hint')return showHint();
 if(b.id==='next'){if(task<game.tasks.length-1){task++;reset()}return}
 if(b.id!=='check'){game.act(b.id);return}
 const q=game.tasks[task],problem=game.test();
 if(reason<0)return feedback('まず理由を１つ選ぼう。',true);
 if(problem)return feedback(problem,true);
 if(reason!==q.correct)return feedback('図はOK。選んだ理由は、今の図で本当に言えるかな？ 図の「'+q.look+'」を見て選び直そう。',true);
 solved=true;done[task]=true;status(true);refresh();feedback(q.explain);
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
(()=>{let seen=null;try{seen=localStorage.getItem(game.key+':intro')}catch{}
 if(!seen)showIntro().then(()=>{try{localStorage.setItem(game.key+':intro','1')}catch{}})})();
