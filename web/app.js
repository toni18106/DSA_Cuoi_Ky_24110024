const $=id=>document.getElementById(id);
const pad=n=>String(n).padStart(2,'0');
// Mọi thời điểm trong Java đều tương đối so với giờ mở cửa.
let activeOpening = 480;
const absoluteMinutes = value => {
 const [hour, minute] = value.split(':').map(Number);
 return hour * 60 + minute;
};
function clockAt(t, opening) {
 const total = opening + t;
 const day = Math.floor(total / 1440);
 const minute = total % 1440;
 return pad(Math.floor(minute / 60)) + ':' + pad(minute % 60)
        + (day > 0 ? ' (+ ' + day + ' ngày)' : '');
}
const clock = t => clockAt(t, activeOpening);
const formOpening = () => absoluteMinutes($('opening').value);
const formClock = t => clockAt(t, formOpening());
const ticket=v=>(v[2]<3?'P':'A')+String(v[0]).padStart(3,'0');
const types=['','Gửi tiền','Rút tiền','Chuyển khoản','Tư vấn'];
const typeRanges=['','3–6p','2–5p','5–10p','10–20p'];
const typeDefaults=[0,5,3,7,15];
const num=n=>n==null?'—':n.toLocaleString('vi-VN',{maximumFractionDigits:2});
let data,minute=0,timer,end,report,inputCSV;
let lastMode='count';
let loading=false;

const fields=[
 ['Số phút nhận khách',540,1,1440],
 ['Quầy bắt đầu',1,1,100],
 ['Quầy tối đa',20,1,100],
 ['Dự phòng',0,0,0], // không dùng; giữ vị trí tham số API
 ['Dự phòng',0,0,0],
 ['Khách ưu tiên (%)',30,0,100],
 ['Mã tạo dữ liệu (seed)',42,0,2147483647],
 ['Tổng số khách',100,1,10000],
 ['Bắt đầu cao điểm (phút từ giờ mở cửa)',60,0,1439],
 ['Kết thúc cao điểm (phút từ giờ mở cửa)',120,1,1440],
 ['Hệ số cao điểm (×)',4,1,20]
];
for(const [i,pair] of [[1,[3,6]],[2,[2,5]],[3,[5,10]],[4,[10,20]]]){
 fields.push([types[i]+' · tối thiểu',pair[0],1,1440],[types[i]+' · tối đa',pair[1],1,1440]);
}
fields.forEach(([name,v,min,max],i)=>{
 if(i===3||i===4)return;
 const parent=[1,2].includes(i)?'counterRange':[0,5,7].includes(i)?'fields':i===6?'extra':i<11?'volume':'ranges';
 $(parent).insertAdjacentHTML('beforeend','<label>'+name+'<input id="v'+i+'" type="number" required min="'+min+'" max="'+max+'" value="'+v+'"></label>');
});
$('v0').parentNode.hidden=true;
const minutes = t => absoluteMinutes(t) - formOpening();

let trafficType='normal'; // 'normal' (w=1) | 'peak' (w>1)
function setTraffic(type){
 trafficType=type;
 $('btnNormalDay').classList.toggle('on',type==='normal');
 $('btnPeakDay').classList.toggle('on',type==='peak');
 if(type==='normal'){$('v10').value=1;}
 else{if(+$('v10').value<=1)$('v10').value=4;}
 mode();
}
$('btnNormalDay').onclick=()=>setTraffic('normal');
$('btnPeakDay').onclick=()=>setTraffic('peak');

function hint(){
 const w=+$('v10').value;
 $('peakHint').textContent=w<=1
  ?'Mỗi phút có cùng xác suất đón khách.'
  :'Trong khung '+formClock(+$('v8').value)+'–'+formClock(+$('v9').value)+', mỗi phút có xác suất đón khách gấp '+w+' lần giờ bình thường (trên cùng tổng số khách).';
}

function mode(){
 const m=$('mode').value;
 const isRandom=m==='count';
 syncWorkingHours();
 document.querySelectorAll('[data-src]').forEach(b=>b.setAttribute('aria-pressed',b.dataset.src===m));
 $('trafficWrap').hidden=m!=='count';
 $('countOptions').hidden=m!=='count'||trafficType!=='peak';
 $('import').hidden=m!=='csv';
 $('newSeed').hidden=$('service').hidden=!isRandom;
 $('hand').hidden=m!=='hand';
 $('fields').hidden=!isRandom;
 $('v7').parentNode.hidden=m!=='count';
 for(const i of [5,6])$('v'+i).parentNode.hidden=!isRandom;
 for(const el of document.querySelectorAll('form input,form select'))el.disabled=!!el.closest('form [hidden]');
 $('file').required=m==='csv';
 hint();
}

$('mode').onchange=mode;

