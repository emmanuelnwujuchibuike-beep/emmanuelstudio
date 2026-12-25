/* Shop, bag, order assistant and order desk. Change products in P. */
const $=i=>document.getElementById(i),$$=s=>[...document.querySelectorAll(s)],esc=s=>String(s).replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const P=[
{id:'ip17',n:'iPhone 17 Pro',c:'iPhone',f:1,im:['ip17','ip17s'],l:'Cosmic Orange, Silver or Deep Blue',re:/(iphone|ip)?\s*17(\s*pro)?/,o:{Storage:['256GB','512GB','1TB'],Colour:['Cosmic Orange','Silver','Deep Blue']},d:'One solid piece of aluminium, with the camera set right across the back.',s:{Screen:'6.3 inch OLED, 120 Hz',Brightness:'Up to 3,000 nits outdoors',Chip:'A19 Pro',Cameras:'Three 48 MP rear, 18 MP front',Zoom:'Up to 8x optical quality',Weight:'206 g'}},
{id:'ip18',n:'iPhone 18 Pro',c:'iPhone',im:['ip18','ip18b'],l:'New for 2026, in four finishes',re:/(iphone|ip)?\s*18(\s*pro)?/,o:{Storage:['256GB','512GB','1TB','2TB'],Colour:['Black','Silver','Burgundy','Glacier']},d:'The newest Pro, with a main camera whose aperture opens and closes for the light.',s:{Screen:'6.3 inch OLED, 120 Hz',Chip:'A20 Pro',Cameras:'Three 48 MP rear, 18 MP front',Aperture:'Variable, f/1.48 to f/4.0',Battery:'Up to 36 hours of video',Water:'IP68, 6 m for 30 minutes'}},
{id:'s26',n:'Galaxy S26 Ultra',c:'Samsung',im:['s26'],l:'200 MP camera, Cobalt Violet',re:/s\s*26(\s*ultra)?/,o:{Storage:['256GB','512GB','1TB'],Colour:['Cobalt Violet','Black','Sky Blue','White']},d:'Samsung’s largest screen, with a privacy mode that hides it from the person beside you.',s:{Screen:'6.9 inch QHD+ AMOLED, 120 Hz',Chip:'Snapdragon 8 Elite Gen 5',Memory:'12 GB, or 16 GB with 1 TB',Cameras:'200 + 50 + 50 + 10 MP',Battery:'5,000 mAh',Weight:'214 g'}},
{id:'ip15',n:'iPhone 15 Pro',c:'iPhone',im:['ip15'],l:'Titanium body, A17 Pro',re:/(iphone|ip)?\s*15(\s*pro)?/,o:{Storage:['128GB','256GB','512GB','1TB'],Colour:['Natural Titanium']},d:'Light in the hand, with a titanium frame and a USB-C port.',s:{Screen:'6.1 inch OLED, 120 Hz',Chip:'A17 Pro',Cameras:'48 MP main, 3x telephoto',Port:'USB-C',Frame:'Titanium',Weight:'187 g'}},
{id:'ip14',n:'iPhone 14',c:'iPhone',im:['ip14'],l:'Two cameras, in Blue',re:/(iphone|ip)?\s*14/,o:{Storage:['128GB','256GB','512GB'],Colour:['Blue']},d:'The everyday iPhone, with a bright screen and dependable cameras.',s:{Screen:'6.1 inch OLED',Chip:'A15 Bionic',Cameras:'12 MP main and ultra wide',Battery:'Up to 20 hours of video',Water:'IP68',Weight:'172 g'}},
{id:'s24',n:'Galaxy S24',c:'Samsung',im:['s24'],l:'Compact flagship, 120 Hz',re:/s\s*24/,o:{Storage:['128GB','256GB','512GB'],Colour:['Onyx Black']},d:'A full flagship that still fits one hand.',s:{Screen:'6.2 inch AMOLED, 120 Hz',Memory:'8 GB',Cameras:'50 + 12 + 10 MP',Zoom:'3x optical',Battery:'4,000 mAh',Weight:'167 g'}},
{id:'slim',n:'PS5 Slim Digital',c:'Gaming',f:1,im:['slim','slim2','slim3'],l:'825 GB, no disc drive',re:/((ps\s*5|playstation(\s*5)?)\s*)?(slim|digital)(\s*digital)?/,d:'A smaller PlayStation 5 for people who download their games.',s:{Storage:'825 GB SSD',Video:'4K, up to 120 Hz',Discs:'Digital only, disc drive sold separately',Sound:'Tempest 3D audio',Controller:'DualSense in the box'}},
{id:'pro',n:'PS5 Pro',c:'Gaming',im:['pro'],ct:1,l:'2 TB, the fastest PS5',re:/(ps\s*5|playstation(\s*5)?)\s*pro/,d:'About 45% faster graphics than the Slim, with room for a big library.',s:{Storage:'2 TB SSD',Graphics:'16.7 teraflops',Video:'4K at 120 Hz, 8K output',Wireless:'Wi-Fi 7',Discs:'Digital only, disc drive sold separately'}},
{id:'pad',n:'DualSense',c:'Gaming',im:['pad'],l:'Wireless PS5 controller',re:/dual\s*sense|controller|game\s*pad/,d:'Triggers that push back and vibration you can feel move.',s:{Works:'PlayStation 5',Triggers:'Adaptive L2 and R2',Vibration:'Haptic feedback',Sound:'Built-in mic and speaker',Charging:'USB-C'}},
{id:'ps5',n:'PlayStation 5',c:'Gaming',im:['ps5'],l:'The original design, 825 GB',re:/ps\s*5|playstation/,d:'The console that started it, in its full-size shape.',s:{Storage:'825 GB SSD',Video:'4K, up to 120 Hz',Sound:'Tempest 3D audio',Controller:'DualSense'}},
{id:'watch',n:'Apple Watch Series 11',c:'Watch',im:['watch'],l:'Jet Black aluminium',re:/watch/,o:{Size:['42 mm','46 mm'],Colour:['Jet Black']},d:'Sleep, heart and workouts on your wrist, with a screen that stays on.',s:{Battery:'Up to 24 hours, 38 in Low Power',Charging:'80% in about 30 minutes',Brightness:'Up to 2,000 nits',Water:'Swimproof to 50 m',Chip:'S10'}},
{id:'flip',n:'JBL Flip 6',c:'Sound',im:['flip'],l:'30 W, fits a bottle holder',re:/flip(\s*6)?/,d:'Small enough to carry everywhere, tough enough for the pool.',s:{Power:'30 W',Battery:'Up to 12 hours',Water:'IP67, dust and water',Bluetooth:'5.1',Weight:'550 g'}},
{id:'charge',n:'JBL Charge 5',c:'Sound',im:['charge'],l:'40 W, charges your phone',re:/charge\s*5|jbl charge/,d:'More bass, longer playtime and a USB port that tops up your phone.',s:{Power:'40 W',Battery:'Up to 20 hours',Water:'IP67, dust and water',Extra:'Charges your phone by USB',Bluetooth:'5.1'}}];
const by=id=>P.find(p=>p.id===id);
let cat='All',bag=[],orders=[{id:'FT-1042',w:'iPhone 15 Pro, 256GB',to:'Amina, Kano',s:1},{id:'FT-1041',w:'JBL Charge 5 x 2',to:'Tobi, Lagos',s:2},{id:'FT-1040',w:'PS5 Slim Digital',to:'Ebuka, Enugu',s:3}];
try{bag=(JSON.parse(localStorage.ftBag||'[]')||[]).filter(b=>by(b.id)&&b.q>0)}catch{}
/* dialogs */
const show=d=>{$$('dialog[open]').forEach(o=>o!==d&&o.close());if(!d.open)d.showModal()};
document.addEventListener('click',e=>{const t=e.target;
 if(t.closest('[data-x]')||t.matches('dialog'))return t.closest('dialog').close();
 let b;if(b=t.closest('[data-open]'))return detail(b.dataset.open);
 if(b=t.closest('[data-chat]'))return chat(b.dataset.chat);
 if(t.closest('[data-desk]')){desk();return show($('desk'))}
 if(t.closest('#menu a'))$('menu').close()});
