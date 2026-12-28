const $=id=>document.getElementById(id);

function show(id){
document.querySelectorAll('.page').forEach(p=>p.classList.remove('active'));
document.querySelectorAll('#mainMenu button').forEach(b=>b.classList.toggle('active',b.dataset.page===id));
$(id)?.classList.add('active');
updateHomeSummary();
}
document.querySelectorAll('#mainMenu button').forEach(b=>b.onclick=()=>show(b.dataset.page));

function updateHomeSummary(){
const notesVal=($('notesText')?.value ?? localStorage.getItem('dsx_notes') ?? '').trim();
const lineCount=notesVal?notesVal.split('\n').length:0;
const openCount=Array.isArray(tasks)?tasks.filter(t=>!t.done).length:0;
if($('homeNoteLines'))$('homeNoteLines').textContent=String(lineCount);
if($('homeOpenTasks'))$('homeOpenTasks').textContent=String(openCount);
}
function quickCleanHome(){
['vaultNote','vaultPassword','generatedPass','aiInput','command'].forEach(id=>{if($(id))$(id).value=''});
show('home');
}

function updateClock(){
$('clock').textContent=new Date().toLocaleTimeString('tr-TR',{hour:'2-digit',minute:'2-digit'});
}
updateClock();setInterval(updateClock,30000);

async function hashPassword(p){
const d=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(p));
return Array.from(new Uint8Array(d)).map(x=>x.toString(16).padStart(2,'0')).join('');
}
async function register(){
const n=$('regName').value.trim(),p=$('regPass').value;
if(n.length<3||p.length<6){$('accountMsg').textContent='Kullanıcı adı en az 3, parola en az 6 karakter olmalı.';return}
if(localStorage.getItem('dsx_account')){$('accountMsg').textContent='Zaten hesap var.';return}
try{localStorage.setItem('dsx_account',JSON.stringify({name:n,hash:await hashPassword(p)}));$('accountMsg').textContent='Hesap oluşturuldu.';$('loginName').value=n}catch(e){$('accountMsg').textContent='Kayıt yapılamadı.'}
}
async function login(){
const a=JSON.parse(localStorage.getItem('dsx_account')||'null');
if(!a){$('accountMsg').textContent='Önce hesap oluştur.';return}
if($('loginName').value.trim()===a.name&&await hashPassword($('loginPass').value)===a.hash){sessionStorage.setItem('dsx_logged',a.name);updateAccount()}else $('accountMsg').textContent='Bilgiler yanlış.'
}
function logout(){sessionStorage.removeItem('dsx_logged');updateAccount()}
function updateAccount(){
const n=sessionStorage.getItem('dsx_logged');
$('loginStatus').textContent=n?'AÇIK':'KİLİTLİ';
$('accountInfo').classList.toggle('hidden',!n);
$('registerBox').classList.toggle('hidden',!!n);
$('loginBox').classList.toggle('hidden',!!n);
$('accountName').textContent=n?'Kullanıcı: '+n:'';
}
function removeAccount(){if(confirm('Hesap silinsin mi?')){localStorage.removeItem('dsx_account');logout()}}
updateAccount();

function evalMath(raw){
const expr=String(raw||'').replace(/,/g,'.').trim();
if(!expr||!/^[0-9+\-*/().%\s]+$/.test(expr))return null;
try{
const val=Function('"use strict";return ('+expr+')')();
return Number.isFinite(val)?val:null;
}catch(e){return null}
}

const themePresets={green:'#00ff75',blue:'#00d9ff',purple:'#c77dff',gold:'#ffbd39'};
function applyThemeValue(hex){
document.documentElement.style.setProperty('--g',hex);
$('theme').value=hex;
localStorage.setItem('dsx_theme',hex);
}