for(const i of [8,9]){
 const el=$('v'+i);
 el.type='hidden';
 const input=document.createElement('input');
 input.type='time';input.required=true;input.id='hour'+i;
 el.parentNode.firstChild.textContent=i===8?'Bắt đầu cao điểm':'Kết thúc cao điểm';
 el.parentNode.append(input);
 input.oninput=()=>{el.value=minutes(input.value);hint();};
}
function getServiceRanges(){
 return [1,2,3,4].map(i=>[Number($('v'+(11+2*(i-1)))?.value||fields[11+2*(i-1)][1]),Number($('v'+(12+2*(i-1)))?.value||fields[12+2*(i-1)][1])]);
}
function syncServiceDisplays(){
 const rs=getServiceRanges();
 const icons=['🏦','💵','🔁','💬'];
 if($('serviceLegend')){
  $('serviceLegend').innerHTML='<span><b>4 loại dịch vụ &amp; thời gian dự kiến:</b></span>'+
   rs.map(([a,b],i)=>'<span>'+icons[i]+' '+types[i+1]+': <b>'+a+'–'+b+' phút</b></span>').join('');
 }
 if($('serviceRef')){
  $('serviceRef').innerHTML='<small>THỜI GIAN DỰ KIẾN CÁC DỊCH VỤ</small>'+
   rs.map(([a,b],i)=>'<div><span>'+types[i+1]+'</span><b>'+a+'–'+b+' phút</b></div>').join('');
 }
 document.querySelectorAll('#rows .edit select:nth-of-type(2)').forEach(sel=>{
  [...sel.options].forEach((opt,i)=>{const [a,b]=rs[i];opt.textContent=types[i+1]+' ('+a+'–'+b+'p)';});
 });
}
$('ranges').oninput=syncServiceDisplays;
$('volume').oninput=hint;
// Điều chỉnh tổng số phút và giới hạn nhập cao điểm / khách nhập tay.
function syncWorkingHours() {
 const open = formOpening();
 const close = absoluteMinutes($('closing').value);
 const duration = close - open;
 const valid = Number.isFinite(duration) && duration > 0;
 $('closing').setCustomValidity(valid ? '' : 'Giờ đóng cửa phải sau giờ mở cửa trong cùng ngày.');
 if (!valid) return;
 $('v0').value = duration;
 // Giữ khoảng cao điểm theo số phút kể từ mở cửa; thu gọn nếu ca làm việc ngắn hơn.
 let start = Number($('v8').value);
 let end = Number($('v9').value);
 if (start < 0 || end <= start || end > duration) {
  start = Math.floor(duration / 3);
  end = Math.min(duration, Math.max(start + 1, Math.floor(duration * 2 / 3)));
 }
 $('v8').value = start;
 $('v9').value = end;
 for (const i of [8, 9]) {
  const input = $('hour' + i);
  if (!input) continue;
  input.min = $('opening').value;
  input.max = $('closing').value;
  input.value = formClock(Number($('v' + i).value));
 }
 for (const input of $('rows').querySelectorAll('input[type=time]')) {
  input.min = $('opening').value;
  input.max = formClock(duration - 1);
 }
}
function setShift(open, close) {
 $('opening').value = open;
 $('closing').value = close;
 syncWorkingHours();
}
$('opening').oninput = $('closing').oninput = () => {
 syncWorkingHours();
 hint();
};
$('file').onchange = async () => {
 const file = $('file').files[0];
 if (!file) return;
 // CSV tự sinh có metadata ở dòng đầu. Khôi phục giờ mở/đóng khi mở lại.
 const first = (await file.text()).split(/\r?\n/,1)[0];
 const match = first.match(/^# opening=(\d{2}:\d{2}),closing=(\d{2}:\d{2}),/);
 if (match) setShift(match[1], match[2]);
};
document.querySelectorAll('[data-src]').forEach(b=>b.onclick=()=>{$('mode').value=b.dataset.src;$('mode').onchange();});
document.querySelector('form').addEventListener('invalid',e=>{if(e.target.closest('details'))e.target.closest('details').open=true;},true);
$('roll').onclick=()=>{$('v6').value=crypto.getRandomValues(new Uint32Array(1))[0]>>>1;};

function tab(i){
 if(i!==2&&!data){$('error').textContent='Hãy thiết lập dữ liệu và bấm Chạy trước.';return;}
 $('error').textContent='';
 stop();
 document.querySelectorAll('main > section').forEach((s,j)=>s.hidden=i!==j);
 document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('on',i===+b.dataset.i));
 if(i===2)mode();
 if(i===1&&data){stats();draw();}
 if(i===0&&data){prev=-1;render();}
}
document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>tab(+b.dataset.i));