$('menuB').onclick=()=>show($('menu'));$('bagB').onclick=()=>show($('bag'));
const dm=()=>$('dm').setAttribute('aria-checked',document.documentElement.dataset.theme==='dark');dm();
$('dm').onclick=()=>{const h=document.documentElement;h.dataset.theme=h.dataset.theme==='dark'?'light':'dark';try{localStorage.ftTheme=h.dataset.theme}catch{}dm();};
/* shop */
const cats=()=>$('cats').innerHTML=['All',...new Set(P.map(p=>p.c))].map(c=>`<button aria-pressed="${c===cat}" data-c="${c}">${c}</button>`).join('');
const grid=()=>{const q=$('q').value.trim().toLowerCase(),L=P.filter(p=>(cat==='All'||p.c===cat)&&(p.n+' '+p.l+' '+p.c+' '+Object.values(p.s).join(' ')).toLowerCase().includes(q));
 $('grid').innerHTML=L.map(p=>`<button class="card${p.f?' f':''}" data-open="${p.id}"><div class="ph"><img src="img/${p.im[0]}${p.f&&innerWidth<900?'':'-s'}.webp" alt="${p.n}" loading="lazy" decoding="async"${p.ct?' style="object-fit:contain;background:#fff;padding:8%"':''}></div><h3>${p.n}</h3><span>${p.l}</span></button>`).join('')||'<p style="grid-column:1/-1">Nothing matches that. Try a brand, or ask AI order.</p>'};
