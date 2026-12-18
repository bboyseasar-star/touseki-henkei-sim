'use strict';
const game=(()=>{
 const tasks=[
 {name:'高さはどこ？',
 ask:'点 P を動かして、垂線の足を B より右に出そう。それでも面積が変わらない理由は？',
 freeTitle:'点 P を横に動かすと、面積は？',
 reasons:['斜めの辺が同じ長さだから','底辺が共通で、平行線の間の距離も同じだから','三角形がすべて合同だから'],correct:1,
 tips:['高さは、P から底辺をふくむ直線までの長さだよ。','垂線の足が辺の外に出ても、AB を延長した直線に垂線を下ろせば高さが測れる。','P が ℓ の上にあるかぎり、高さはどうなる？'],
 freeTips:['P を動かすと、元の三角形 △ABP₀ が破線で残るよ。今の △ABP とくらべよう。底辺 AB は同じだね。','「高さ」を表示したまま、P を左右に動かしてみよう。高さの数は変わるかな？','ℓ と AB は平行。２本の間のはばは、どこでも同じだったね。'],
 look:'P から下ろした垂線（高さ）',reasonLabel:'面積が変わらない理由を１つ選ぼう',
 explain:'高さは底辺を含む直線までの距離。外側でも高さは同じだね。'},
 {name:'同じ面積に戻そう',
 ask:'「平行線上に固定」を外し、破線の △ABP₀ と同じ面積の △ABP を作ろう。ただし P₀ とは別の場所で。',
 freeTitle:'面積が △ABP₀ と同じになる場所はどこ？',
 reasons:['同じ底辺なら、高さを戻すと面積も戻るから','頂点がどこでも面積は同じだから','斜めの辺の長さだけで面積が決まるから'],correct:0,
 tips:['底辺 AB は同じ。面積を決めるのは何？','面積が元と同じなら、高さも元と同じ。','P₀ を通って AB に平行な直線 ℓ の上なら、高さは同じ。'],
 freeTips:['まず「平行線上に固定」を外そう。P が上下にも動くようになるよ。','P を上下に動かすと面積はどう変わる？ 左右に動かすと？','面積が同じになる場所は１つだけかな？ いくつか探して、どんなところに並ぶか見てみよう。'],
 look:'高さ',reasonLabel:'面積が同じになる理由を１つ選ぼう',
 explain:'高さを戻せば、頂点の左右の位置が違っても同じ面積になるね。'},
 {name:'四角形を三角形にしよう',
 ask:'対角線 AC を使って、辺 AB を残したまま、四角形 ABCD と同じ面積（[[等積]]）の三角形を作ろう。',
 freeTitle:'面積を変えずに、四角形を三角形にしよう',
 reasons:['△ACD と △ACE が合同だから','辺 AD と AE が等しいから','△ACD と △ACE が等積で、△ABC は共通だから'],correct:2,
 tips:['残すのは △ABC。変えるのは △ACD の部分だよ。','AC を底辺とみると、D を AC に平行に動かしても △ACD の面積は変わらない。','D を動かした先が直線 BC の上にくれば、三角形になる。'],
 freeTips:['「やること」の①から順に進めよう。終わった手順には ✓ がつくよ。','D を ℓ にそって動かしながら、「今の面積」を見てみよう。','D が直線 BC の上にきたとき、図形は何角形になっている？'],
 look:'△ACD と、D を動かした後の三角形',reasonLabel:'面積が変わらない理由を１つ選ぼう',
 explain:'DE∥AC だから、AC を底辺とみたときの D と E からの高さが等しく、△ACD と △ACE は等積。△ABC を加えると、四角形 ABCD と △ABE の面積は等しいね。'}
 ];
 const a=[180,360],b=[420,360],c=[420,240],d=[240,120],origin=[240,180],e=[420,30];
 const CM=60, NOTE='<small>図の長さを cm で表しています。</small>';
 let predictionStart,p,lock,visible,pred,tools,mode,selected;
 function init(){p=task===2?d:task?[325,99]:origin;lock=true;visible=[true,true,false];pred=-1;tools={};mode='';selected=[]}
 const area=v=>Math.abs(cross(sub(b,a),sub(v,a)));
 const cm=v=>+v.toFixed(2);
 const polyArea=pts=>Math.abs(pts.reduce((s,v,i)=>s+cross(v,pts[(i+1)%pts.length]),0))/2;
 const same=(u,v)=>u[0]===v[0]&&u[1]===v[1];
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
 if(tools.parallel)svg+=line([90,195],[450,15],teal,true)+arrowMark(a,c,.5)+arrowMark([90,195],[450,15],.12,teal)+nameAt([82,222],'ℓ','lname');
 if(tools.extend)svg+=line(c,[420,12],navy,true);
 if(tools.meet)svg+=dot(e,'E',false,25,7);
 return svg+dot(a,'A',false,-15,26)+dot(b,'B',false,15,26)+dot(c,'C',false,20,6)+(end?dot(d,'D',false,-15,-16):dot(p,'D',!!tools.meet&&!!tools.ac,-28,p[1]<60?10:-18));
 }
 const [x,y]=p;
 let svg=poly([a,b,origin],navy,true)+poly([a,b,p])+line([20,180],[580,180],teal,true)+arrowMark([20,180],[580,180],.9,teal)+nameAt([10,187],'ℓ','lname')+arrowMark(a,b,.72);
 if(lock&&y!==180)svg+=line([20,y],[580,y],teal,true);
 if(!same(p,origin))svg+='<circle cx="'+origin[0]+'" cy="'+origin[1]+'" r="4" fill="white" stroke="'+navy+'" stroke-width="2"/>'+nameAt([origin[0]-24,origin[1]-12],'P₀','sub');
 if(visible[0]||challenge||task===1){
 if(x<180||x>420)svg+=line([x,360],x<180?a:b,navy,true);
 svg+=line(p,[x,360],coral)+'<path d="M'+x+' 346h'+(x>300?'-14':'14')+'v14" stroke="'+coral+'" fill="none" stroke-width="2"/>';
 }
 if(visible[1])svg+=line(a,b);
 return svg+dot(a,'A',false,-12,29)+dot(b,'B',false,12,29)+dot(p,'P',true,0,-26);
 }
 function rule(){
 if(task===2)return 'A・B・C は動かない。作図が終わると、D は「D を通り AC に[[平行]]な直線 ℓ」の上を動かせる。';
 if(task===1)return '辺 AB は動かない。ℓ は P₀ を通り、AB に[[平行]]な直線。「平行線上に固定」の間、P は AB に平行な点線の上を左右に動く（外すと上下にも動く）。';
 return '辺 AB は動かない。点 P は、AB に[[平行]]な直線 ℓ の上を動く（「平行線上に固定」を外すと上下にも動く）。';
 }
 function steps(){
 if(task===2){
 const list=[['「線を引く」で A と C を選び、[[対角線]] AC を引く',!!tools.ac],['「平行線」で、基準の線 AC と、通る点 D を選ぶ（ℓ ができる）',!!tools.parallel],['「BC を[[延長]]」を押す',!!tools.extend],['「交点」で、直線BC と ℓ を選ぶ（E ができる）',!!tools.meet],['D を ℓ にそって E まで動かす',p[0]===e[0]]];
 if(challenge)list.push(['理由を選んで「確かめる」を押す',solved]);
 return list;
 }
 if(challenge){
 const made=test()==='';
 if(task===1)return [['「平行線上に固定」を外す',!lock||made],['P を上下・左右に動かし、面積が破線の △ABP₀ と同じになる場所を探す（P₀ 以外の場所）',made],['理由を選んで「確かめる」を押す',solved]];
 return [['P を ℓ にそって右へ動かし、P から下ろした[[垂線]]の足が、辺 AB の外（B より右）に出るようにする',made],['面積が変わらない理由を選ぶ',reason>=0||solved],['「確かめる」を押す',solved]];
 }
 if(task===1)return [['「平行線上に固定」を外す',!lock],['P を上下・左右に動かし、面積の数を見る',false],['面積が △ABP₀ と同じになる場所を、P₀ 以外で探す',area(p)===area(origin)&&!same(p,origin)]];
 return [['面積が「増える・変わらない・減る」のどれか予想する',pred>=0],['見たい量（[[底辺|高さ]]・底辺・面積）を選ぶ',false],['P を ℓ にそって左右に動かし、高さと面積を見る',false]];
 }
 function measureCard(){
 const h=(360-p[1])/CM;
 let out='<div class="card">高さ　'+cm(h)+' cm<b>△ABP の面積　'+cm(2*h)+' cm²</b>';
 if(task===1)out+='破線の △ABP₀ の面積　'+cm(area(origin)/2/CM/CM)+' cm²';
 return out+NOTE+'</div>';
 }
 function live(){
 if(task===2){
 const now=polyArea(p[0]===e[0]?[a,b,e]:[a,b,c,p])/CM/CM;
 return '<div class="card">元の四角形 ABCD　'+cm(polyArea([a,b,c,d])/CM/CM)+' cm²<b>今の面積　'+cm(now)+' cm²</b>'+NOTE+'</div>';
 }
 if(challenge||task===1)return measureCard();
 const h=(360-p[1])/CM;
 const measures=['高さ　'+cm(h)+' cm','底辺　4 cm','面積　'+cm(2*h)+' cm²'];
 return '<p class="sub">予想</p><div class="row">'+['増える','変わらない','減る'].map((t,i)=>button('p'+i,t,pred===i)).join('')+'</div><p class="sub">見たい量</p><div class="row">'+['高さ','底辺','面積'].map((t,i)=>button('v'+i,(visible[i]?'✓ ':'')+t,visible[i])).join('')+'</div><div class="card">'+(measures.filter((_,i)=>visible[i]).map(t=>'<b>'+t+'</b>').join('')||'表示する量を選ぼう')+NOTE+'</div><p>'+(pred<0?'P を動かすと、元の三角形 △ABP₀ が破線で残るよ。':(p[1]===predictionStart[1]&&p[0]!==predictionStart[0]?(pred===1?'予想どおり！':'高さを比べてみよう。'):'高さを変えずに横に動かそう。'))+'</p>'
 }
 const PICK_LABEL={BC:'直線BC','平行線':'ℓ'};
 function controls(){
 if(task!==2)return button('lock',(lock?'✓ ':'')+'平行線上に固定',lock,'ON のあいだ、P は AB に平行な線の上を左右にだけ動きます');
 if(mode){
 const choices=mode==='ac'?['A','B','C','D']:mode==='parallel'?(selected.length?['A','B','C','D']:['AB','BC','CD','AD','AC']):['AB','BC','AC','平行線'];
 return choices.map(v=>button('sel'+v,PICK_LABEL[mode==='meet'?v:'']||v,selected.includes(v))).join('')+button('back','戻る')
 }
 return [['ac','線を引く'],['parallel','平行線'],['extend','BC を延長'],['meet','交点']].map(([id,t])=>button(id,(tools[id]?'✓ ':'')+t,!!tools[id])).join('')
 }
 function guide(){
 if(task!==2)return '点 P をドラッグ、または図を選んで矢印キーで移動';
 if(mode)return (mode==='ac'?'２つの頂点':mode==='parallel'?(selected.length?'通る点':'基準の線'):'２本の直線')+'を選ぼう　'+selected.join(' ');
 if(tools.meet&&!tools.ac)return '「線を引く」で対角線 AC を作ろう';
 if(tools.meet&&tools.ac&&p[0]===e[0])return challenge?'三角形 ABE ができた！理由を選んで確かめよう':'三角形 ABE ができた！面積をくらべよう';
 return tools.meet&&tools.ac?'点 D を ℓ にそってドラッグ、または図を選んで矢印キーで移動':'下の道具から選んで作図しよう';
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
 const v=id.slice(3);
 if(mode==='parallel'&&!selected.length&&v==='AC'&&!tools.ac){note='先に「線を引く」で対角線 AC を引こう。';selected=[];mode=''}
 else{
 selected.push(v);
 if(selected.length===2){
 const pair=selected.slice().sort().join('');
 const ok=mode==='ac'?pair==='AC':mode==='parallel'?selected.join('')==='ACD':pair==='BC平行線'&&tools.parallel&&tools.extend;
 if(ok)tools[mode]=true;
 else if(mode!=='meet')note='対角線 AC と点 D に注目しよう。';
 else if(pair!=='BC平行線')note='交点は、直線BC と ℓ の２本を選ぼう。';
 else if(!tools.parallel)note='先に「平行線」で ℓ を作ろう。';
 else note='先に「BC を延長」を押そう。';
 selected=[];mode=''
 }
 }
 }else mode=id;
 show();if(note)feedback(note,true)
 }
 function test(){
 if(task===2)return tools.ac&&tools.parallel&&tools.extend&&tools.meet&&p[0]===b[0]&&cross(sub(p,d),sub(c,a))===0&&area(p)===area(c)+Math.abs(cross(sub(c,a),sub(d,a)))?'':'補助線と交点を作り、点 D を E まで動かそう。';
 if(task===0)return p[0]>b[0]&&p[1]===origin[1]?'':'元の高さのまま、垂線の足を B より右にしよう。';
 return area(p)===area(origin)&&p[0]!==origin[0]?'':'高さを見直そう。元の頂点とは別の位置を探してね。'
 }
 return {key:'touseki-henkei-sim:v1',tasks,init,point:()=>p,draw,move,live,steps,rule,test,act,guide,tools:controls}
})();