let prev=-1,config,csvSource,runNo=0;
function csv(rows){return ['id,arrivalTime,priority,transactionType,serviceTime',...rows.map((r,i)=>[i+1,...r].join(','))].join('\n')+'\n';}
function addRow([a,p,t,d]){
 const rs=getServiceRanges();
 let el=document.createElement('div');el.className='edit';
 el.innerHTML='<label>Giờ đến<input type=time required></label><label>Nhóm<select><option value=3>Thường</option><option value=1>Ưu tiên 1</option><option value=2>Ưu tiên 2</option></select></label><label>Giao dịch<select>'+types.slice(1).map((v,i)=>'<option value="'+(i+1)+'">'+v+' ('+rs[i][0]+'–'+rs[i][1]+'p)</option>').join('')+'</select></label><label>Phục vụ (phút)<input type=number min=1 max=1440 required></label><button type=button aria-label="Xóa khách">×</button>';
 const inputs=el.querySelectorAll('input,select');
 inputs.forEach((e,i)=>e.value=[formClock(a),p,t,d][i]);
 inputs[2].onchange=()=>{const [lo,hi]=getServiceRanges()[+inputs[2].value-1]||[3,6];inputs[3].value=Math.round((lo+hi)/2);};
 el.querySelector('button').onclick=()=>el.remove();
 $('rows').append(el);$('rows').scrollTop=$('rows').scrollHeight;
 syncWorkingHours();
}
$('add').onclick=()=>addRow([Math.min(Math.max(0,Number($('v0').value)-1),1+Math.max(-1,...[...$('rows').querySelectorAll('input[type=time]')].map(e=>minutes(e.value)||0))),3,1,5]);
$('clear').onclick=()=>$('rows').replaceChildren();


function hasPeak(cfg){return cfg&&cfg[7]>0&&cfg[10]>1;}
function scenarioBadge(cfg){
 if(!cfg)return {cls:'pill-info',text:''};
 if(csvSource!=null){
  if(lastMode==='hand')return {cls:'pill-info',text:'✍ Nhập tay ('+data.visits.length+' khách)'};
  if(lastMode==='csv')return {cls:'pill-info',text:'📄 Tệp CSV ('+data.visits.length+' khách)'};

 }
 if(hasPeak(cfg))return {cls:'pill-peak',text:'🔥 Ngày cao điểm ('+clock(cfg[8])+'–'+clock(cfg[9])+' ×'+cfg[10]+')'};
 return {cls:'pill-normal',text:'🟢 Ngày bình thường (Khách đến đều ×1)'};
}

function counterConclusion(result){
 if(!result.visits.length)return 'Không có khách để đánh giá.';
 const first=result.trials[0][0], last=result.trials.at(-1)[0];
 if(result.min<0)return 'Chưa đạt chờ TB dưới 10 phút trong phạm vi '+first+'–'+last+' quầy. Mô phỏng với '+last+' quầy cố định.';
 return 'Số quầy cố định tối thiểu '+(first===1?'':'trong phạm vi thử ')+'là '+result.min+' quầy.';
}

$('setup').onclick=()=>tab(2);
$('toResults').onclick=()=>tab(1);
$('openLobbyFromRes').onclick=()=>{tab(0);};
$('jumpPeak').onclick=()=>{if(data&&hasPeak(config)){stop();minute=config[8];prev=-1;render();}};
$('step').onclick=()=>{if(data){stop();minute=Math.min(end,minute+1);render();}};
function person(v,x,y,seat){
 const id='p'+v[0], room=$('room');
 let el=$(id);
 const entering=!el;
 if(entering){
  el=document.createElement('div');
  el.id=id;
  el.className='guest '+(v[2]===3?'plain':'gold');
  el.innerHTML='<i><u></u></i><b>'+ticket(v)+'</b>';
  el.title=types[v[3]]+' · '+clock(v[1]);
  $('actors').append(el);
 }
 el.dataset.keep=runNo;
 const destination=seat?'seat':'desk'+v[5];
 const left=x+'%',top=y+'%';
 const start={left:el.style.left,top:el.style.top};
 el.style.left=left;el.style.top=top;
 if(el.dataset.place===destination)return;
 el.dataset.place=destination;
 el.getAnimations().forEach(a=>a.cancel());
 clearTimeout(el.rest);
 const single=entering?v[1]===minute&&arriving===1:called===1;
 const walking=prev>=0&&minute===prev+1&&single&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
 el.classList.toggle('sat',seat&&!walking);
 el.classList.toggle('walk',walking);
 if(!walking){
  if(prev>=0&&minute===prev+1)el.animate([{opacity:0},{opacity:1}],{duration:Math.min(220,motion())});
  return;
 }
 const aisle=(100*(room.clientHeight-309)/room.clientHeight)+'%';
 const from=entering?{left:'50%',top:'94%'}:start;
 const lane=v[2]===3?'47%':'53%';
 const path=seat?[from,{left:lane,top},{left,top}]:[from,{left:entering?'50%':from.left,top:aisle},{left,top:aisle},{left,top}];
 el.animate(path,{duration:motion(),easing:'ease-in-out'});
 el.rest=setTimeout(()=>{el.classList.remove('walk');el.classList.toggle('sat',seat);},motion());
}
let arriving=0,called=0;
function motion(){return 780;}