$('q').oninput=grid;$('cats').onclick=e=>{const c=e.target.dataset.c;if(c){cat=c;cats();grid();$('cats').querySelector('[aria-pressed=true]').focus()}};
let sel={};
function detail(id){const p=by(id);sel={};for(const k in p.o||{})sel[k]=p.o[k][0];$('pt').textContent=p.c;
 $('pdb').innerHTML=`<div class="gal">${p.im.map((i,k)=>`<img src="img/${i}.webp" alt="${p.n}, photo ${k+1}"${p.ct?' class="ct"':''}>`).join('')}</div><div><div class="inf"><h2>${p.n}</h2><p>${p.d}</p>${Object.entries(p.o||{}).map(([k,v])=>`<strong>${k}</strong><div class="op" data-k="${k}">${v.map((x,i)=>`<button aria-pressed="${!i}">${x}</button>`).join('')}</div>`).join('')}<dl>${Object.entries(p.s).map(([k,v])=>`<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl></div><div class="act"><button class="btn" id="add">Add to bag</button><button class="btn l" id="pr">Ask today’s price</button></div></div>`;
 $('pdb').querySelectorAll('.op').forEach(o=>o.onclick=e=>{if(e.target.tagName!=='BUTTON')return;[...o.children].forEach(b=>b.setAttribute('aria-pressed',b===e.target));sel[o.dataset.k]=e.target.textContent});
 $('add').onclick=()=>{put(id,1,Object.values(sel).join(', '));show($('bag'))};$('pr').onclick=()=>chat(`What is the price of ${p.n} ${Object.values(sel).join(' ')}?`);
 show($('pd'));$('pd').scrollTop=0}
/* bag */
const put=(id,q,v='')=>{const f=bag.find(b=>b.id===id&&b.v===v);f?f.q+=q:bag.push({id,q,v});drawBag()};
const line=b=>`${b.q} x ${by(b.id).n}${b.v?` (${b.v})`:''}`;
function drawBag(){bag=bag.filter(b=>b.q>0);const n=bag.reduce((s,b)=>s+b.q,0);$('n').hidden=!n;$('n').textContent=n;$('bf').hidden=!n;
 $('bi').innerHTML=bag.map((b,i)=>`<div class="it"><img src="img/${by(b.id).im[0]}.webp" alt=""><div><h3>${by(b.id).n}</h3><p>${esc(b.v)}</p></div><div class="qt"><button data-i="${i}" data-d="-1" aria-label="One less">−</button>${b.q}<button data-i="${i}" data-d="1" aria-label="One more">+</button></div></div>`).join('')||'<p>Your bag is empty. Add a gadget, or tell AI order what you want.</p>';
 $('wa').href='https://wa.me/?text='+encodeURIComponent('Hello Faithful Telecomms, I would like:\n'+bag.map(line).join('\n'));try{localStorage.ftBag=JSON.stringify(bag)}catch{}}
$('bi').onclick=e=>{const b=e.target.closest('[data-i]');if(b){bag[b.dataset.i].q+=+b.dataset.d;drawBag()}};
$('co').onclick=()=>chat('I want to order my bag');
/* order assistant */
let st={step:''},busy=Promise.resolve();const wait=m=>new Promise(r=>setTimeout(r,m));
const CIT='Port Harcourt,Lagos,Abuja,Kano,Enugu,Jos,Calabar,Benin City,Ibadan,Kaduna,Ilorin,Sokoto,Yola,Maiduguri,Owerri,Aba,Uyo,Warri,Asaba,Onitsha,Awka,Umuahia,Yenagoa,Akure,Abeokuta,Makurdi,Lokoja'.split(',');
const add=(h,c='')=>{const d=document.createElement('div');d.className='m '+c;d.innerHTML=h;$('log').append(d);$('log').scrollTop=1e6;return d};
const chips=a=>$('ch').innerHTML=(a||[]).map(x=>`<button>${esc(x)}</button>`).join('');
const bot=async(t,c)=>{const d=add('<i></i><i></i><i></i>','ty');await wait(480);d.className='m';d.textContent=t;chips(c);$('log').scrollTop=1e6};
const picks=L=>{const d=document.createElement('div');d.className='pk';d.innerHTML=L.map(p=>`<button data-open="${p.id}"><img src="img/${p.im[0]}.webp" alt="">${p.n}</button>`).join('');$('log').append(d);$('log').scrollTop=1e6};
/* the most specific product name wins; a matched stretch is not read twice */
const find=t=>{let s=t.toLowerCase(),out=[];for(const p of [by('pro'),...P.filter(p=>p.id!=='pro')]){const m=s.match(p.re);if(m&&m[0].trim()){const nm=/^\s*\d/.test(m[0]);if(nm&&!/^\s*\d+(\s*pro)/.test(m[0]))continue;const pre=s.slice(0,m.index).match(/(\d{1,3}|one|two|three|four|five|ten)\s*(x|units?( of)?|pieces?( of)?|pcs)?\s*(jbl|samsung|galaxy|apple|sony)?\s*$/);const w={one:1,two:2,three:3,four:4,five:5,ten:10};out.push({p,i:m.index,q:pre?Math.max(1,w[pre[1]]||+pre[1]):1});s=s.slice(0,m.index)+' '.repeat(m[0].length)+s.slice(m.index+m[0].length)}}return out.sort((a,b)=>a.i-b.i)};
const opts=(p,t)=>{const s=t.toLowerCase().replace(/\s+/g,''),r=[];for(const k in p.o||{}){const h=p.o[k].find(v=>s.includes(v.toLowerCase().replace(/\s+/g,'')))||(k==='Colour'&&p.o[k].find(v=>v.toLowerCase().split(' ').some(w=>w.length>3&&s.includes(w))));r.push(h||p.o[k][0])}return r.join(', ')};
const city=t=>CIT.find(c=>new RegExp('\\b'+c+'\\b','i').test(t))||(/\bph\b|portharcourt/i.test(t)?'Port Harcourt':/benin/i.test(t)?'Benin City':'');
async function next(){if(!bag.length){st.step='item';return bot('What would you like? Name a gadget, or pick one here.',['iPhone 17 Pro','Galaxy S26 Ultra','PS5 Pro','JBL Flip 6'])}
 if(!st.how){st.step='how';return bot(`I have:\n${bag.map(line).join('\n')}\n\nShould we deliver it, or will you collect it from the store in Port Harcourt?`,['Deliver it','I will collect it'])}
 if(st.how==='d'&&!st.city){st.step='city';return bot('Which city are we delivering to?',['Port Harcourt','Lagos','Abuja','Enugu'])}
 if(st.how==='d'&&!st.addr){st.step='addr';return bot(`${st.city}, good. What is the street address and nearest landmark?`)}
 if(!st.name){st.step='name';return bot('Whose name should the order be in?')}
 if(!st.tel){st.step='tel';return bot(`Thanks, ${st.name.split(' ')[0]}. What phone number should the ${st.how==='d'?'rider':'store'} call?`)}
 st.step='ok';await bot('Check this for me before I place it.');
 add(`<h3>Your order</h3>${rows()}`,'c');chips(['Place order','Change something','Cancel'])}
const rows=()=>`<dl>${[['Items',bag.map(line).join('<br>'),1],...(st.how==='d'?[['Deliver to',st.addr+', '+st.city]]:[['Collect','Store, Port Harcourt']]),['Name',st.name],['Phone',st.tel],['Price','Confirmed by the store before you pay']].map(([k,v,r])=>`<div><dt>${k}</dt><dd>${r?v:esc(v)}</dd></div>`).join('')}</dl>`;
async function place(){const id='FT-'+(1043+orders.filter(o=>o.mine).length),d=st.how==='d',L=bag.map(line).join(', ');
 orders.unshift({id,w:L,to:`${st.name}, ${d?st.city:'pickup'}`,s:0,mine:1,d});$('hb').classList.add('go');setTimeout(()=>$('hb').classList.remove('go'),1500);await bot(`Order ${id} sent. The store will call ${st.tel} to confirm the price.`);
 if(d){const c=add(`<h3><svg class="i"><use href="#i-truck"/></svg>Delivery request</h3>${`<dl>${[['Order',id],['Pick up','Faithful Telecomms, Port Harcourt'],['Drop off',st.addr+', '+st.city],['Receiver',st.name+', '+st.tel],['Parcel',L]].map(([k,v])=>`<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`}<ul class="st"><li class="d">Order saved</li><li>Sent to delivery company</li><li>Rider assigned</li><li>Out for delivery</li></ul>`,'c');await wait(1100);c.querySelectorAll('li')[1].className='d';orders[0].s=2;$('log').scrollTop=1e6;
  await bot('In the live site this goes to your delivery company by itself, and I message the customer at each step.',['See the order desk','Track my order','Order something else'])}
 else await bot('Bring your phone number when you come to collect it.',['See the order desk','Order something else']);
 st={step:'',last:id};bag=[];drawBag()}
