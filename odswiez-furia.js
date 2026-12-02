// Odświeżenie furia.html: wklejać po kolei w konsolę przeglądarki na forgeofgames.com (interfejs po polsku), krok 1 → czekać na window.__DONE → krok 2 → krok 3.

// KROK 1 — zbiera miasto z API i panel „Wyświetl statystyki miasta” każdego członka Furii 1–5 do window.__W
window.__W={}; window.__LOG=[]; window.__DONE=false;
const SOJ={18118:"Furia",216:"FURIA 2",1085:"FURIA 3",5294:"Furia 4",40965:"Furia 5"};
// pauza na MessageChannel, nie setTimeout — w schowanej karcie timery dławią pętlę do kilku graczy na minutę (2.12.2026)
const sl=ms=>new Promise(r=>{const end=Date.now()+ms; const ch=new MessageChannel(); ch.port1.onmessage=()=>{Date.now()>=end?(ch.port1.close(),r()):ch.port2.postMessage(0)}; ch.port2.postMessage(0);});
const num=s=>+String(s).replace(/[\s ]/g,'').replace(',','.');
async function waitFor(fn,t=15000){const s=Date.now();while(Date.now()-s<t){const v=fn();if(v)return v;await sl(250);}return null;}
function parse(){
  const m=document.querySelector('.mud-main-content'); const out={prod:[],area:{},bud:{},txt:''};
  const T=m.innerText; out.txt=T;
  let sekcja=0;
  [...m.querySelectorAll('tr')].forEach(tr=>{const img=tr.querySelector('img'); const tds=[...tr.querySelectorAll('td')].map(t=>t.innerText.trim());
    if(tr.innerText.includes('1h')&&tr.innerText.includes('24h')){sekcja++;return;}
    if(img&&tds.length) out.prod.push([sekcja,img.src.split('/').pop(),...tds.filter(x=>x).map(num)]);
    else if(tds.length===3 && !img) out.bud[tds[0]]=[num(tds[1]),num(tds[2])];});
  m.querySelectorAll('.areas-by-type-items-container .value-container').forEach(v=>{out.area[v.querySelector('img').src.split('/').pop().replace('icon_flat_','').replace('.png','')]=num(v.innerText)});
  const g=lab=>{const i=T.indexOf(lab); if(i<0) return null; return T.slice(i+lab.length).trim().split('\n')[0];};
  out.kult=num(g('Współczynnik wykorzystania'));
  const ep=T.indexOf('Ekspansje premium'); if(ep>=0){const r=T.slice(ep+17).trim().split('\n'); out.zakupy=num(r[0]);} else out.zakupy=0;
  out.sila=g('Siła robocza');
  return out;}
(async()=>{
 for(const [aid,klub] of Object.entries(SOJ)){
  const a=await (await fetch('/api/hoh/stats/alliances/'+aid)).json();
  for(const c of a.currentMembers){
   try{
    const city=await fetch('/api/hoh/stats/players/'+c.playerId+'/city').then(r=>r.ok?r.json():null); // bez ?date= — to stan bieżący
    const rec={klub,id:c.playerId,nick:c.name,pkt:c.rankingPoints};
    if(city){rec.cityAge=city.ageId; rec.cityUpd=city.updatedAt;
      const cnt={}; city.entities.forEach(e=>{cnt[e.cityEntityId]=(cnt[e.cityEntityId]||0)+1}); rec.ent=cnt;
      Blazor.navigateTo('/stats-hub/players/'+c.playerId+'/profile');
      const b=await waitFor(()=>location.pathname.includes('/players/'+c.playerId)&&[...document.querySelectorAll('button')].find(e=>/statystyki miasta/i.test(e.textContent)));
      if(b){b.click(); const ok=await waitFor(()=>location.pathname.includes('cities-stats')&&document.querySelector('.areas-by-type-items-container')&&document.body.innerText.includes(c.name)); await sl(600); if(ok) rec.panel=parse(); else rec.err='panel timeout';}
      else rec.err='brak przycisku';
    } else rec.err='brak miasta';
    window.__W[c.playerId]=rec; window.__LOG.push(c.name+(rec.err?' ERR '+rec.err:''));
   }catch(e){window.__LOG.push(c.name+' EXC '+e.message);}
  }
 }
 window.__DONE=true;
})();