function render(){
 runNo++;
 const open=data.initial;
 const live=Array(open).fill(null),groups=[[],[]];
 for(const v of data.visits){
  if(v[1]<=minute&&minute<v[6])groups[v[2]<3?1:0].push(v);
  if(v[6]<=minute&&minute<v[7])live[v[5]-1]=v;
 }
 arriving=data.visits.filter(v=>v[1]===minute).length;
 called=live.filter(v=>v&&v[6]===minute).length;
 const active=live.filter(Boolean).sort((a,b)=>b[6]-a[6]||a[5]-b[5]);
 const waiting=groups[0].length+groups[1].length;
 $('clock').textContent=clock(minute);$('time').value=minute;
 $('waiting').textContent=waiting+' đang chờ  ·  '+active.length+' đang giao dịch';
 $('status').textContent=open+' quầy mở';
 const badge=scenarioBadge(config);
 $('lobbyScenario').className='pill '+badge.cls;
 $('lobbyScenario').textContent=badge.text;
 const inPeak=hasPeak(config)&&minute>=config[8]&&minute<config[9];
 $('peakNow').hidden=!inPeak;
 $('jumpPeak').hidden=!hasPeak(config);
 if(hasPeak(config))$('jumpPeak').textContent='⚡ Tới '+clock(config[8])+' (Cao điểm)';
 const calledNow=data.visits.filter(v=>v[6]<=minute);
 const avgNow=calledNow.length?calledNow.reduce((s,v)=>s+v[8],0)/calledNow.length:0;
 $('liveWait').className='pill '+(avgNow>=10?'pill-warn':'pill-normal');
 $('liveWait').textContent='Chờ TB: '+num(avgNow)+' phút';
 $('calls').innerHTML=active.map(v=>'<div class="callrow '+(v[6]===minute?'new':'')+'"><b>'+ticket(v)+' → '+pad(v[5])+'</b><span>'+types[v[3]]+'</span><span>'+clock(v[7])+'<em>còn '+(v[7]-minute)+' phút</em></span></div>').join('')||'<p>'+(minute>=end?'Đã kết thúc':'Đang chờ khách')+'</p>';
 if(active.some(v=>v[6]===minute))$('calls').scrollTop=0;
 explain();
 $('advice').innerHTML='<small>SỐ QUẦY CỐ ĐỊNH</small><p>'+counterConclusion(data)+'</p><b>'+open+' quầy đang nhận khách</b>';
 const room=$('room');
 if(minute<prev||minute>prev+1||prev<0)$('actors').replaceChildren();
 room.style.setProperty('--move',motion()+'ms');
 let count=Math.max(4,open,live.length),cols=Math.min(8,count),rows=Math.ceil(count/cols);
 room.style.height=(450+115*(rows-1))+'px';
 $('desks').style.gridTemplateColumns='repeat('+cols+',1fr)';
 $('desks').innerHTML=Array.from({length:count},(_,j)=>'<div class="teller '+(j>=open&&!live[j]?'off':'')+'">Quầy '+pad(j+1)+'<strong>'+(live[j]?ticket(live[j]):j>=open?'Đóng':'Trống')+'</strong></div>').join('');
 live.forEach((v,j)=>{if(v)person(v,3+94*((j%cols)+.5)/cols,100*(89+115*Math.floor(j/cols))/room.clientHeight,false);});
 groups.forEach((a,g)=>{
  a.sort((x,y)=>x[1]-y[1]||x[0]-y[0]);
  let zone=$(g?'vip':'normal');
  zone.innerHTML='<strong>'+(g?'Ưu tiên':'Thông thường')+' · '+a.length+(a.length>12?'　+'+(a.length-12)+' ngoài hình':'')+'</strong>'+('<i></i>'.repeat(12));
  const occupied=new Set();
  for(let v of a.slice(0,12)){let n=$('p'+v[0])?.dataset.seat;if(n!=null)occupied.add(+n);}
  a.slice(0,12).forEach(v=>{
   let pos=$('p'+v[0])?.dataset.seat;
   if(pos==null){pos=0;while(occupied.has(pos))pos++;occupied.add(pos);}
   person(v,(g?56:3)+41*((pos%4)+.5)/4,100*(room.clientHeight-221+Math.floor(pos/4)*62)/room.clientHeight,true);
   $('p'+v[0]).dataset.seat=pos;
  });
 });
 for(let el of [...$('actors').children])if(+el.dataset.keep!==runNo&&!el.classList.contains('leaving')){
  el.removeAttribute('id');el.classList.add('leaving');
  el.animate([{opacity:1},{opacity:0,transform:'translate(-50%,-10%)'}],{duration:140,fill:'forwards'});
  setTimeout(()=>el.remove(),145);
 }
 prev=minute;
 if(minute>=end)stop();
}
function explain(){$('now').textContent=clock(minute);$('time').value=minute;}
function stop(){clearInterval(timer);timer=null;$('play').textContent=minute>=end?'Phát lại':'Phát';explain();}
function start(){
 stop();if(!data)return;
 if(minute>=end)minute=0;
 render();$('play').textContent='Tạm dừng';
 timer=setInterval(()=>{minute++;render();},1000);explain();
}
$('play').onclick=()=>timer?stop():start();
// Đọc vị trí mới trước khi stop() cập nhật thanh thời gian.
$('time').oninput = e => {
 if (!data) return;
 const target = Number(e.target.value);
 minute = Math.max(0, Math.min(end, target));
 stop();
 prev = -1;
 render();
};
$('reset').onclick=()=>{stop();minute=0;render();};
$('full').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.body.requestFullscreen();}catch{$('error').textContent='Trình duyệt chưa hỗ trợ toàn màn hình. Dùng F11.';}};