const DONE=['New','Confirmed','With courier','Delivered'];
async function reply(t){const s=t.toLowerCase().trim(),F=find(t),c=city(t);
 if(/^(cancel|stop|start over)/.test(s)){st={step:''};return bot('Cancelled. Your bag is still saved if you want to come back to it.',['Order my bag','Browse phones'])}
 if(/order desk/.test(s)){desk();return show($('desk'))}
 if(/human|agent|real person|call me|speak to/.test(s))return bot('I can pass you to the store. In the live site this opens their WhatsApp with our chat attached, so you never repeat yourself.',['Order my bag']);
 if(/track|where.*order|ft-?\d+/.test(s)){const m=s.match(/ft-?(\d+)/),o=orders.find(o=>o.id===(m?'FT-'+m[1]:st.last));return bot(o?`${o.id}: ${DONE[o.s]}.\n${o.w}, for ${o.to}.`:'Send me your order number, for example FT-1042.',o?['Order something else']:['FT-1042'])}
 const ask=/compare|\bvs\b|versus|difference|which|better|longer|louder|price|how much|cost|battery|camera|storage|screen|spec|tell me|water|zoom|\?$/.test(s);
 /* collecting an order */
 if(st.step==='how'&&!F.length){if(/collect|pick|store|come/.test(s))st.how='p';else if(/deliver|send|bring/.test(s)||c)st.how='d';if(c)st.city=c;return next()}
 if(st.step==='city'&&!ask){st.city=c||t.trim().slice(0,40);return next()}
 if(st.step==='addr'&&!ask){if(t.trim().length<6)return bot('I need a little more so the rider can find it. Street and a landmark, please.');st.addr=t.trim().slice(0,140);return next()}
 if(st.step==='name'&&!ask){const n=t.replace(/^(my name is|i am|i'm|it's|it is|name is)\s+/i,'').trim();if(/\d/.test(n)||n.length<2)return bot('What name should I write on the order?');st.name=n.slice(0,50);return next()}
 if(st.step==='tel'&&!ask){const n=t.replace(/[\s\-()]/g,'');if(!/^(\+?234|0)[789]\d{9}$/.test(n))return bot('That does not look like a Nigerian mobile number. Try it like 0803 555 0123.');st.tel=t.trim();return next()}
 if(st.step==='ok'){if(/place|yes|confirm|ok|correct|go/.test(s))return place();if(/change|no/.test(s)){st={step:'chg'};return bot('What should I change? I can take the details again, and you can edit items in your bag.',['Take details again','Open my bag'])}}
 if(/open my bag/.test(s))return show($('bag'));
 if(/take details/.test(s))return next();
 /* questions */
 if(/jbl|speaker/.test(s)&&!F.length){await bot(/long|last|battery/.test(s)?'JBL Charge 5. It plays for up to 20 hours, and the Flip 6 for up to 12. The Charge 5 also charges your phone.':/loud|power/.test(s)?'JBL Charge 5, at 40 W against 30 W on the Flip 6.':'We have two. Flip 6 is smaller, at 30 W. Charge 5 is louder, at 40 W, and plays for 20 hours.',['I want the Charge 5','I want the Flip 6']);return picks([by('charge'),by('flip')])}
 if(F.length>1&&ask){const[a,b]=F.map(x=>x.p),k=Object.keys(a.s).filter(k=>b.s[k]).slice(0,4);await bot(`${a.n} or ${b.n}:\n\n`+k.map(x=>`${x}\n${a.n}: ${a.s[x]}\n${b.n}: ${b.s[x]}`).join('\n\n'),[`I want ${a.n}`,`I want ${b.n}`]);return picks([a,b])}
 if(F.length&&/price|how much|cost/.test(s)){const p=F[0].p;await bot(`I will get today’s price for the ${p.n} from the store, so you see the real figure. Shall I start the order? You only pay after you agree to the price.`,[`Order ${p.n}`,'Not yet']);return}
 if(F.length&&ask&&!/want|order|buy/.test(s)){const p=F[0].p,k=Object.keys(p.s).filter(k=>s.includes(k.toLowerCase().replace(/s$/,'')));await bot(k.length?k.map(x=>`${p.n} ${x.toLowerCase()}: ${p.s[x]}`).join('\n'):`${p.n}\n`+Object.entries(p.s).map(([a,b])=>`${a}: ${b}`).join('\n'),[`Order ${p.n}`,'See photos']);st.see=p.id;return picks([p])}
 if(/see photos/.test(s)&&st.see)return detail(st.see);
 if(/deliver|ship|send to/.test(s)&&!F.length&&/how|do you|long|\?/.test(s))return bot('Yes. Orders leave from Port Harcourt for cities across Nigeria. Tell me your city and what you want, and I will set it up.',['Deliver to Lagos','Deliver to Abuja']);
 if(F.length){for(const x of F)put(x.p.id,x.q,opts(x.p,t));if(c){st.how='d';st.city=c}else if(/deliver/.test(s))st.how='d';else if(/collect|pick ?up/.test(s))st.how='p';return next()}
 if(c||/deliver/.test(s)){st.how='d';if(c)st.city=c;return next()}
 if(/collect|pick ?up/.test(s)){st.how='p';return next()}
 if(/my bag|checkout|order|buy/.test(s))return next();
 for(const[r,k,m]of[[/iphone|phone|apple/,'iPhone','Here are the iPhones.'],[/samsung|galaxy/,'Samsung','Here are the Galaxy phones.'],[/gam|console/,'Gaming','Here is everything for gaming.']])if(r.test(s)){await bot(m+' Tap one for details, or tell me which you want.');return picks(P.filter(p=>p.c===k))}
 if(/^(hi|hello|hey|good|how far)/.test(s))return bot('Hello. What are you shopping for today?',['Phones','Gaming','Speakers']);
 if(/thank/.test(s))return bot('You are welcome.',['Order something else']);
 return bot('I can find a gadget, compare two, take an order or track one. What do you need?',['Phones','Gaming','Speakers','Track my order'])}
