'use strict';
const game=(()=>{
 const tasks=[
 {name:'高さはどこ？',ask:'点 P を動かし、垂線の足を B より右へ。面積が変わらない理由は？',reasons:['斜めの辺が同じ長さだから','底辺が共通で、平行線の間の距離も同じだから','三角形がすべて合同だから'],correct:1,tips:['P を右へ動かしてみよう。','底辺の延長にも垂線を下ろせるよ。'],explain:'高さは底辺を含む直線までの距離。外側でも高さは同じだね。'},
 {name:'同じ面積に戻そう',ask:'固定を外し、破線の三角形と同じ面積にしよう。元の頂点とは別の場所に動かそう。',reasons:['同じ底辺なら、高さを戻すと面積も戻るから','頂点がどこでも面積は同じだから','斜めの辺の長さだけで面積が決まるから'],correct:0,tips:['破線の三角形と底辺は共通だよ。','破線の頂点を通る、底辺に平行な線を考えよう。'],explain:'高さを戻せば、頂点の左右の位置が違っても同じ面積になるね。'},
 {name:'四角形を三角形にしよう',ask:'対角線 AC を使い、辺 AB を残して、同じ面積の三角形を作ろう。',reasons:['△ACD と △ACE が合同だから','辺 AD と AE が等しいから','△ACD と △ACE が等積で、△ABC は共通だから'],correct:2,tips:['残す部分はどこ？ △ABC を残そう。','AC を底辺にして D を通る平行線を引き、BC の延長と交わる点まで D を動かそう。'],explain:'AC が共通で D と E からの高さも同じ。△ABC を加えると △ABE になるね。'}
 ];
 const a=[180,360],b=[420,360],c=[420,240],d=[240,120],origin=[240,180],e=[420,30];
 let predictionStart,p,lock,visible,pred,tools,mode,selected;
 function init(){p=task===2?d:task?[325,99]:origin;lock=true;visible=[true,true,false];pred=-1;tools={};mode='';selected=[]}
 const area=v=>Math.abs(cross(sub(b,a),sub(v,a)));
 function move(x,y){
 if(task===2){
 if(!tools.meet||!tools.ac)return false;
 const at=Math.max(240,Math.min(420,Math.round(x/2)*2));x=at;y=120-(at-240)/2;
 if(420-x<12){x=420;y=30}
 }else{
 x=Math.max(45,Math.min(555,x));y=lock?p[1]:Math.round(Math.min(305,Math.max(55,y))/3)*3;
 if(!lock&&Math.abs(y-180)<12&&(drag!==null||p[1]!==180))y=180;
 }
 if(p[0]===x&&p[1]===y)return false;p=[x,y];return true
 }
 function draw(){
 if(task===2){
 const end=p[0]===420;
 let svg=poly([a,b,c,d],navy,true)+poly(end?[a,b,e]:[a,b,c,p])+poly([a,b,c],navy);
 if(!tools.ac)svg=poly([a,b,c,d]);
 if(tools.ac)svg+=line(a,c);
 if(tools.parallel)svg+=line([90,195],[450,15],teal,true);
 if(tools.extend)svg+=line(c,e,navy,true);
 if(tools.meet)svg+=dot(e,'E',false,25,7);
 return svg+dot(a,'A',false,-15,26)+dot(b,'B',false,15,26)+dot(c,'C',false,20,6)+(end?dot(d,'D',false,-15,-16):dot(p,'D',!!tools.meet&&!!tools.ac,-28,p[1]<60?10:-18));
 }
 const [x,y]=p;
 let svg=poly([a,b,origin],navy,true)+poly([a,b,p])+line([20,180],[580,180],teal,true);
 if(lock&&y!==180)svg+=line([20,y],[580,y],teal,true);
 if(visible[0]||challenge){
 if(x<180||x>420)svg+=line([x,360],x<180?a:b,navy,true);
 svg+=line(p,[x,360],coral)+'<path d="M'+x+' 346h'+(x>300?'-14':'14')+'v14" stroke="'+coral+'" fill="none" stroke-width="2"/>';
 }
 if(visible[1])svg+=line(a,b);
 return svg+dot(a,'A',false,-12,29)+dot(b,'B',false,12,29)+dot(p,'P',true,0,-26);
 }
 function free(){
 if(task===2)return '<h2>面積を保って形を変えよう</h2><p>下の道具で、対角線、平行線、交点を作ろう。最後に点 D を E へ動かそう。</p><div class="card">元の四角形　11 cm²<b>今の面積　11 cm²</b></div><p>点 D は AC に平行な直線上を移動するよ。</p>';
 const h=(360-p[1])/60;
 const measures=['高さ　'+(+h.toFixed(2))+' cm','底辺　4 cm','面積　'+(+(2*h).toFixed(2))+' cm²'];
 return '<h2>点 P を横に動かすと、面積は？</h2><div class="row">'+['増える','変わらない','減る'].map((t,i)=>button('p'+i,t,pred===i)).join('')+'</div><p>予想して、見たい量を選ぼう。</p><div class="row">'+['高さ','底辺','面積'].map((t,i)=>button('v'+i,(visible[i]?'✓ ':'')+t,visible[i])).join('')+'</div><div class="card">'+(measures.filter((_,i)=>visible[i]).map(t=>'<b>'+t+'</b>').join('')||'表示する量を選ぼう')+'</div><p>'+(pred<0?'破線は元の三角形。':(p[1]===predictionStart[1]&&p[0]!==predictionStart[0]?(pred===1?'予想どおり！':'高さを比べてみよう。'):'高さを変えずに横に動かそう。'))+' 固定を外すと上下にも動くよ。</p>'
 }
 function controls(){
 if(task!==2)return button('lock',(lock?'✓ ':'')+'平行線上に固定',lock);
 if(mode){
 const choices=mode==='ac'?['A','B','C','D']:mode==='parallel'?(selected.length?['A','B','C','D']:['AB','BC','CD','AD','AC']):['AB','BC','AC','平行線'];
 return choices.map(v=>button('sel'+v,v,selected.includes(v))).join('')+button('back','戻る')
 }
 return [['ac','線を引く'],['parallel','平行線'],['extend','BC を延長'],['meet','交点']].map(([id,t])=>button(id,(tools[id]?'✓ ':'')+t,!!tools[id])).join('')
 }
 function guide(){
 if(task!==2)return '点 P をドラッグ、または図を選んで矢印キーで移動';
 if(mode)return (mode==='ac'?'２つの頂点':mode==='parallel'?'基準線と通る点':'２本の直線')+'を選ぼう　'+selected.join(' ');
 if(tools.meet&&!tools.ac)return '「線を引く」で対角線 AC を作ろう';
 return tools.meet&&tools.ac?'点 D を E までドラッグ、または図を選んで右矢印キーで移動':'下の道具から選んで作図しよう';
 }
 function act(id){
 if(task!==2){
 if(id==='lock'){lock=!lock;show();return}
 if(id[0]==='v')visible[+id[1]]=!visible[+id[1]];
 else {predictionStart=p.slice();pred=+id[1];visible[2]=true}
 refresh();return
 }
 let note='';
 if(id==='extend'){tools.extend=!tools.extend;if(!tools.extend){tools.meet=false;p=d}}
 else if(id==='back'){mode='';selected=[]}
 else if(id.startsWith('sel')){
 selected.push(id.slice(3));
 if(selected.length===2){
 const pair=selected.slice().sort().join('');
 const ok=mode==='ac'?pair==='AC':mode==='parallel'?selected.join('')==='ACD':pair==='BC平行線'&&tools.parallel&&tools.extend;
 if(ok)tools[mode]=true;else note=mode==='meet'?'BC を延長して、D を通る平行線との交点を選ぼう。':'対角線 AC と点 D に注目しよう。';
 selected=[];mode=''
 }
 }else mode=id;
 show();if(note)feedback(note,true)
 }
 function test(){
 if(task===2)return tools.ac&&tools.parallel&&tools.extend&&tools.meet&&p[0]===b[0]&&cross(sub(p,d),sub(c,a))===0&&area(p)===area(c)+Math.abs(cross(sub(c,a),sub(d,a)))?'':'補助線と交点を作り、点 D を E まで動かそう。';
 if(task===0)return p[0]>b[0]&&p[1]===origin[1]?'':'元の高さのまま、垂線の足を B より右にしよう。';
 return area(p)===area(origin)&&p[0]!==origin[0]?'':'高さを見直そう。元の頂点とは別の位置を探してね。'
 }
 return {key:'touseki-henkei-sim:v1',tasks,init,point:()=>p,draw,move,free,test,act,guide,tools:controls}
})();