function table(id,headers,rows){
 $(id).innerHTML='<table><thead><tr>'+headers.map(h=>'<th>'+h+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(x=>'<td>'+x+'</td>').join('')+'</tr>').join('')+'</tbody></table>';
}
function byHour(visits,queue){
 const rows=[];
 for(let t=0;t<queue.length;t+=60){
  const samples=queue.slice(t,t+60);
  const group=visits.filter(v=>v[1]>=t&&v[1]<t+60);
  const total=group.reduce((sum,v)=>sum+v[8],0);
  rows.push({
   start:t,end:t+samples.length,
   time:clock(t)+'–'+clock(t+samples.length),count:group.length,
   wait:group.length?num(total/group.length):'—',
   longest:group.length?Math.max(...group.map(v=>v[8])):'—',
   mean:samples.reduce((a,b)=>a+b,0)/samples.length,
   peak:Math.max(...samples),last:samples.at(-1)
  });
 }
 return rows;
}


let hourly=[],chartMode='average',shown=[];
function stats(){
 const refMin=end;
 const final=refMin>=end;

 const badge=scenarioBadge(config);
 const policyText='Số quầy cố định';
 const metaExtra=csvSource==null?' · '+data.visits.length+' khách · '+config[5]+'% ưu tiên · Seed '+config[6]+' · '+policyText:' · '+data.visits.length+' khách · '+policyText;
 $('contextBanner').innerHTML='<span class="pill '+badge.cls+'">'+badge.text+'</span><span>'+metaExtra+' · '+clock(0)+'–'+clock(config[0])+'</span>';

 const V=data.visits.filter(v=>v[6]<=refMin),N=V.length,Q=data.queue.slice(0,Math.min(data.queue.length,refMin+1));
 const finished=V.filter(v=>v[7]<=refMin).length;
 shown=Q;
 $('comparison').hidden=false;
 $('forecast').textContent=counterConclusion(data);

 const avg=(a,i)=>a.length?num(a.reduce((s,v)=>s+v[i],0)/a.length):'—';
 const priAvg=avg(V.filter(v=>v[2]<3),8), normAvg=avg(V.filter(v=>v[2]===3),8);
 const totalN=data.visits.length;
 const minText=totalN?(data.min>0?data.min+' quầy':'Chưa đạt'):'—';
 const range=data.trials[0][0]+'–'+data.trials.at(-1)[0];
 const minSub=totalN?(data.min>0?'Đạt < 10 phút trong phạm vi '+range:'Chưa đạt trong phạm vi '+range):'Không có khách';
 const total=V.reduce((sum,v)=>sum+v[8],0);
 const passBadge=N?(total<10*N?'<span class="badge-ok">Đạt &lt; 10 phút</span>':'<span class="badge-no">Chưa đạt &lt; 10 phút</span>'):'';
 const cards=[
  {cls:'kpi-main',label:'Số quầy tối thiểu trong phạm vi thử',val:minText,sub:minSub},
  {cls:'',label:'Chờ trung bình (phút)',val:avg(V,8),sub:final?passBadge:'Tạm tính đến '+clock(refMin)},
  {cls:'',label:'Chờ lâu nhất (phút)',val:N?Math.max(...V.map(v=>v[8])):'—',sub:'Khách chờ lâu nhất'},
  {cls:'',label:'Hàng dài nhất (khách)',val:Q.length?Math.max(...Q):0,sub:'Không tính khách tại quầy'},
  {cls:'',label:'Khách đã phục vụ',val:finished+' / '+totalN,sub:N+' đã được gọi'}
 ];
 $('stats').innerHTML=cards.map(c=>'<div class="'+c.cls+'"><span>'+c.label+'</span><b>'+c.val+'</b><small>'+c.sub+'</small></div>').join('');

 const summary=[['Đã giao dịch xong',finished],['Chờ trung bình (phút)',avg(V,8)],['Chờ lâu nhất (phút)',N?Math.max(...V.map(v=>v[8])):'—'],['Hàng dài nhất (khách)',Q.length?Math.max(...Q):0]];
 hourly=byHour(V,Q);
 const hours=hourly.map((a,h)=>{
  const arrivals=data.visits.filter(v=>v[1]<=refMin&&Math.floor(v[1]/60)===h).length;
  const isPeakHr=hasPeak(config)&&a.start<config[9]&&a.end>config[8];
  const label=(!final&&h===hourly.length-1&&refMin<Q.length?clock(h*60)+'–'+clock(refMin)+'*':a.time)+(isPeakHr?' 🔥':'');
  return [label,arrivals,a.count,a.wait,a.longest,num(a.mean),a.peak,a.last];
 });
 const service=types.slice(1).map((t,i)=>{
  const a=V.filter(v=>v[3]===i+1);
  return [t,a.length,avg(a,4),a.reduce((s,v)=>s+Math.min(v[4],Math.max(0,refMin-v[6])),0),avg(a,8)];
 });
 const trials=data.trials.map(([k,tot,max,ok])=>[k+(k===data.min?' ★ Tối thiểu':''),totalN?num(tot/totalN):'—',totalN?max:'—',totalN?(ok?'<span class="badge-ok">Đạt</span>':'<span class="badge-no">Chưa đạt</span>'):'—']);
 $('best').textContent='So sánh số quầy cố định ('+range+' quầy) trên cùng '+totalN+' khách';
 const waiting=data.visits.filter(v=>v[1]<=refMin&&v[6]>refMin).length;
 $('answer').innerHTML='<b>'+(final?'Kết quả toàn ngày (đầy đủ)':'Tạm tính đến '+clock(refMin))+'</b><span>'+N+' đã được gọi · '+waiting+' đang chờ · '+data.initial+' quầy nhận khách</span>';
 $('openLog').textContent=N?total+' phút chờ / '+N+' khách đã được gọi = '+avg(V,8)+' phút mỗi khách. '+((total<10*N?'Đạt':'Chưa đạt')+' mục tiêu dưới 10 phút.'):'Chưa có khách được gọi.';
 const rows=V.map(v=>[ticket(v),clock(v[1]),v[2],types[v[3]],v[4],pad(v[5]),clock(v[6]),v[7]>refMin?'Đang phục vụ':clock(v[7]),v[8]]);
 report=[['Giờ mở cửa',clock(0)],['Giờ đóng cửa',clock(config[0])],['Đến',clock(refMin)],['Đã gọi',N],...summary,['Chờ TB ưu tiên (phút)',priAvg],['Chờ TB thường (phút)',normAvg],['Làm thêm (phút)',Math.max(0,refMin-data.queue.length)],[]];
 const groups=[['Khách thường',V.filter(v=>v[2]===3)],['Khách ưu tiên',V.filter(v=>v[2]<3)]].map(([name,a])=>[name,a.length,a.reduce((s,v)=>s+v[8],0),avg(a,8),a.length?Math.max(...a.map(v=>v[8])):'—']);
 const blocks=[
  ['groups',['Nhóm khách','Số khách','Tổng chờ (phút)','Chờ TB (phút)','Chờ lâu nhất (phút)'],groups],
  ['hours',['Giờ đến','Lượt đến','Đã gọi','Chờ TB (phút)','Lâu nhất (phút)','Hàng TB (khách)','Đỉnh','Còn chờ'],hours],
  ['services',['Giao dịch','Lượt','Dự kiến TB (phút)','Tổng phút bận','Chờ TB (phút)'],service],
  ['trials',['Số quầy','Chờ TB (phút)','Lâu nhất (phút)','Mục tiêu < 10 phút'],trials],
  ['visits',['Vé','Đến','Ưu tiên','Giao dịch','Số phút','Quầy','Bắt đầu','Kết thúc','Chờ (phút)'],rows]];
 for(const [id,head,body] of blocks){table(id,head,body);report.push(head,...body.map(r=>r.map(x=>String(x).replace(/<[^>]+>/g,''))),[]);}
 if(data.min>0){const tr=$('trials').querySelectorAll('tbody tr')[data.trials.findIndex(t=>t[0]===data.min)];if(tr)tr.classList.add('best-row');}
 if(hasPeak(config)){
  $('hours').querySelectorAll('tbody tr').forEach((tr,h)=>{
   if(hourly[h]&&hourly[h].start<config[9]&&hourly[h].end>config[8])tr.classList.add('peak-hour-row');
  });
 }
 report.push(['Giờ','Khách chờ'],...Q.map((n,i)=>[clock(i),n]));
 inputCSV=['# opening='+clock(0)+',closing='+clock(config[0])+',seed='+config[6], 'id,arrivalTime,priority,transactionType,serviceTime',...data.visits.slice().sort((a,b)=>a[1]-b[1]||a[0]-b[0]).map(v=>v.slice(0,5).join(','))].join('\n');

}