const say=t=>{add(esc(t),'u');chips();busy=busy.then(()=>reply(t)).catch(e=>console.error(e))};
function chat(t){show($('chat'));$('bub').hidden=true;if(!$('log').children.length)busy=bot('Can I help you with your order? Tell me what you want in your own words. Your order gets sent immediately.',['Browse phones','Gaming','Track my order']);if(t)busy=busy.then(()=>say(t))}
$('ch').onclick=e=>{if(e.target.tagName==='BUTTON')say(e.target.textContent)};
$('fm').onsubmit=e=>{e.preventDefault();const t=$('ci').value.trim();if(t){$('ci').value='';say(t)}};
/* keep the message box above the phone keyboard */
if(window.visualViewport){const V=visualViewport,fit=()=>{const c=$('chat'),k=c.open&&innerHeight-V.height>120;c.style.height=k?V.height+'px':'';c.style.marginTop=k?V.offsetTop+'px':'';if(k)$('log').scrollTop=1e6};V.addEventListener('resize',fit);V.addEventListener('scroll',fit)}
/* order desk */
function desk(){$('od').innerHTML=orders.map((o,i)=>{const a=o.d===false?['Confirm','Mark collected','Mark collected'][o.s]:['Confirm','Send to courier','Mark delivered'][o.s];return `<li class="${o.mine?'new':''}"><h3>${o.id}, ${o.d===false?['new','ready to collect','ready to collect','collected'][o.s]:DONE[o.s].toLowerCase()}</h3><p>${esc(o.w)}<br>${esc(o.to)}</p>${a?`<button data-o="${i}">${a}</button>`:'<span>Done</span>'}</li>`}).join('')}
$('od').onclick=e=>{const b=e.target.closest('[data-o]');if(b){const o=orders[b.dataset.o];o.s=o.d===false&&o.s?3:o.s+1;desk()}};
/* scroll */
const caps=$$('.cap'),rail=$('rail'),play=$('play'),top0=$('top');
/* Plays the rendered opening by scroll position. All files are fetched once; only the pictures near the current one are
   kept decoded (off the main thread), so drawing is instant and memory stays small. */