// KROK 2 — z window.__W robi wiersze tablicy D (kolejność pól jak P w furia.html) oraz ODB, PRAC, PREM
const NIE=new Set(["icon_coins.png","icon_food.png","icon_embers.png","icon_hero_xp.png","icon_mastery_points.png"]);
const KOD={LateGothicEra:"LG",EarlyGothicEra:"EG",HighMiddleAges:"HMA",KingdomOfSicily:"KoS",IberianEra:"IE",FeudalAge:"FA",AgeOfTheFranks:"AoF",ByzantineEra:"BE",RomanEmpire:"RE",EarlyRome:"ER",ClassicGreece:"CG",MinoanEra:"ME",BronzeAge:"BA"};
const ORD=["BronzeAge","MinoanEra","ClassicGreece","EarlyRome","RomanEmpire","ByzantineEra","AgeOfTheFranks","FeudalAge","IberianEra","KingdomOfSicily","HighMiddleAges","EarlyGothicEra","LateGothicEra"];
const RATE={Rural:[11300,18],Domestic:[13000,22.5],Premium:[20000,22.5]};
const KL=["Furia","FURIA 2","FURIA 3","Furia 4","Furia 5"];
const R=Object.values(window.__W).filter(r=>r.panel).map(r=>{const p=r.panel, pr=p.prod.filter(x=>x[0]===1);
  const v=ic=>{const x=pr.find(y=>y[1]===ic);return x?x[3]:0};
  const fw={}; Object.entries(r.ent).forEach(([k,n])=>{const m=k.match(/^Building_(\w+?)_(Farm|Workshop)_([A-Za-z]+)_\d+$/); if(m){const kk=m[1]+'|'+m[2]+'|'+m[3]; fw[kk]=(fw[kk]||0)+n;}});
  return {klub:r.klub,nick:r.nick,pkt:r.pkt,cityUpd:r.cityUpd,food:v("icon_food.png"),coins:v("icon_coins.png"),goods:pr.filter(x=>!NIE.has(x[1])).reduce((s,x)=>s+x[3],0),area:p.area,kult:p.kult,zakupy:p.zakupy||0,sila:p.sila,lux:[p.bud["Luksusowe gospodarstwo"]?.[0]||0,p.bud["Luksusowy dom"]?.[0]||0,p.bud["Luksusowe miejsce kultury"]?.[0]||0],fw,cityAge:r.cityAge};});
R.sort((a,b)=>KL.indexOf(a.klub)-KL.indexOf(b.klub)||b.pkt-a.pkt);
window.__ROWS=R.map(r=>{const ie=ORD.indexOf(r.cityAge); let farmy=0,wN=0,wS=0,wP=0,num=0,den=0;
  Object.entries(r.fw).forEach(([k,n])=>{const [e,t,s]=k.split('|');
    if(t==='Farm'){farmy+=n; const q=RATE[s]; num+=n*q[0]*q[1]; den+=n*q[0];}
    else {const d=ie-ORD.indexOf(e); if(d===0) wN+=n; else if(d>=1&&d<=3) wS+=n; else wP+=n;}});
  const a=r.area, zaj=(a.farm||0)+(a.home||0)+(a.cultureSite||0)+(a.workshop||0)+(a.barracks||0)+(a.special||0);
  const [wol,lud]=r.sila.split('/').map(Number);
  return {d:[r.klub,r.nick,KOD[r.cityAge],r.pkt,r.food,r.coins,r.goods,a.expansion,r.zakupy,farmy,wN,wS,wP,a.expansion-zaj,a.special||0,a.barracks||0,a.farm||0,a.home||0,a.cultureSite||0,r.kult,null,r.cityUpd.slice(0,10)],
    odb:den?+(num/den/24).toFixed(4):0.75, prac:[wol,lud], lux:r.lux, nick:r.nick};});

// KROK 3 — gotowe tablice do wklejenia w furia.html (D, ODB, PRAC, PREM) + SHA-1 do kontroli przeniesienia
const rows=window.__ROWS;
const s=JSON.stringify([rows.map(x=>x.d),rows.map(x=>x.odb),rows.map(x=>x.prac),Object.fromEntries(rows.filter(x=>x.lux.some(v=>v)).map(x=>[x.nick,x.lux]))]);
const h=[...new Uint8Array(await crypto.subtle.digest('SHA-1',new TextEncoder().encode(s)))].map(x=>x.toString(16).padStart(2,'0')).join('');
// POPRZ (punkt odniesienia wzrostu) liczy się z poprzedniej wersji furia.html: nick → [punkty, wynik dobowy, epoka]