$('perAverage').onclick=()=>{chartMode='average';draw();};
$('perHour').onclick=()=>{chartMode='peak';draw();};
$('perMinute').onclick=()=>{chartMode='minute';draw();};

function draw(){
 if(!data)return;
 const c=$('chart'),w=c.clientWidth;
 if(w<=65)return;
 const detail=chartMode==='minute';
 $('perAverage').classList.toggle('sel',chartMode==='average');
 $('perHour').classList.toggle('sel',chartMode==='peak');
 $('perMinute').classList.toggle('sel',detail);
 const notes={average:'Số khách chờ trung bình mỗi giờ.',peak:'Số khách chờ đông nhất mỗi giờ; khách còn chờ có thể kéo sang giờ kế tiếp.',minute:'Số khách còn chờ sau khi phân quầy ở từng phút.'};
 $('chartNote').textContent=notes[chartMode]+(hasPeak(config)?' Vùng cam: cao điểm '+clock(config[8])+'–'+clock(config[9])+'.':'');
 c.width=w*2;c.height=410;
 const g=c.getContext('2d');g.scale(2,2);
 const q=detail?shown:hourly.map(a=>chartMode==='average'?a.mean:a.peak);
 if(!q.length)return;
 const step=Math.max(1,Math.ceil(Math.max(...q)/4)),top=4*step;
 const x=i=>42+i*(w-74)/q.length,y=v=>172-128*v/top;

 // Shade peak window on chart
 if(hasPeak(config)){
  let px1,px2;
  if(detail){
   px1=x(Math.min(q.length,config[8]));
   px2=x(Math.min(q.length,config[9]));
  }else{
   px1=x(Math.min(q.length,config[8]/60));
   px2=x(Math.min(q.length,config[9]/60));
  }
  if(px2>px1){
   g.fillStyle='rgba(234, 128, 28, 0.14)';
   g.fillRect(px1,28,px2-px1,144);
   g.fillStyle='#b8500a';g.font='bold 11.5px Arial';g.textAlign='center';
   g.fillText('🔥 Cao điểm', (px1+px2)/2, 18);
  }
 }

 g.font='12.5px Arial';g.textAlign='right';
 for(let i=0;i<=top;i+=step){g.fillStyle='#466077';g.fillText(i,32,y(i)+4);g.fillStyle='#dee6ec';g.fillRect(40,y(i),w-70,1);}
 g.textAlign='center';
 if(detail){
  g.beginPath();
  q.forEach((v,i)=>{g.lineTo(x(i),y(v));g.lineTo(x(i+1),y(v));});
  g.lineWidth=2;g.strokeStyle='#007761';g.stroke();
  const gaps=Math.max(1,Math.min(q.length-1,Math.floor((w-74)/68),q.length<=60?6:hourly.length));
  for(let i=0;i<=gaps;i++){let t=Math.round((q.length-1)*i/gaps);if(!t&&i)continue;g.fillStyle='#375672';g.fillText(clock(t),x(t),194);}
 }else{
  const width=Math.min(92,(w-74)/q.length*.58),skip=Math.max(1,Math.ceil(62*q.length/(w-74)));
  q.forEach((v,i)=>{
   let mid=x(i+.5);
   const isPeakHr=hasPeak(config)&&hourly[i]&&hourly[i].start<config[9]&&hourly[i].end>config[8];
   g.fillStyle=isPeakHr?'#d96a16':'#087965';
   g.fillRect(mid-width/2,y(v),width,172-y(v));
   if(i%skip===0){
    g.fillStyle='#133753';g.fillText(num(v),mid,y(v)-6);
    g.fillText(clock(hourly[i].start)+'–'+clock(hourly[i].end),mid,194);
   }
  });
 }
}
window.onresize=()=>{if(data)draw();};