class Seq{constructor(c,dir,n){Object.assign(this,{c,dir,n,x:c.getContext('2d'),b:[],p:new Map(),busy:new Set(),at:-1,cur:0,go:0})}
 load(){if(this.go)return;this.go=1;const o=[],s=new Set();for(let k=8;k;k>>=1)for(let i=0;i<this.n;i+=k)if(!s.has(i)){s.add(i);o.push(i)}
  const one=async()=>{while(o.length){const i=o.shift();try{this.b[i]=await(await fetch(`seq/${this.dir}/${String(i).padStart(3,'0')}.webp`)).blob();if(i%8===0||Math.abs(i-this.want())<12)await this.dec(i)}catch{}}};for(let k=0;k<6;k++)one()}
 want(){return Math.round(this.cur*(this.n-1))}
 async dec(i){if(!this.b[i]||this.p.has(i)||this.busy.has(i))return;this.busy.add(i);try{const m=await createImageBitmap(this.b[i]);this.p.set(i,m);this.draw()}catch{}this.busy.delete(i)}
 near(){const w=this.want();for(let d=0;d<=10;d++){if(w+d<this.n)this.dec(w+d);if(d&&w-d>=0)this.dec(w-d)}for(const[i,m]of this.p)if(i%8&&Math.abs(i-w)>16){m.close();this.p.delete(i)}}
 draw(){const w=this.want();let b=-1;for(let d=0;d<this.n&&b<0;d++)b=this.p.has(w-d)?w-d:this.p.has(w+d)?w+d:-1;if(b<0||b===this.at)return;const m=this.p.get(b),c=this.c;if(c.width!==m.width){c.width=m.width;c.height=m.height}else this.x.clearRect(0,0,c.width,c.height);this.x.drawImage(m,0,0);if(this.at<0){c.classList.add('on');this.first?.()}this.at=b}
 to(t){const d=t-this.cur;if(Math.abs(d)<.0015)return false;this.cur+=d*.38;this.draw();this.near();return true}}