let history=[];
function output(t){const o=$('terminalOutput');o.textContent+='\n> '+t;o.scrollTop=o.scrollHeight}
function runCommand(){
const v=$('command').value.trim();if(!v)return;
history.push(v);output(v);
const [c,...rest]=v.split(' '),arg=rest.join(' ').trim(),cmd=c.toLowerCase();
const map={
help:'Komutlar: help, calc <ifade>, theme <green|blue|purple|gold>, note <metin>, notes, echo <metin>, sysinfo, date, time, whoami, about, clear, hello, random, history, device',
date:new Date().toLocaleDateString('tr-TR'),
time:new Date().toLocaleTimeString('tr-TR'),
whoami:sessionStorage.getItem('dsx_logged')||'GUEST',
about:'DARK SYSTEM X 3.1',
hello:'Sistem seni selamlıyor.',
random:String(Math.floor(Math.random()*10000)),
history:history.join(' | '),
device:navigator.userAgent
};
if(cmd==='clear')$('terminalOutput').textContent='Terminal temizlendi.';
else if(cmd==='echo')output(arg);
else if(cmd==='calc'){
const res=evalMath(arg);
output(res!==null?'Sonuç: '+res:'Geçersiz matematik ifadesi.');
}
else if(cmd==='theme'){
const key=arg.toLowerCase();
if(themePresets[key]){applyThemeValue(themePresets[key]);output('Tema güncellendi: '+key)}
else if(/^#[0-9a-fA-F]{6}$/.test(arg)){applyThemeValue(arg);output('Tema güncellendi: '+arg)}
else output('Kullanım: theme <green|blue|purple|gold>');
}
else if(cmd==='note'){
if(!arg){output('Kullanım: note <metin>');}
else{
const cur=localStorage.getItem('dsx_notes')||'';
const next=cur?cur+'\n'+arg:arg;
localStorage.setItem('dsx_notes',next);
$('notesText').value=next;
$('notesMsg').textContent='Terminalden not eklendi.';
updateHomeSummary();
output('Not kaydedildi.');
}
}
else if(cmd==='notes'){
const cur=localStorage.getItem('dsx_notes')||'';
output(cur?'Kayıtlı notlar:\n'+cur:'Kayıtlı not yok.');
}
else if(cmd==='sysinfo'){
output(`Sürüm: 3.1 | Çevrimiçi: ${navigator.onLine?'Evet':'Hayır'} | Dil: ${navigator.language} | Saat: ${new Date().toLocaleTimeString('tr-TR')}`);
}
else output(map[cmd]||'Komut bulunamadı. help yaz.');
$('command').value='';
}
$('command').addEventListener('keydown',e=>{if(e.key==='Enter')runCommand()});

function appendAI(sender,text){
const box=$('aiChatBox');
if(!box)return;
box.textContent+=`\n\n[${sender}]: ${text}`;
box.scrollTop=box.scrollHeight;
}
function cleanWikiQuery(raw){
return String(raw||'')
.replace(/\b(nedir|kimdir|nerede|ne zaman|kaç|nasıl|hakkında|bilgi ver|anlat|bul|ara|wikipedia|wiki)\b/gi,'')
.replace(/[?!.,;:]+$/g,'')
.trim()||String(raw||'').trim();
}
async function fetchWikipediaSummary(rawQuery){
const term=cleanWikiQuery(rawQuery);
if(!term)return null;
try{
const searchUrl=`https://tr.wikipedia.org/w/api.php?action=opensearch&search=${encodeURIComponent(term)}&limit=1&namespace=0&format=json&origin=*`;
const sRes=await fetch(searchUrl);
if(!sRes.ok)return null;
const sData=await sRes.json();
const title=Array.isArray(sData[1])?sData[1][0]:'';
if(!title)return null;
const sumUrl=`https://tr.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(title)}`;
const pRes=await fetch(sumUrl);
if(!pRes.ok)return null;
const pData=await pRes.json();
const extract=String(pData.extract||'').trim();
if(!extract)return null;
const shortText=extract.length>420?extract.slice(0,417)+'...':extract;
return `Wikipedia (${title}): ${shortText}`;
}catch(e){
return null;
}
}
function checkLocalAIReply(raw){
const q=String(raw||'').trim();
const low=q.toLowerCase();
if(!q)return 'Bir soru veya komut yaz.';
const taskMatch=q.match(/^(?:görev ekle|yeni görev)\s*[:\-]?\s*(.+)$/i);
if(taskMatch){
const taskText=taskMatch[1].trim();
if(!taskText)return 'Eklenecek görev metnini yaz (örnek: "görev ekle: yedek al").';
tasks.push({text:taskText,done:false});
saveTasks();
return `Görev eklendi: "${taskText}".`;
}
if(low.includes('yardım')||low.includes('help')||low==='ne yapabilirsin'){
return 'Not özetleme ("notlarımı özetle"), görev ekleme ("görev ekle: ..."), görev durumu ("görevler"), nüfus verisi ("nüfus türkiye"), sistem durumu ("durum"), matematik ("45 * 12") ve Wikipedia araması yanıtlayabilirim.';
}
if(low.includes('not')){
const notes=(localStorage.getItem('dsx_notes')||'').trim();
if(!notes)return 'Kayıtlı not bulunmuyor.';
const lines=notes.split('\n').filter(Boolean);
return `Toplam ${lines.length} satır not var. İlk satır: "${lines[0].slice(0,80)}" | Son satır: "${lines[lines.length-1].slice(0,80)}".`;
}
if(low.includes('görev')){
const done=tasks.filter(t=>t.done).length;
return `Toplam ${tasks.length} görev var (${done} tamamlandı, ${tasks.length-done} bekliyor).`;
}
if(low.includes('nüfus')){
const match=popData.find(x=>low.includes(x.name.toLowerCase()));
if(match){
const elapsedSec=(Date.now()-simStart)/1000;
const cur=Math.max(0,Math.round(match.pop+match.ratePerSec*elapsedSec));
return `${match.name} (${match.tag}) simüle nüfusu: ~${cur.toLocaleString('tr-TR')} (tahmini artış: ${match.ratePerSec>=0?'+':''}${match.ratePerSec.toFixed(2)}/sn).`;
}
return 'Nüfus için ülke veya kıta adı yaz (örnek: "nüfus türkiye" veya "nüfus asya").';
}
if(low.includes('durum')||low.includes('saat')||low.includes('tarih')){
return `Saat: ${new Date().toLocaleTimeString('tr-TR')} | Tarih: ${new Date().toLocaleDateString('tr-TR')} | Ağ: ${navigator.onLine?'Çevrimiçi':'Çevrimdışı'}.`;
}
const mathRes=evalMath(q.replace(/^[a-zA-ZçğıöşüÇĞİÖŞÜ\s:=?]+/,''));
if(mathRes!==null&&/[0-9]/.test(q)&&/[+\-*/%]/.test(q)){
return `Hesap sonucu: ${mathRes}`;
}
if(low.includes('merhaba')||low.includes('selam')){
return 'Selam. Yerel YZ asistanı aktif.';
}
return null;
}
async function askLocalAI(){
const inp=$('aiInput');
if(!inp)return;
const q=inp.value.trim();
if(!q)return;
appendAI('SEN',q);
inp.value='';
const localReply=checkLocalAIReply(q);
if(localReply){
appendAI('YZ',localReply);
return;
}
const wikiEnabled=Boolean($('useWikiAI')?.checked);
if(wikiEnabled&&navigator.onLine){
appendAI('SİSTEM','Wikipedia aranıyor...');
const wikiReply=await fetchWikipediaSummary(q);
if(wikiReply){
appendAI('YZ',wikiReply);
return;
}
appendAI('YZ','Wikipedia özeti bulunamadı. Yerel modda yalnızca tanımlı komutlar, not/görev işlemleri, nüfus verileri ve matematik işlemleri desteklenir.');
}else if(wikiEnabled&&!navigator.onLine){
appendAI('YZ','İnternet bağlantısı yok. Yerel modda yalnızca tanımlı komutlar, not/görev işlemleri, nüfus verileri ve matematik işlemleri desteklenir.');
}else{
appendAI('YZ','Wikipedia araması kapalı. Yerel modda yalnızca tanımlı komutlar, not/görev işlemleri, nüfus verileri ve matematik işlemleri desteklenir.');
}
}
function quickAIPrompt(q){
if(!$('aiInput'))return;
$('aiInput').value=q;
askLocalAI();
}
function clearAIChat(){
if($('aiChatBox'))$('aiChatBox').textContent='Sohbet temizlendi.';
}
$('aiInput')?.addEventListener('keydown',e=>{if(e.key==='Enter')askLocalAI()});

const unitCatalog={
length:{
label:'Uzunluk',
base:'m',
units:[
{id:'mm',name:'Milimetre (mm)',factor:0.001},
{id:'cm',name:'Santimetre (cm)',factor:0.01},
{id:'m',name:'Metre (m)',factor:1},
{id:'km',name:'Kilometre (km)',factor:1000}
]
},
temp:{
label:'Sıcaklık',
units:[
{id:'c',name:'Santigrat (°C)'},
{id:'f',name:'Fahrenhayt (°F)'},
{id:'k',name:'Kelvin (K)'}
]
},
weight:{
label:'Ağırlık',
base:'g',
units:[
{id:'mg',name:'Miligram (mg)',factor:0.001},
{id:'g',name:'Gram (g)',factor:1},
{id:'kg',name:'Kilogram (kg)',factor:1000},
{id:'t',name:'Ton (t)',factor:1000000}
]
},
data:{
label:'Veri Boyutu',
base:'b',
units:[
{id:'b',name:'Bayt (B)',factor:1},
{id:'kb',name:'Kilobayt (KB)',factor:1024},
{id:'mb',name:'Megabayt (MB)',factor:1024*1024},
{id:'gb',name:'Gigabayt (GB)',factor:1024*1024*1024},
{id:'tb',name:'Terabayt (TB)',factor:1024*1024*1024*1024}
]
}
};
function populateUnitOptions(){
const cat=$('unitCategory')?.value||'length';
const info=unitCatalog[cat]||unitCatalog.length;
const fromSel=$('unitFrom'),toSel=$('unitTo');
if(!fromSel||!toSel)return;
fromSel.replaceChildren();
toSel.replaceChildren();
info.units.forEach((u,idx)=>{
const o1=document.createElement('option');o1.value=u.id;o1.textContent=u.name;
const o2=document.createElement('option');o2.value=u.id;o2.textContent=u.name;
if(idx===0)o1.selected=true;
if(idx===Math.min(1,info.units.length-1))o2.selected=true;
fromSel.appendChild(o1);
toSel.appendChild(o2);
});
convertUnits();
}
function convertTemp(val,from,to){
let c;
if(from==='c')c=val;
else if(from==='f')c=(val-32)*(5/9);
else if(from==='k')c=val-273.15;
else return null;
if(to==='c')return c;
if(to==='f')return c*(9/5)+32;
if(to==='k')return c+273.15;
return null;
}
function formatNum(n){
if(!Number.isFinite(n))return '-';
return Number(n.toFixed(6)).toLocaleString('tr-TR',{maximumFractionDigits:6});
}
function convertUnits(){
const cat=$('unitCategory')?.value||'length';
const val=Number($('unitValue')?.value);
const from=$('unitFrom')?.value;
const to=$('unitTo')?.value;
if(!$('unitResult')||!$('unitFormula'))return;
if(Number.isNaN(val)){$('unitResult').textContent='-';$('unitFormula').textContent='Geçerli bir sayı gir.';return}
if(cat==='temp'){
const res=convertTemp(val,from,to);
$('unitResult').textContent=formatNum(res);
$('unitFormula').textContent=`${formatNum(val)} (${from.toUpperCase()}) → (${to.toUpperCase()})`;
return;
}
const info=unitCatalog[cat];
const uFrom=info.units.find(x=>x.id===from);
const uTo=info.units.find(x=>x.id===to);
if(!uFrom||!uTo)return;
const baseVal=val*uFrom.factor;
const res=baseVal/uTo.factor;
$('unitResult').textContent=formatNum(res);
$('unitFormula').textContent=`${formatNum(val)} ${uFrom.id.toUpperCase()} = ${formatNum(res)} ${uTo.id.toUpperCase()}`;
}
populateUnitOptions();

let swRunning=false,swElapsedMs=0,swLastTick=0;
function formatStopwatch(ms){
const totalTenths=Math.floor(ms/100);
const tenths=totalTenths%10;
const totalSec=Math.floor(totalTenths/10);
const sec=totalSec%60;
const min=Math.floor(totalSec/60);
return `${String(min).padStart(2,'0')}:${String(sec).padStart(2,'0')}.${tenths}`;
}
function tickStopwatch(){
if(!swRunning)return;
const now=performance.now();
swElapsedMs+=now-swLastTick;
swLastTick=now;
if($('swDisplay'))$('swDisplay').textContent=formatStopwatch(swElapsedMs);
}
function startStopwatch(){
if(swRunning)return;
swRunning=true;
swLastTick=performance.now();
}
function stopStopwatch(){
if(!swRunning)return;
tickStopwatch();
swRunning=false;
}
function resetStopwatch(){
swRunning=false;
swElapsedMs=0;
if($('swDisplay'))$('swDisplay').textContent='00:00.0';
}
setInterval(tickStopwatch,100);

let cdRemainingSec=60,cdRunning=false;
function formatCountdown(sec){
const s=Math.max(0,Math.floor(sec));
const m=Math.floor(s/60);
const r=s%60;
return `${String(m).padStart(2,'0')}:${String(r).padStart(2,'0')}`;
}
function renderCountdown(){
if($('cdDisplay'))$('cdDisplay').textContent=formatCountdown(cdRemainingSec);
}
function startCountdown(){
if(cdRunning)return;
if(cdRemainingSec<=0){
const inpSec=Math.max(1,Number($('cdSeconds')?.value)||60);
cdRemainingSec=inpSec;
}
cdRunning=true;
renderCountdown();
}
function stopCountdown(){cdRunning=false}
function resetCountdown(){
cdRunning=false;
cdRemainingSec=Math.max(1,Number($('cdSeconds')?.value)||60);
renderCountdown();
}
$('cdSeconds')?.addEventListener('change',()=>{
if(!cdRunning){cdRemainingSec=Math.max(1,Number($('cdSeconds').value)||60);renderCountdown()}
});
setInterval(()=>{
if(!cdRunning)return;
if(cdRemainingSec>0){
cdRemainingSec-=1;
renderCountdown();
if(cdRemainingSec===0){cdRunning=false}
}
},1000);
renderCountdown();

function updateTextStats(){
const txt=$('toolText')?.value||'';
const words=txt.trim()?txt.trim().split(/\s+/).length:0;
const lines=txt.length?txt.split('\n').length:0;
const noSpace=txt.replace(/\s+/g,'').length;
if($('statChars'))$('statChars').textContent=String(txt.length);
if($('statWords'))$('statWords').textContent=String(words);
if($('statLines'))$('statLines').textContent=String(lines);
if($('statNoSpace'))$('statNoSpace').textContent=String(noSpace);
}
function transformToolText(mode){
const el=$('toolText');
if(!el)return;
if(mode==='upper')el.value=el.value.toUpperCase();
else if(mode==='lower')el.value=el.value.toLowerCase();
else if(mode==='trimLines')el.value=el.value.split('\n').map(l=>l.trim()).join('\n');
updateTextStats();
}
function clearToolText(){
if($('toolText'))$('toolText').value='';
updateTextStats();
}
updateTextStats();

$('fileInput').addEventListener('change',e=>{
const frag=document.createDocumentFragment();
Array.from(e.target.files).forEach(f=>{
const d=document.createElement('div');d.className='item';
const s=document.createElement('span');s.textContent=f.name+' ('+(f.size/1024).toFixed(1)+' KB)';
const b=document.createElement('button');b.textContent='BİLGİ';b.onclick=()=>alert('Dosya: '+f.name+'\nBoyut: '+f.size+' byte');
d.append(s,b);frag.append(d);
});
$('fileList').replaceChildren(frag);
});

function makeQR(){
const t=$('qrText').value.trim();if(!t)return alert('Metin gir.');
const img=document.createElement('img');
img.alt='QR kod';img.src='https://api.qrserver.com/v1/create-qr-code/?size=220x220&data='+encodeURIComponent(t);
$('qrResult').replaceChildren(img);
}

function updatePasswordStrength(pw){
if(!$('passStrength'))return;
if(!pw){$('passStrength').textContent='-';return}
let score=0;
if(pw.length>=12)score++;
if(pw.length>=20)score++;
if(/[0-9]/.test(pw))score++;
if(/[^a-zA-Z0-9]/.test(pw))score++;
const label=score>=4?'Yüksek':score>=2?'Orta':'Temel';
$('passStrength').textContent=label;
}
function generatePassword(){
const len=Math.max(8,Math.min(64,Number($('passLength').value)||20));
let chars='abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ';
if($('useNumbers').checked)chars+='23456789';
if($('useSymbols').checked)chars+='!@#$%^&*_-+=?';
const bytes=crypto.getRandomValues(new Uint8Array(len));
let r='';for(let i=0;i<len;i++)r+=chars[bytes[i]%chars.length];
$('generatedPass').value=r;$('passMsg').textContent='Parola üretildi.';
updatePasswordStrength(r);
}
async function copyPassword(){
const p=$('generatedPass').value;if(!p)return;
try{await navigator.clipboard.writeText(p);$('passMsg').textContent='Kopyalandı.'}catch(e){$('generatedPass').select();$('passMsg').textContent='Seçip kopyalayabilirsin.'}
}

function calculateExpr(){
const raw=$('calcExpr').value.trim();
if(!raw){$('calcResult').textContent='0';return}
const val=evalMath(raw);
$('calcResult').textContent=val!==null?String(val):'Geçersiz ifade';
}
function clearCalc(){$('calcExpr').value='';$('calcResult').textContent='0'}
$('calcExpr').addEventListener('keydown',e=>{if(e.key==='Enter')calculateExpr()});

const mapCities=[
{name:'İstanbul',lat:41.0082,lon:28.9784},
{name:'Ankara',lat:39.9334,lon:32.8597},
{name:'İzmir',lat:38.4237,lon:27.1428},
{name:'Antalya',lat:36.8969,lon:30.7133},
{name:'Trabzon',lat:41.0027,lon:39.7168},
{name:'Iğdır',lat:39.9237,lon:44.0450},
{name:'Londra',lat:51.5072,lon:-0.1276},
{name:'Paris',lat:48.8566,lon:2.3522},
{name:'Madrid',lat:40.4168,lon:-3.7038},
{name:'Roma',lat:41.9028,lon:12.4964},
{name:'Atina',lat:37.9838,lon:23.7275},
{name:'Moskova',lat:55.7558,lon:37.6173},
{name:'Los Angeles',lat:34.0522,lon:-118.2437},
{name:'Chicago',lat:41.8781,lon:-87.6298},
{name:'New York',lat:40.7128,lon:-74.0060},
{name:'Meksiko',lat:19.4326,lon:-99.1332},
{name:'Lima',lat:-12.0464,lon:-77.0428},
{name:'São Paulo',lat:-23.5505,lon:-46.6333},
{name:'Buenos Aires',lat:-34.6037,lon:-58.3816},
{name:'Kahire',lat:30.0444,lon:31.2357},
{name:'Kazablanka',lat:33.5731,lon:-7.5898},
{name:'Nairobi',lat:-1.2921,lon:36.8219},
{name:'Cape Town',lat:-33.9249,lon:18.4241},
{name:'Dubai',lat:25.2048,lon:55.2708},
{name:'Yeni Delhi',lat:28.6139,lon:77.2090},
{name:'Singapur',lat:1.3521,lon:103.8198},
{name:'Pekin',lat:39.9042,lon:116.4074},
{name:'Seul',lat:37.5665,lon:126.9780},
{name:'Tokyo',lat:35.6762,lon:139.6503},
{name:'Sidney',lat:-33.8688,lon:151.2093}
];
let activeMapQuery='İstanbul';
function initMapDistanceSelectors(){
const aSel=$('distCityA'),bSel=$('distCityB');
if(!aSel||!bSel)return;
mapCities.forEach((c,i)=>{
const o1=document.createElement('option');o1.value=i;o1.textContent=c.name;
const o2=document.createElement('option');o2.value=i;o2.textContent=c.name;
if(i===0)o1.selected=true;
if(i===1)o2.selected=true;
aSel.appendChild(o1);
bSel.appendChild(o2);
});
calcMapDistance();
}
function haversineKm(a,b){
const R=6371,toRad=d=>d*Math.PI/180;
const dLat=toRad(b.lat-a.lat),dLon=toRad(b.lon-a.lon);
const h=Math.sin(dLat/2)**2+Math.cos(toRad(a.lat))*Math.cos(toRad(b.lat))*Math.sin(dLon/2)**2;
return 2*R*Math.asin(Math.sqrt(h));
}
function calcMapDistance(){
const a=mapCities[Number($('distCityA')?.value)||0];
const b=mapCities[Number($('distCityB')?.value)||0];
if(!$('mapDistResult')||!a||!b)return;
const km=haversineKm(a,b);
$('mapDistResult').textContent=Math.round(km).toLocaleString('tr-TR')+' km';
}
initMapDistanceSelectors();

function syncGoogleEmbed(){
const frame=$('gmapFrame');
if(!frame||frame.classList.contains('hidden'))return;
frame.src='https://www.google.com/maps?q='+encodeURIComponent(activeMapQuery)+'&output=embed';
}
function openSelectedInGoogleMaps(){
if(!navigator.onLine){alert('Google Haritalar için internet bağlantısı gerekir.');return}
const url='https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(activeMapQuery);
window.open(url,'_blank','noopener,noreferrer');
}
function openRouteInGoogleMaps(){
if(!navigator.onLine){alert('Google Haritalar için internet bağlantısı gerekir.');return}
const a=mapCities[Number($('distCityA')?.value)||0];
const b=mapCities[Number($('distCityB')?.value)||0];
if(!a||!b)return;
const url='https://www.google.com/maps/dir/?api=1&origin='+encodeURIComponent(a.name)+'&destination='+encodeURIComponent(b.name);
window.open(url,'_blank','noopener,noreferrer');
}
function toggleGoogleEmbed(){
const frame=$('gmapFrame');
if(!frame)return;
if(!navigator.onLine&&frame.classList.contains('hidden')){
alert('Gömülü Google Harita için internet bağlantısı gerekir.');
return;
}
frame.classList.toggle('hidden');
if(!frame.classList.contains('hidden'))syncGoogleEmbed();
else frame.src='';
}

let mScale=1,mX=0,mY=0,mDrag=false,mStartX=0,mStartY=0,mRaf=0;
function applyMap(){mRaf=0;$('mapLayer').setAttribute('transform',`translate(${mX},${mY}) scale(${mScale})`)}
function schedMap(){if(!mRaf)mRaf=requestAnimationFrame(applyMap)}
function mapZoom(f){mScale=Math.max(.8,Math.min(8,mScale*f));schedMap()}
function mapReset(){mScale=1;mX=0;mY=0;schedMap()}
function selectRegion(name,info){
activeMapQuery=name;
$('mapInfoTitle').textContent=name;
$('mapInfoDetail').textContent=info;
syncGoogleEmbed();
}
function selectCity(name,utcOffset,coords){
activeMapQuery=name;
const now=new Date();
const local=new Date(now.getTime()+(now.getTimezoneOffset()+utcOffset*60)*60000);
$('mapInfoTitle').textContent=name+' ('+local.toLocaleTimeString('tr-TR',{hour:'2-digit',minute:'2-digit'})+')';
$('mapInfoDetail').textContent='Koordinat: '+coords+' | UTC'+(utcOffset>=0?'+':'')+utcOffset;
const idx=mapCities.findIndex(c=>c.name===name);
if(idx!==-1&&$('distCityA')&&$('distCityB')){
if(Number($('distCityA').value)!==idx){
$('distCityB').value=$('distCityA').value;
$('distCityA').value=String(idx);
calcMapDistance();
}
}
syncGoogleEmbed();
}
const mapWrap=$('mapWrap');
mapWrap.addEventListener('pointerdown',e=>{if(e.target.classList.contains('city-dot'))return;mDrag=true;mapWrap.setPointerCapture(e.pointerId);mStartX=e.clientX-mX;mStartY=e.clientY-mY});
mapWrap.addEventListener('pointermove',e=>{if(mDrag){mX=e.clientX-mStartX;mY=e.clientY-mStartY;schedMap()}});
mapWrap.addEventListener('pointerup',e=>{if(mDrag){mDrag=false;if(mapWrap.hasPointerCapture(e.pointerId))mapWrap.releasePointerCapture(e.pointerId)}});
mapWrap.addEventListener('wheel',e=>{e.preventDefault();mapZoom(e.deltaY<0?1.18:0.84)},{passive:false});

const popData=[
{id:'asia',name:'Asya',type:'continent',pop:4800000000,ratePerSec:1.18,tag:'Kıta'},
{id:'africa',name:'Afrika',type:'continent',pop:1500000000,ratePerSec:1.05,tag:'Kıta'},
{id:'europe',name:'Avrupa',type:'continent',pop:745000000,ratePerSec:-0.03,tag:'Kıta'},
{id:'namerica',name:'Kuzey Amerika',type:'continent',pop:610000000,ratePerSec:0.11,tag:'Kıta'},
{id:'samerica',name:'Güney Amerika',type:'continent',pop:440000000,ratePerSec:0.09,tag:'Kıta'},
{id:'oceania',name:'Okyanusya',type:'continent',pop:46000000,ratePerSec:0.015,tag:'Kıta'},
{id:'india',name:'Hindistan',type:'country',pop:1450000000,ratePerSec:0.41,tag:'Ülke'},
{id:'china',name:'Çin',type:'country',pop:1410000000,ratePerSec:-0.05,tag:'Ülke'},
{id:'usa',name:'ABD',type:'country',pop:340000000,ratePerSec:0.06,tag:'Ülke'},
{id:'indonesia',name:'Endonezya',type:'country',pop:280000000,ratePerSec:0.07,tag:'Ülke'},
{id:'pakistan',name:'Pakistan',type:'country',pop:245000000,ratePerSec:0.14,tag:'Ülke'},
{id:'brazil',name:'Brezilya',type:'country',pop:212000000,ratePerSec:0.03,tag:'Ülke'},
{id:'japan',name:'Japonya',type:'country',pop:123000000,ratePerSec:-0.02,tag:'Ülke'},
{id:'turkey',name:'Türkiye',type:'country',pop:85500000,ratePerSec:0.012,tag:'Ülke'},
{id:'germany',name:'Almanya',type:'country',pop:84500000,ratePerSec:0.004,tag:'Ülke'}
];
const simStart=Date.now();
let filteredRows=popData.slice();
let simMode='selected';

function initPopTargetOptions(){
const sel=$('popTarget');
if(!sel)return;
popData.forEach(x=>{
const opt=document.createElement('option');
opt.value=x.id;
opt.textContent=x.name;
sel.appendChild(opt);
});
}
initPopTargetOptions();

function updateSimTarget(){
simMode=$('popTarget')?.value||'selected';
tickPopulationSim();
}

function renderPop(){
const q=($('popSearch')?.value||'').trim().toLowerCase();
const t=$('popType')?.value||'all';
const sort=$('popSort')?.value||'default';
filteredRows=popData.filter(x=>(t==='all'||x.type===t)&&x.name.toLowerCase().includes(q));
if(sort==='pop_desc')filteredRows.sort((a,b)=>b.pop-a.pop);
else if(sort==='rate_desc')filteredRows.sort((a,b)=>b.ratePerSec-a.ratePerSec);
const frag=document.createDocumentFragment();
filteredRows.forEach(x=>{
const d=document.createElement('div');d.className='item';
const left=document.createElement('span');left.textContent=`${x.name} (${x.tag})`;
const right=document.createElement('span');right.textContent='~'+Math.round(x.pop).toLocaleString('tr-TR');
d.append(left,right);frag.append(d);
});
$('popList')?.replaceChildren(frag);
tickPopulationSim();
}

function tickPopulationSim(){
if(!$('popLive'))return;
const elapsedSec=(Date.now()-simStart)/1000;
if(simMode==='selected'){
const base=filteredRows.reduce((s,x)=>s+x.pop,0);
const rate=filteredRows.reduce((s,x)=>s+x.ratePerSec,0);
const cur=Math.max(0,Math.round(base+rate*elapsedSec));
$('popLive').textContent=cur.toLocaleString('tr-TR');
$('popLiveLabel').textContent=`Canlı Simülasyon (${filteredRows.length} kayıt)`;
$('popRate').textContent=(rate>=0?'+':'')+rate.toFixed(2)+'/sn';
}else{
const item=popData.find(x=>x.id===simMode)||popData[0];
const cur=Math.max(0,Math.round(item.pop+item.ratePerSec*elapsedSec));
$('popLive').textContent=cur.toLocaleString('tr-TR');
$('popLiveLabel').textContent=`Canlı Simülasyon (${item.name})`;
$('popRate').textContent=(item.ratePerSec>=0?'+':'')+item.ratePerSec.toFixed(2)+'/sn';
}
}
renderPop();
setInterval(tickPopulationSim,1000);

function networkInfo(){
const c=navigator.connection;
$('connection').textContent=c?(c.effectiveType||c.type||'Bilinmiyor'):'Tarayıcı paylaşmıyor';
$('onlineState').textContent=navigator.onLine?'İNTERNETE BAĞLI':'ÇEVRİMDIŞI';
if($('envMeta'))$('envMeta').textContent=`${screen.width}x${screen.height} | ${navigator.language}`;
}
async function getIP(){
$('publicIP').textContent='Sorgulanıyor...';
try{const r=await fetch('https://api.ipify.org?format=json');$('publicIP').textContent=(await r.json()).ip}catch(e){$('publicIP').textContent='Sorgulanamadı.'}
}
networkInfo();window.addEventListener('online',networkInfo);window.addEventListener('offline',networkInfo);

$('notesText').value=localStorage.getItem('dsx_notes')||'';
function saveNotes(){localStorage.setItem('dsx_notes',$('notesText').value);$('notesMsg').textContent='Notlar kaydedildi.';updateHomeSummary()}
function clearNotes(){if(confirm('Notlar silinsin mi?')){$('notesText').value='';saveNotes()}}

let tasks=JSON.parse(localStorage.getItem('dsx_tasks')||'[]');
function renderTasks(){
const filter=$('taskFilter')?.value||'all';
const frag=document.createDocumentFragment();
tasks.forEach((t,i)=>{
if(filter==='open'&&t.done)return;
if(filter==='done'&&!t.done)return;
const d=document.createElement('div');d.className='item';
const s=document.createElement('span');s.textContent=(t.done?'✓ ':'')+t.text;
const b=document.createElement('button');b.textContent=t.done?'SİL':'TAMAM';
b.onclick=()=>{if(t.done)tasks.splice(i,1);else t.done=true;saveTasks()};
d.append(s,b);frag.append(d);
});
$('taskList').replaceChildren(frag);
updateHomeSummary();
}
function saveTasks(){localStorage.setItem('dsx_tasks',JSON.stringify(tasks));renderTasks()}
function addTask(){const v=$('taskInput').value.trim();if(!v)return;tasks.push({text:v,done:false});$('taskInput').value='';saveTasks()}
renderTasks();
updateHomeSummary();

function exportNotesJSON(){
const payload={
app:'DARK SYSTEM X 3.1',
exportedAt:new Date().toISOString(),
notes:$('notesText')?.value||localStorage.getItem('dsx_notes')||'',
tasks:tasks
};
const blob=new Blob([JSON.stringify(payload,null,2)],{type:'application/json'});
const url=URL.createObjectURL(blob);
const a=document.createElement('a');
a.href=url;
a.download='dsx-3.1-notlar-gorevler.json';
a.click();
URL.revokeObjectURL(url);
if($('backupMsg'))$('backupMsg').textContent='JSON yedeği indirildi.';
}
function triggerImportJSON(){
$('jsonImportInput')?.click();
}
$('jsonImportInput')?.addEventListener('change',e=>{
const file=e.target.files?.[0];
if(!file)return;
const reader=new FileReader();
reader.onload=()=>{
try{
const parsed=JSON.parse(String(reader.result||''));
if(typeof parsed.notes==='string'){
$('notesText').value=parsed.notes;
localStorage.setItem('dsx_notes',parsed.notes);
}
if(Array.isArray(parsed.tasks)){
tasks=parsed.tasks.filter(t=>t&&typeof t.text==='string').map(t=>({text:t.text,done:Boolean(t.done)}));
saveTasks();
}
updateHomeSummary();
if($('backupMsg'))$('backupMsg').textContent='JSON yedeği geri yüklendi.';
}catch(err){
if($('backupMsg'))$('backupMsg').textContent='Geçersiz JSON dosyası.';
}
e.target.value='';
};
reader.readAsText(file);
});

async function deriveKey(pass,salt){
const base=await crypto.subtle.importKey('raw',new TextEncoder().encode(pass),'PBKDF2',false,['deriveKey']);
return crypto.subtle.deriveKey({name:'PBKDF2',salt,iterations:150000,hash:'SHA-256'},base,{name:'AES-GCM',length:256},false,['encrypt','decrypt']);
}
async function saveVault(){
const t=$('vaultNote').value,p=$('vaultPassword').value;
if(!t||!p){$('vaultMsg').textContent='Not ve parola gerekli.';return}
try{
const salt=crypto.getRandomValues(new Uint8Array(16)),iv=crypto.getRandomValues(new Uint8Array(12)),key=await deriveKey(p,salt);
const enc=await crypto.subtle.encrypt({name:'AES-GCM',iv},key,new TextEncoder().encode(t));
localStorage.setItem('dsx_vault',JSON.stringify({salt:Array.from(salt),iv:Array.from(iv),data:Array.from(new Uint8Array(enc))}));
$('vaultMsg').textContent='Şifreli kasa kaydedildi.';
}catch(e){$('vaultMsg').textContent='Kaydedilemedi.'}
}
async function openVault(){
const p=$('vaultPassword').value,d=JSON.parse(localStorage.getItem('dsx_vault')||'null');
if(!p||!d){$('vaultMsg').textContent='Parola veya kayıt bulunamadı.';return}
try{const key=await deriveKey(p,new Uint8Array(d.salt));const dec=await crypto.subtle.decrypt({name:'AES-GCM',iv:new Uint8Array(d.iv)},key,new Uint8Array(d.data));$('vaultNote').value=new TextDecoder().decode(dec);$('vaultMsg').textContent='Kasa açıldı.'}catch(e){$('vaultMsg').textContent='Parola yanlış veya kayıt bozuk.'}
}
function deleteVault(){if(confirm('Kasa silinsin mi?')){localStorage.removeItem('dsx_vault');$('vaultNote').value='';$('vaultMsg').textContent='Kasa silindi.'}}

let secret=Math.floor(Math.random()*100)+1;
function guessNumber(){
const n=Number($('guess').value);
if(!n||n<1||n>100){$('gameMsg').textContent='1-100 arasında sayı gir.';return}
$('gameMsg').textContent=n===secret?'Tebrikler! Bildin.':n<secret?'Daha büyük dene.':'Daha küçük dene.';
}
function newGame(){secret=Math.floor(Math.random()*100)+1;$('guess').value='';$('gameMsg').textContent='Yeni oyun başladı.'}

function changeTheme(){applyThemeValue($('theme').value)}
function changeFontSize(){document.documentElement.style.setProperty('--fs',$('fontSize').value);localStorage.setItem('dsx_fontsize',$('fontSize').value)}
function resetAllData(){
if(confirm('Tüm yerel veriler silinsin mi?')){
['dsx_account','dsx_notes','dsx_tasks','dsx_vault','dsx_theme','dsx_fontsize'].forEach(k=>localStorage.removeItem(k));
sessionStorage.removeItem('dsx_logged');
location.reload();
}
}
const savedTheme=localStorage.getItem('dsx_theme');
if(savedTheme){applyThemeValue(savedTheme)}
const savedFontSize=localStorage.getItem('dsx_fontsize');
if(savedFontSize){$('fontSize').value=savedFontSize;changeFontSize()}