function download(name,text){
 const a=document.createElement('a');a.download=name;a.href=URL.createObjectURL(new Blob(['\uFEFF',text],{type:'text/csv;charset=utf-8'}));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);
}
$('download').onclick=()=>{if(data)download('customers.csv',inputCSV);};
$('save').onclick=()=>{if(data)download('thong-ke.csv',report.map(row=>row.map(x=>'"'+x+'"').join(',')).join('\r\n'));};
let moments=[];

function setLoading(value) {
 loading=value;
 for(const el of document.querySelectorAll('#runAnalyze,#runLobby,#demoBar button'))el.disabled=value;
 $('runStatus').textContent=value?'Java đang tìm số quầy tối thiểu…':'';
}

async function load(target=1){
 if(loading)return;
 stop();
 setLoading(true);
 try {
  $('error').textContent='';
  const m=$('mode').value;
  const values=fields.map((f,i)=> !$('v'+i) || $('v'+i).disabled ? f[1] : Number($('v'+i).value));
  const opening=formOpening();
  values[0]=minutes($('closing').value);
  if(!Number.isInteger(values[0]) || values[0]<1)throw Error('Giờ đóng cửa phải sau giờ mở cửa trong cùng ngày.');
  if(!Number.isInteger(values[1])||!Number.isInteger(values[2])||values[1]<1||values[2]>100||values[1]>values[2])throw Error('Quầy bắt đầu phải từ 1 đến quầy tối đa (không quá 100).');
  if(m!=='count')values[7]=0;
  if(m==='count'&&trafficType==='normal')values[10]=1;
  if(m==='count')for(const i of [11,13,15,17])if(values[i]>values[i+1])throw Error('Thời gian tối thiểu phải nhỏ hơn hoặc bằng tối đa.');
  let source=null;
  if(m==='csv')source=await $('file').files[0].text();
  if(m==='hand')source=csv([...$('rows').children].map(el=>[...el.querySelectorAll('input,select')].map(e=>e.type==='time'?minutes(e.value):+e.value)));
  if(values[7]&&values[10]>1&&(values[8]<0||values[8]>=values[9]||values[9]>values[0]))throw Error('Khung cao điểm phải nằm trong giờ nhận khách.');
  const body=values.join(',')+(source==null?'':'\n'+source);
  const result=await execute(body,opening,source==null);
  data=result;
  config=values;
  activeOpening=opening;
  csvSource=source;
  lastMode=m;
  end=Math.max(data.queue.length,...data.visits.map(v=>v[7]));
  $('time').max=end;
  minute=0;
  prev=-1;
  moments=[...new Set([0,end,...data.visits.flatMap(v=>[v[1],v[6],v[7]])])].sort((a,b)=>a-b);
  stats();
  tab(target);
  window.scrollTo(0,0);
 } catch(e) {
  $('error').textContent=e.message;
  $('error').scrollIntoView();
 } finally {
  setLoading(false);
 }
}
document.querySelector('form').onsubmit=e=>{e.preventDefault();load(1);};
$('runLobby').onclick=()=>{if(document.querySelector('form').reportValidity())load(0);};