/* scroll position to frame: slow on the phone, quick through the change of scene */
const beat=p=>{const K=[[.02,0],[.16,.17],[.38,.35],[.46,.53],[.6,.67],[.665,.9],[.77,1]];if(p<=K[0][0])return 0;for(let i=1;i<K.length;i++)if(p<=K[i][0]){const[a,b]=K[i-1],[c,d]=K[i];return b+(d-b)*(p-a)/(c-a)}return 1};
const wide=matchMedia('(min-width:900px)'),hero=new Seq($('gl'),wide.matches?'d':'m',120);
hero.first=()=>$('still').classList.add('off');wide.addEventListener('change',()=>location.reload());
/* positions are measured once and on resize, never while scrolling */
let G=new Map(),vh=innerHeight,vw=innerWidth,railW=0,y=-1,ry=-1,run=false;
const box=s=>{const o=G.get(s)||{t:0,h:1};return{top:o.t-y,bottom:o.t+o.h-y}},prog=s=>{const o=G.get(s);return Math.min(1,Math.max(0,(y-o.t)/(o.h-vh)))};
function measure(){vw=innerWidth;vh=document.querySelector('.stage').clientHeight;for(const s of[top0,play,$('deliver'),$('visit')])G.set(s,{t:s.offsetTop,h:s.offsetHeight});railW=rail.scrollWidth-vw;y=-1;wake()}
const wake=()=>{if(!run){run=true;requestAnimationFrame(frame)}};
let capO=[];
function frame(){let more=false;const Y=scrollY;
 if(Y!==y){const nav=Y>vh*.4;if(y<0||nav!==(y>vh*.4))$('hd').classList.toggle('s',nav);y=Y;fabs();
  const p=prog(top0);
  if(y<G.get(top0).h||capO[0]===undefined)caps.forEach((c,i)=>{const a=+c.dataset.a,b=+c.dataset.b,o=Math.min(1,Math.max(0,(p-a)/.05),Math.max(0,(b+.04-p)/.04));if(o===capO[i])return;const hit=o>.5;if(hit!==(capO[i]>.5)||capO[i]===undefined){c.style.pointerEvents=hit?'auto':'none';c.inert=!hit}capO[i]=o;c.style.opacity=o;c.style.transform=`translateY(${(1-o)*26*(p<a+.06?1:-1)}px)`})}
 if(wide.matches){const r=prog(play);if(Math.abs(r-ry)>.0004){ry+=ry<0?r+1:(r-ry)*.25;rail.style.transform=`translate3d(${-ry*railW}px,0,0)`;more=true}}
 if(y<G.get(top0).h&&hero.to(beat(prog(top0))))more=true;
 if(more||scrollY!==y)requestAnimationFrame(frame);else run=false}
