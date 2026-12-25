const EVIDENCE = {
  package: {label:'Four-person package', rank:0, description:'Matching four-person package quote checked; not reserved. Recheck availability and fees.'},
  estimate: {label:'Independent estimate', rank:1, description:'Separately priced components; the total is an estimate.'},
  'one-room': {label:'One-room quote', rank:2, description:'A quote for one double room; two-room availability is unconfirmed.'},
  floor: {label:'Country price floor', rank:4, description:'Search price floor; not a confirmed matching hotel.'},
  'near-miss': {label:'Near miss · not qualifying', rank:3, description:'One or more requirements are not met; read the research notes.'},
  screened: {label:'Screened / no confirmed quote', rank:5, description:'No matching bookable quote was established.'}
};
const asNumber = value => typeof value === 'number' && Number.isFinite(value) ? value : null;
const text = value => value == null ? '' : String(value);
const norm = value => text(value).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const isCountryEvidence = o => ['floor','screened'].includes(o.status);
const rank = status => EVIDENCE[status]?.rank ?? 99;
const currency = new Intl.NumberFormat('en-IE',{style:'currency',currency:'EUR',maximumFractionDigits:2});
const money = value => asNumber(value) == null ? 'No quote' : currency.format(value);
function countryOf(offer,countries){return countries.find(c=>norm(c.slug)===norm(offer.slug) || norm(c.country)===norm(offer.country));}
function allWords(query,haystack){return norm(query).split(/\s+/).filter(Boolean).every(token=>norm(haystack).includes(token));}
function compareNumber(a,b,descending=false){
  if(a===null)return b===null?0:1;
  if(b===null)return -1;
  return descending?b-a:a-b;
}
export function normalizeData(data){
  if(!data || !Array.isArray(data.offers) || !Array.isArray(data.countries))throw new Error('Research data has an unexpected format.');
  return {updated:text(data.updated),offers:data.offers.filter(o=>o&&typeof o==='object').map((o,index)=>({...o,id:'offer-'+index})),countries:data.countries.filter(c=>c&&typeof c==='object')};
}
export function selectOffers(data,filters){
  const max=filters.price===''||filters.price==null?null:Number(filters.price);
  const min=filters.temperature===''||filters.temperature==null?null:Number(filters.temperature);
  const picked=data.offers.filter(o=>{
    const c=countryOf(o,data.countries);
    if(filters.country && norm(c?.slug||o.slug)!==norm(filters.country))return false;
    if(filters.eu && c?.eu!==true)return false;
    if(filters.status && o.status!==filters.status)return false;
    if(filters.verified && o.status!=='package')return false;
    if(max!==null && (asNumber(o.price)===null || o.price>max))return false;
    if(min!==null && (asNumber(o.seaTemp)===null || o.seaTemp<min))return false;
    return allWords(filters.query,[o.country,o.hotel,o.resort,o.rating,o.beach,o.notes,EVIDENCE[o.status]?.label].map(text).join(' '));
  });
  const sort=filters.sort||'price';
  const tie=(a,b)=>text(a.country).localeCompare(text(b.country))||text(a.hotel).localeCompare(text(b.hotel));
  return picked.sort((a,b)=>{
    if(sort==='sea')return compareNumber(asNumber(a.seaTemp),asNumber(b.seaTemp),true)||compareNumber(asNumber(a.price),asNumber(b.price))||tie(a,b);
    if(sort==='country')return tie(a,b)||compareNumber(asNumber(a.price),asNumber(b.price));
    if(sort==='status')return rank(a.status)-rank(b.status)||compareNumber(asNumber(a.price),asNumber(b.price))||tie(a,b);
    return compareNumber(asNumber(a.price),asNumber(b.price))||rank(a.status)-rank(b.status)||tie(a,b);
  });
}
export function mapGroups(offers){
  const groups=new Map();
  for(const o of offers){
    const lat=asNumber(o.lat),lon=asNumber(o.lon);
    if(lat===null||lon===null||Math.abs(lat)>90||Math.abs(lon)>180)continue;
    const key=lat.toFixed(3)+','+lon.toFixed(3);
    if(!groups.has(key))groups.set(key,{lat,lon,offers:[]});
    groups.get(key).offers.push(o);
  }
  return [...groups.values()];
}
export function mapEvidenceStyle(offers){
  const kinds=new Set(offers.map(o=>o.status));
  return kinds.size===1&&kinds.has('package')?'package':kinds.size===1&&kinds.has('estimate')?'estimate':'limited';
}
const validLink = href => {try{const u=new URL(href);return ['https:','http:'].includes(u.protocol)?u.href:null;}catch{return null;}};
const slugPath = slug => /^[a-z0-9][a-z0-9_-]*$/i.test(text(slug)) ? 'https://github.com/Persie0/pauschalreise/blob/main/countries/'+encodeURIComponent(slug)+'.md' : null;
const dateFormat = new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
function dateLabel(date){
  const d=new Date(text(date)+'T00:00:00Z');
  return /^\d{4}-\d{2}-\d{2}$/.test(text(date)) && !Number.isNaN(d.getTime()) ? dateFormat.format(d) : text(date);
}
function dates(o){return o.start&&o.end?dateLabel(o.start)+' – '+dateLabel(o.end):o.start?dateLabel(o.start):'Dates not confirmed';}
function element(tag,className,content){
  const e=document.createElement(tag);if(className)e.className=className;
  if(content!=null)e.textContent=content;return e;
}
function link(label,href,className,external=false){
  if(!href)return null;
  const a=element('a',className,label);a.href=href;
  if(external){a.target='_blank';a.rel='noopener noreferrer';}return a;
}
function append(parent,...children){parent.append(...children.filter(Boolean));return parent;}
function button(label,handler){const b=element('button','',label);b.type='button';b.addEventListener('click',handler);return b;}
function facts(label,value){
  const li=element('li');append(li,element('span','',label),element('strong','',value||'Not checked'));return li;
}
function badge(status){const b=element('span','badge '+(EVIDENCE[status]?status:'screened'),EVIDENCE[status]?.label||'Other evidence');b.title=EVIDENCE[status]?.description||'Review notes before booking';return b;}
function researchLink(o){return link('Country notes ↗',slugPath(o.slug),'',true);}
function richNotes(value){
  const p=element('p');const content=text(value);let offset=0;
  for(const match of content.matchAll(/\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)/g)){
    p.append(document.createTextNode(content.slice(offset,match.index)));const a=link(match[1]+' ↗',validLink(match[2]),'',true);p.append(a||document.createTextNode(match[0]));offset=match.index+match[0].length;
  }
  p.append(document.createTextNode(content.slice(offset)));return p;
}
function priceLabel(o){if(asNumber(o.price)===null)return 'price unconfirmed';if(o.status==='package')return 'per couple · package quote';if(o.status==='estimate')return 'per couple · estimated';if(o.status==='one-room')return 'per couple · one-room quote';return 'per couple · indicative';}
function detailText(o){return [EVIDENCE[o.status]?.description,text(o.notes)].filter(Boolean).join('\n\n');}
function renderOffer(o,locate){
  const article=element('article','offer');article.id=o.id;
  const name=element('div','offer-name');append(name,element('h3','',text(o.hotel)||text(o.resort)||text(o.country)),element('span','place',[o.resort,o.country].filter(Boolean).join(', ')));
  const price=element('div','price',money(o.price));append(price,element('small','',priceLabel(o)));
  const header=element('div','offer-top');append(header,name,price);
  const meta=element('div','offer-meta');append(meta,badge(o.status),element('span','',dates(o)));
  if(asNumber(o.groupPrice)!==null)append(meta,element('span','',(o.status==='package'?'Group quote: ':'Projected group: ')+money(o.groupPrice)));
  const list=element('ul','offer-facts');append(list,facts('August sea',asNumber(o.seaTemp)===null?null:o.seaTemp+'°C'),facts('Rating',text(o.rating)),facts('Beach',text(o.beach)),facts('Travellers',o.status==='package'?'Four adults':o.status==='one-room'?'Only one room quoted':'Verify group availability'));
  const actions=element('div','offer-actions');
  append(actions,link('Offer / source ↗',validLink(o.url),'primary',true),researchLink(o));
  if(mapGroups([o]).length)append(actions,button('Show on map',()=>locate(o.id)));
  const disclosure=element('details');append(disclosure,element('summary','','Research details'),richNotes(detailText(o)));
  append(article,header,meta,list,actions,disclosure);return article;
}
function renderEvidence(o){
  const row=element('article','evidence-item'),left=element('div');
  append(left,element('h3','',[o.country,o.hotel||o.resort].filter(Boolean).filter((v,i,a)=>a.indexOf(v)===i).join(' · ')),badge(o.status),element('small','',dates(o)));
  const details=element('details');append(details,element('summary','','Details and sources'),richNotes(detailText(o)),researchLink(o),link(' Source ↗',validLink(o.url),'',true));append(left,details);
  const price=element('div','evidence-price',money(o.price));if(asNumber(o.price)!==null)append(price,element('small','','indicative / couple'));append(row,left,price);return row;
}
function countryCard(c){
  const details=element('details','country-card');
  const summary=element('summary','',text(c.country));append(summary,element('small','',c.eu?'EU':'Outside EU'));
  const body=element('div','country-info');
  if(Array.isArray(c.sea)&&c.sea.length){
    const list=element('ul');for(const s of c.sea){if(!s)continue;const item=element('li','',text(s.resort)+': '+(asNumber(s.temp)===null?'Not checked':s.temp+'°C')+' ');append(item,link('source ↗',validLink(s.url),'',true));append(list,item);}
    append(body,list);
  }
  if(c.notes)append(body,richNotes(c.notes));
  append(body,link('Read full country research ↗',slugPath(c.slug),'',true));append(details,summary,body);return details;
}
function init(){
  const $=id=>document.getElementById(id);
  const controls=['query','country','price','temperature','status','sort','eu','verified'];
  const state={data:{offers:[],countries:[]},visible:[],selected:null,map:null,layer:null,markers:new Map(),ready:false};
  const filters=()=>Object.fromEntries(controls.map(id=>[id,$(id).type==='checkbox'?$(id).checked:$(id).value]));
  function reset(){
    for(const id of controls){const control=$(id);if(control.type==='checkbox')control.checked=false;else control.value=id==='sort'?'price':'';}
    render();
  }
  function selectCard(id,scroll=false){
    state.selected=id;document.querySelectorAll('.offer.selected').forEach(e=>e.classList.remove('selected'));
    const card=$(id);if(card){card.classList.add('selected');if(scroll){card.scrollIntoView({block:'center',behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'});card.querySelector('summary')?.focus({preventScroll:true});}}
    for(const marker of new Set(state.markers.values()))marker.getElement()?.querySelector('.marker-label')?.classList.toggle('active',state.markers.get(id)===marker);
  }
  function locate(id){
    if(!state.map||!state.markers.has(id)){selectCard(id);$('map-panel').scrollIntoView({block:'start'});return;}
    selectCard(id);
    const marker=state.markers.get(id);
    state.map.setView(marker.getLatLng(),Math.max(state.map.getZoom(),10));marker.openPopup();
    if(window.innerWidth<=760)$('map-panel').scrollIntoView({block:'start',behavior:'smooth'});
  }
  function markerPopup(g){
    const node=element('div','map-popup'), list=element('ul');
    append(node,element('h3','',g.offers[0].resort||g.offers[0].country));
    for(const o of g.offers){const item=element('li');const name=[o.hotel||o.country,money(o.price),EVIDENCE[o.status]?.label].filter(Boolean).join(' · ');
      if(!isCountryEvidence(o)){append(item,button(name,()=>selectCard(o.id,true)));}else{append(item,link(name,slugPath(o.slug),'',true)||element('span','',name));}
      append(list,item);
    }
    append(node,list,element('small','','Approximate resort or representative coast location'));return node;
  }
  function fitMap(){
    if(!state.map)return;
    const group=mapGroups(state.visible);
    if(!group.length){state.map.setView([42,16],4);return;}
    const points=group.map(g=>[g.lat,g.lon]);
    state.map.fitBounds(window.L.latLngBounds(points),{maxZoom:9,padding:[45,45]});
  }
  function drawMap(){
    const groups=mapGroups(state.visible);
    $('map-count').textContent=groups.length+' mapped '+(groups.length===1?'location':'locations');
    if(!state.map)return;
    state.layer.clearLayers();state.markers.clear();
    for(const g of groups){
      const style=mapEvidenceStyle(g.offers);
      const numbers=g.offers.map(o=>asNumber(o.price)).filter(v=>v!==null);
      const label=g.offers.length>1?g.offers.length+' records':numbers.length?'€'+Math.round(numbers[0]).toLocaleString('en-IE'):'Info';
      const root=element('span','marker-label '+style,label),icon=window.L.divIcon({className:'marker-icon',html:root.outerHTML,iconSize:[76,32],iconAnchor:[38,16],popupAnchor:[0,-15]});
      const marker=window.L.marker([g.lat,g.lon],{icon,title:[g.offers[0].resort||g.offers[0].country,label].join(' · '),alt:g.offers[0].resort||g.offers[0].country}).bindPopup(markerPopup(g)).addTo(state.layer);
      if(g.offers.some(o=>o.id===state.selected))marker.getElement()?.querySelector('.marker-label')?.classList.add('active');
      for(const o of g.offers)state.markers.set(o.id,marker);
    }
    fitMap();
  }
  function initMap(){
    if(!window.L || !window.L.map){$('map').hidden=true;$('map-fallback').hidden=false;$('fit').disabled=true;return;}
    try{
      // A loaded Leaflet script is not sufficient if its companion stylesheet failed.
      const probe=element('div','leaflet-pane');$('map').append(probe);
      const positioned=getComputedStyle(probe).position==='absolute';probe.remove();
      if(!positioned)throw new Error('Leaflet stylesheet unavailable');
      state.map=window.L.map('map',{scrollWheelZoom:false}).setView([42,16],4);
      const tiles=window.L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>'}).addTo(state.map);
      tiles.on('tileerror',()=>{$('map-fallback').hidden=false;$('map-fallback').textContent='Some map tiles could not load. Pins and the searchable list remain available.';});
      state.layer=window.L.layerGroup().addTo(state.map);
    }catch{$('map').hidden=true;$('map-fallback').hidden=false;$('fit').disabled=true;state.map=null;}
  }
  function render(){
    if(!state.ready)return;
    const f=filters();
    state.visible=selectOffers(state.data,f);
    if(!state.visible.some(o=>o.id===state.selected))state.selected=null;
    const offers=state.visible.filter(o=>!isCountryEvidence(o)),evidence=state.visible.filter(isCountryEvidence);
    $('count').textContent=offers.length+' holiday '+(offers.length===1?'option':'options')+' · '+evidence.length+' country research '+(evidence.length===1?'record':'records');
    $('offers').replaceChildren();$('offers').setAttribute('aria-busy','false');
    for(const o of offers)append($('offers'),renderOffer(o,locate));
    if(!offers.length){
      const empty=element('div','empty','No individual holidays match these filters. Try a higher budget or broader evidence type.');append(empty,button('Clear all filters',reset));append($('offers'),empty);
    }
    $('evidence').replaceChildren(...evidence.map(renderEvidence));
    if(!evidence.length)append($('evidence'),element('p','muted','No country-level records match these filters.'));
    $('countries').replaceChildren(...[...state.data.countries].sort((a,b)=>text(a.country).localeCompare(text(b.country))).map(countryCard));
    drawMap();if(state.selected)selectCard(state.selected);
  }
  $('fit').addEventListener('click',fitMap);$('reset').addEventListener('click',reset);
  controls.forEach(id=>$(id).addEventListener(id==='query'?'input':'change',()=>{
    if(id==='verified' && $('verified').checked)$('status').value='';
    if(id==='status' && $('status').value && $('status').value!=='package')$('verified').checked=false;
    render();
  }));
  function fail(error){
    $('error').hidden=false;$('error').replaceChildren(element('p','','The research data could not be loaded. '+error.message+' Open the repository for the country notes, or retry.'));
    append($('error'),button('Retry loading',load),element('p','', ' '),link('Open GitHub research ↗','https://github.com/Persie0/pauschalreise','',true));
    $('offers').replaceChildren();$('offers').setAttribute('aria-busy','false');$('count').textContent='Research unavailable';$('updated').textContent='Research unavailable';
  }
  async function load(){
    $('error').hidden=true;$('offers').setAttribute('aria-busy','true');
    try{
      const response=await fetch('./data/offers.json',{cache:'no-cache'});
      if(!response.ok)throw new Error('HTTP '+response.status+'.');
      state.data=normalizeData(await response.json());
      const keep=$('country').value;$('country').replaceChildren(new Option('All countries',''));
      for(const c of [...state.data.countries].sort((a,b)=>text(a.country).localeCompare(text(b.country))))if(c.slug&&c.country)$('country').add(new Option(c.country,c.slug));
      if([...$('country').options].some(o=>o.value===keep))$('country').value=keep;
      $('updated').textContent=state.data.updated?'Research updated '+state.data.updated:'Research snapshot';
      state.ready=true;render();
    }catch(e){fail(e);}
  }
  initMap();load();
}
if(typeof document!=='undefined')init();