function move(direction){
 if(!data)return;
 stop();
 minute=direction<0?(moments.findLast(t=>t<minute)??0):(moments.find(t=>t>minute)??end);
 render();
}
$('next').onclick=()=>move(1);
$('back').onclick=()=>move(-1);
document.addEventListener('keydown',e=>{
 if(!data||e.ctrlKey||e.altKey||e.metaKey||e.target.matches('input,select,textarea')||$('lobbySection').hidden)return;
 if(e.key==='ArrowRight')move(1);
 else if(e.key==='ArrowLeft')move(-1);
 else if(e.code==='Space')$('play').click();
 else return;
 e.preventDefault();
});

function setPresetBtn(name){
 document.querySelectorAll('#demoBar button[data-preset]').forEach(b=>b.classList.toggle('on',b.dataset.preset===name));
}
document.querySelectorAll('#demoBar button[data-preset]').forEach(btn=>btn.onclick=()=>{
 const p=btn.dataset.preset;
 setPresetBtn(p);
 if(p==='custom'){tab(2);return;}
 if (['day','peak','stress'].includes(p)) {
  const count=p==='day'?100:p==='peak'?150:450;
  const weight=p==='day'?1:4;
  $('mode').value='count';
  setShift('08:00','17:00');
  [540,1,20,0,0,30,42,count,60,120,weight,3,6,2,5,5,10,10,20]
   .forEach((value,i)=>{if($('v'+i))$('v'+i).value=value;});
  syncServiceDisplays();
  setTraffic(weight===1?'normal':'peak');
  load(1);
 }
});

// Chỉ một POST cho một lần mô phỏng. Nếu mạng cục bộ gián đoạn,
// thử lại một lần với cùng ID để không lưu trùng CSV.
async function execute(body, opening, saveGenerated) {
 if(location.protocol==='file:')throw Error('Hãy mở RUN.bat, rồi dùng địa chỉ http://127.0.0.1 được in trên cửa sổ Java.');
 const requestId=crypto.randomUUID();
 for(let attempt=0;attempt<2;attempt++){
  let response, text;
  try {
   response=await fetch('/simulate',{
    method:'POST',
    headers:{'X-Bank':'1','X-Bank-Opening':String(opening),'X-Bank-Save':saveGenerated?'1':'0','X-Bank-Request':requestId},
    body,
    cache:'no-store'
   });
   text=await response.text();
  } catch(error) {
   if(attempt===0){
    await new Promise(resolve=>setTimeout(resolve,500));
    continue;
   }
   $('engine').textContent='● Mất kết nối Java';
   throw Error('Không kết nối được Java. Giữ RUN.bat đang chạy. Nếu đã đóng, mở RUN.bat và dùng địa chỉ mới in trên cửa sổ Java.');
  }
  if(!response.ok)throw Error(text);
  $('engine').textContent='● Java';
  return JSON.parse(text);
 }
}

syncServiceDisplays();
addRow([0,3,1,5]);
$('mode').value='count';
setTraffic('normal');
tab(2);