let mvT;addEventListener('scroll',()=>{wake();if(!mvT)$('fab').classList.add('mv');clearTimeout(mvT);mvT=setTimeout(()=>{mvT=0;$('fab').classList.remove('mv')},160)},{passive:true});
let rz,rw=innerWidth;addEventListener('resize',()=>{if(innerWidth===rw)return;rw=innerWidth;clearTimeout(rz);rz=setTimeout(measure,120)});
/* the two films play by themselves when they come into view, and hold their last picture */
const film=new IntersectionObserver(es=>{for(const x of es){const v=x.target;if(x.intersectionRatio>.45){if(!v.src)v.src=v.dataset.src;if(v.ended)v.currentTime=0;v.play().catch(()=>{})}else if(!x.isIntersecting)v.pause()}},{threshold:[0,.46]});$$('video').forEach(v=>film.observe(v));
/* AI order character: a shopping bag with a face. It greets, then says what happens to the order. */
const BOT='<svg viewBox="0 0 80 80" aria-hidden="true"><ellipse class="shw" cx="40" cy="74" rx="22" ry="3.500" fill="#0003"/><g class="bd"><path d="M28 23v-5a12 12 0 0 1 24 0v5" fill="none" stroke="#fff" stroke-width="8"/><g class="arm"><path d="M62 46c6-1 9-5 10-11" fill="none" stroke="#fff" stroke-width="9.500" stroke-linecap="round"/><path d="M62 46c6-1 9-5 10-11" fill="none" stroke="#f4551f" stroke-width="5.500" stroke-linecap="round"/></g><path d="M18 21h44a4 4 0 0 1 4 3.700l3 39.300a7 7 0 0 1-7 7.500H18a7 7 0 0 1-7-7.500l3-39.300A4 4 0 0 1 18 21z" fill="#f4551f" stroke="#fff" stroke-width="2.500"/><path d="M28 27v-9a12 12 0 0 1 24 0v9" fill="none" stroke="#15110e" stroke-width="3.600" stroke-linecap="round"/><rect x="20" y="31" width="40" height="28" rx="11" fill="#15110e"/><g class="ey" fill="#fff"><rect x="29" y="38" width="6" height="10" rx="3"/><rect x="45" y="38" width="6" height="10" rx="3"/></g><path d="M36 52c2.500 2 5.500 2 8 0" stroke="#ff8a5c" stroke-width="2.400" fill="none" stroke-linecap="round"/></g></svg>';
$$('.bot').forEach(b=>b.innerHTML=BOT);
const SAY=['Can I help you with your order?','Your order gets sent immediately.'];let hush=false,said=0,talking=false,fabOn=false;
const inPin=()=>[play,$('deliver'),$('visit')].some(e=>{const r=box(e);return r.top<vh*.5&&r.bottom>vh*.8});
const heroMid=()=>{const r=box(top0);return r.bottom>vh*.6&&(innerWidth<900||r.top<-vh*.35)};
function fabs(){const hero=box(top0),r=box(play),start=innerWidth<900&&-hero.top<vh*.6,on=!start&&!(r.top<vh*.5&&r.bottom>vh*.8);$('fab').classList.toggle('o',!on);fabOn=on;if(inPin()||heroMid())$('bub').hidden=true;else if(on)talk()}
async function talk(){if(talking||hush||said>2||$('chat').open||heroMid())return;talking=true;await wait(700);const ok=()=>fabOn&&!hush&&!$('chat').open&&!inPin()&&!heroMid();
 if(ok()){said++;$('bub').hidden=false;for(const t of SAY){for(let i=1;i<=t.length&&ok();i++){$('bt').textContent=t.slice(0,i);await wait(calm?0:26)}await wait(3000)}$('bub').hidden=true}
 setTimeout(()=>{talking=false;fabs()},22000)}
const calm=matchMedia('(prefers-reduced-motion:reduce)').matches;
$('bx').onclick=()=>{hush=true;$('bub').hidden=true};
cats();grid();drawBag();measure();new ResizeObserver(()=>{const t=$('visit').offsetTop;if(t!==G.get($('visit')).t)measure()}).observe(document.body);
/* the rest of the frames load once the first screen is up */
const rest=()=>setTimeout(()=>hero.load(),50);document.readyState==='complete'?rest():addEventListener('load',rest);
