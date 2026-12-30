const EVIDENCE = {
  package: {label:'Pauschalreise für 4 Personen', rank:0, description:'Passendes Pauschalangebot für vier Personen geprüft, nicht reserviert. Verfügbarkeit und Abgaben erneut prüfen.'},
  estimate: {label:'Selbst zusammengestellt (Schätzung)', rank:1, description:'Einzeln kalkulierte Reiseleistungen; der Gesamtpreis ist geschätzt.'},
  'one-room': {label:'Nur ein Doppelzimmer geprüft', rank:2, description:'Preis für ein Doppelzimmer; Verfügbarkeit von zwei Zimmern nicht bestätigt.'},
  floor: {label:'Ungeprüfter Mindestpreis', rank:4, description:'Mindestpreis aus der Suche; kein bestätigtes passendes Hotel.'},
  'near-miss': {label:'Nicht passendes Angebot', rank:3, description:'Mindestens eine Anforderung wird nicht erfüllt; bitte die Recherchehinweise lesen.'},
  screened: {label:'Kein passendes Angebot bestätigt', rank:5, description:'Kein passendes buchbares Angebot bestätigt.'}
};
const asNumber = value => typeof value === 'number' && Number.isFinite(value) ? value : null;
const text = value => value == null ? '' : String(value);
const COUNTRY_NAMES = {
  Romania:'Rumänien', Spain:'Spanien', Greece:'Griechenland', Albania:'Albanien', Cyprus:'Zypern', Croatia:'Kroatien',
  Malta:'Malta', Montenegro:'Montenegro', Italy:'Italien', France:'Frankreich', Portugal:'Portugal', Slovenia:'Slowenien',
  'Sri Lanka':'Sri Lanka', Thailand:'Thailand', Vietnam:'Vietnam', Indonesia:'Indonesien', Maldives:'Malediven', Malaysia:'Malaysia',
  'United Arab Emirates':'Vereinigte Arabische Emirate', Oman:'Oman', Qatar:'Katar', 'Dominican Republic':'Dominikanische Republik',
  Mexico:'Mexiko', 'Costa Rica':'Costa Rica', Georgia:'Georgien', Cuba:'Kuba', Bahrain:'Bahrain', Jordan:'Jordanien', 'Bosnia and Herzegovina':'Bosnien und Herzegowina', Jamaica:'Jamaika', Barbados:'Barbados', 'Curaçao':'Curaçao', Bahamas:'Bahamas', Aruba:'Aruba', 'United States':'USA', 'Caribbean Netherlands':'Karibische Niederlande'
};
const EVIDENCE_EN = {package:'Four-person package',estimate:'Independent estimate','one-room':'One-room quote',floor:'Country price floor','near-miss':'Near miss · not qualifying',screened:'Screened / no confirmed quote'};
export const countryName = value => Object.hasOwn(COUNTRY_NAMES,text(value))?COUNTRY_NAMES[text(value)]:text(value);
export function resortName(value){
  return text(value).replace(/\(representative\)/gi,'(beispielhaft)').replace(/\bCrete\b/g,'Kreta').replace(/\bRhodes\b/g,'Rhodos')
    .replace(/\bCorfu\b/g,'Korfu').replace(/\bEvia\b/g,'Euböa').replace(/\bSicily\b/g,'Sizilien').replace(/\bCalabria\b/g,'Kalabrien')
    .replace(/^Nice(?=\s|$)/,'Nizza').replace(/\bsouthwest\b/g,'Südwesten').replace(/\beast\b/g,'Osten');
}
export function hotelName(value){
  return text(value).replace(/^Regional advertised price floor$/,'Beworbener regionaler Mindestpreis').replace(/^No qualifying quote found$/,'Kein passendes Angebot gefunden')
    .replace(/economy double/gi,'Economy-Doppelzimmer').replace(/AI light/gi,'All Inclusive Light');
}
const decimal = new Intl.NumberFormat('de-AT',{maximumFractionDigits:2});
export const temperatureLabel = value => asNumber(value)===null?'Nicht geprüft':decimal.format(value)+' °C';
export function localizedNumbers(value){
  return text(value).replace(/\d+(?:,\d{3})*(?:\.\d+)?/g,n=>n.replace(/,/g,'\u0000').replace(/\./g,',').replace(/\u0000/g,'.'));
}
export function ratingLabel(value){
  return localizedNumbers(value).replace(/Not verified/gi,'Nicht bestätigt');
}
const BEACH_TRANSLATIONS={
  '10 m, pebble beach across street':'10 m, Kiesstrand auf der anderen Straßenseite', '300 m, public sandy beach, hilly':'300 m, öffentlicher Sandstrand, hügelig', '150–600 m, public sand/pebble':'150–600 m, öffentlicher Sand-/Kiesstrand', '110–150 m, private beach':'110–150 m, Privatstrand', '1–2 km, free shuttle':'1–2 km, kostenloser Shuttle', '650 m, private beach':'650 m, Privatstrand',
  'Not verified':'Nicht bestätigt','Beachfront':'Direkt am Strand','600 m–1.1 km uphill':'600 m–1,1 km bergauf',
  '20 m, private beach':'20 m, Privatstrand','30 m, private beach':'30 m, Privatstrand','100 m, private beach':'100 m, Privatstrand','1,700 m, free shuttle':'1.700 m, kostenloser Shuttle',
  '400 m; private beach 800 m':'400 m; Privatstrand 800 m','1.8 km, free shuttle':'1,8 km, kostenloser Shuttle',
  '0 m, private sandy beach':'0 m, privater Sandstrand','25 m; private sandy beach':'25 m; privater Sandstrand',
  '60–200 m; private section':'60–200 m; privater Strandabschnitt','250–300 m public; ~600 m private, shuttle':'250–300 m öffentlicher Strand; ca. 600 m Privatstrand, Shuttle',
  '50 m / 2–3 min walk':'50 m / 2–3 Gehminuten','100–200 m, public pebble/sand':'100–200 m, öffentlicher Kies-/Sandstrand',
  'Public beach ~3 min; hotel beach poor swimming reviews':'Öffentlicher Strand ca. 3 Gehminuten; Hotelstrand mit schlechten Bewertungen zum Baden'
};
export function beachLabel(value){
  const source=text(value);
  if(Object.hasOwn(BEACH_TRANSLATIONS,source))return BEACH_TRANSLATIONS[source];
  return source&&!/^[\d\s.,–-]+(?:m|km)$/.test(source)?'Original: '+source:localizedNumbers(source);
}
export function noteLabel(value,dictionary={}){
  const source=text(value);
  return source?(Object.hasOwn(dictionary,source)&&typeof dictionary[source]==='string'?dictionary[source]:'Originalhinweis (nicht übersetzt): '+source):'';
}
function localizeOffer(o,dictionary){
  return {country:countryName(o.country),resort:resortName(o.resort),hotel:hotelName(o.hotel),rating:ratingLabel(o.rating),beach:beachLabel(o.beach),notes:noteLabel(o.notes,dictionary)};
}
const norm = value => text(value).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const isCountryEvidence = o => ['floor','screened'].includes(o.status);
const rank = status => EVIDENCE[status]?.rank ?? 99;
const currency = new Intl.NumberFormat('de-AT',{style:'currency',currency:'EUR',maximumFractionDigits:2});
export const money = value => asNumber(value) == null ? 'Kein Preis' : currency.format(value);
function countryOf(offer,countries){return countries.find(c=>norm(c.slug)===norm(offer.slug) || norm(c.country)===norm(offer.country));}
function allWords(query,haystack){return norm(query).split(/\s+/).filter(Boolean).every(token=>norm(haystack).includes(token));}
function compareNumber(a,b,descending=false){
  if(a===null)return b===null?0:1;
  if(b===null)return -1;
  return descending?b-a:a-b;
}
export function normalizeData(data,dictionary={}){
  if(!data || !Array.isArray(data.offers) || !Array.isArray(data.countries))throw new Error('Die Recherchedaten haben ein unerwartetes Format.');
  return {updated:text(data.updated),offers:data.offers.filter(o=>o&&typeof o==='object').map((o,index)=>({...o,id:'offer-'+index,de:localizeOffer(o,dictionary)})),countries:data.countries.filter(c=>c&&typeof c==='object').map(c=>({...c,de:{country:countryName(c.country),notes:noteLabel(c.notes,dictionary)}}))};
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
    return allWords(filters.query,[o.country,o.hotel,o.resort,o.rating,o.beach,o.notes,o.status,EVIDENCE_EN[o.status],EVIDENCE[o.status]?.label,...Object.values(o.de||{})].map(text).join(' '));
  });
  const sort=filters.sort||'price';
  const tie=(a,b)=>countryName(a.country).localeCompare(countryName(b.country),'de-AT')||hotelName(a.hotel).localeCompare(hotelName(b.hotel),'de-AT');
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
const dateFormat = new Intl.DateTimeFormat('de-AT',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'});
export function dateLabel(date){
  const d=new Date(text(date)+'T00:00:00Z');
  return /^\d{4}-\d{2}-\d{2}$/.test(text(date)) && !Number.isNaN(d.getTime()) ? dateFormat.format(d) : text(date);
}
function dates(o){return o.start&&o.end?dateLabel(o.start)+' – '+dateLabel(o.end):o.start?dateLabel(o.start):'Reisedaten nicht bestätigt';}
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
  const li=element('li');append(li,element('span','',label),element('strong','',value||'Nicht geprüft'));return li;
}
function badge(status){const b=element('span','badge '+(EVIDENCE[status]?status:'screened'),EVIDENCE[status]?.label||'Sonstiger Hinweis');b.title=EVIDENCE[status]?.description||'Vor der Buchung die Hinweise prüfen';return b;}
function researchLink(o){return link('Länderbericht (EN) ↗',slugPath(o.slug),'',true);}
function richNotes(value){
  const p=element('p');const content=text(value);let offset=0;
  for(const match of content.matchAll(/\[([^\]\n]+)\]\((https?:\/\/[^\s)]+)\)/g)){
    p.append(document.createTextNode(content.slice(offset,match.index)));const a=link(match[1]+' ↗',validLink(match[2]),'',true);p.append(a||document.createTextNode(match[0]));offset=match.index+match[0].length;
  }
  p.append(document.createTextNode(content.slice(offset)));return p;
}
function priceLabel(o){if(asNumber(o.price)===null)return 'Preis unbestätigt';if(o.status==='package')return 'pro Paar · Pauschalpreis';if(o.status==='estimate')return 'pro Paar · geschätzt';if(o.status==='one-room')return 'pro Paar · ein DZ geprüft';return 'pro Paar · Richtpreis';}
function detailText(o){return [EVIDENCE[o.status]?.description,(o.de?.notes??noteLabel(o.notes))].filter(Boolean).join('\n\n');}
function renderOffer(o,locate){
  const article=element('article','offer');article.id=o.id;
  const name=element('div','offer-name');append(name,element('h3','',o.de.hotel||o.de.resort||o.de.country),element('span','place',[o.de.resort,o.de.country].filter(Boolean).join(', ')));
  const price=element('div','price',money(o.price));append(price,element('small','',priceLabel(o)));
  const header=element('div','offer-top');append(header,name,price);
  const meta=element('div','offer-meta');append(meta,badge(o.status),element('span','',dates(o)));
  if(asNumber(o.groupPrice)!==null)append(meta,element('span','',(o.status==='package'?'Gruppenpreis: ':'Geschätzt für 4: ')+money(o.groupPrice)));
  const list=element('ul','offer-facts');append(list,facts('Meer im August',temperatureLabel(o.seaTemp)),facts('Bewertung',o.de.rating),facts('Strand',o.de.beach),facts('Reisende',o.status==='package'?'4 Erwachsene':o.status==='one-room'?'Nur ein Doppelzimmer geprüft':'2 Zimmer prüfen'));
  const actions=element('div','offer-actions');
  append(actions,link('Angebot / Quelle ↗',validLink(o.url),'primary',true),researchLink(o));
  if(mapGroups([o]).length)append(actions,button('Auf Karte zeigen',()=>locate(o.id)));
  const disclosure=element('details');append(disclosure,element('summary','','Recherchehinweise'),richNotes(detailText(o)));
  append(article,header,meta,list,actions,disclosure);return article;
}
function renderEvidence(o){
  const row=element('article','evidence-item'),left=element('div');
  append(left,element('h3','',[o.de.country,o.de.hotel||o.de.resort].filter(Boolean).filter((v,i,a)=>a.indexOf(v)===i).join(' · ')),badge(o.status),element('small','',dates(o)));
  const details=element('details');append(details,element('summary','','Details und Quellen'),richNotes(detailText(o)),researchLink(o),link(' Quelle ↗',validLink(o.url),'',true));append(left,details);
  const price=element('div','evidence-price',money(o.price));if(asNumber(o.price)!==null)append(price,element('small','','Richtpreis/Paar'));append(row,left,price);return row;
}
function countryCard(c){
  const details=element('details','country-card');
  const summary=element('summary','',c.de.country);append(summary,element('small','',c.eu?'EU':'Außerhalb EU'));
  const body=element('div','country-info');
  if(Array.isArray(c.sea)&&c.sea.length){
    const list=element('ul');for(const s of c.sea){if(!s)continue;const item=element('li','',resortName(s.resort)+': '+temperatureLabel(s.temp)+' ');append(item,link('Quelle ↗',validLink(s.url),'',true));append(list,item);}
    append(body,list);
  }
  if(c.notes)append(body,richNotes(c.de.notes));
  append(body,link('Vollständiger Länderbericht (EN) ↗',slugPath(c.slug),'',true));append(details,summary,body);return details;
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
    append(node,element('h3','',g.offers[0].de.resort||g.offers[0].de.country));
    for(const o of g.offers){const item=element('li');const name=[o.de.hotel||o.de.country,money(o.price),EVIDENCE[o.status]?.label].filter(Boolean).join(' · ');
      if(!isCountryEvidence(o)){append(item,button(name,()=>selectCard(o.id,true)));}else{append(item,link(name,slugPath(o.slug),'',true)||element('span','',name));}
      append(list,item);
    }
    append(node,list,element('small','','Ungefährer Ort oder beispielhafte Küstenlage'));return node;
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
    $('map-count').textContent=groups.length+' '+(groups.length===1?'Ort':'Orte')+' auf der Karte';
    if(!state.map)return;
    state.layer.clearLayers();state.markers.clear();
    for(const g of groups){
      const style=mapEvidenceStyle(g.offers);
      const numbers=g.offers.map(o=>asNumber(o.price)).filter(v=>v!==null);
      const label=g.offers.length>1?g.offers.length+' Einträge':numbers.length?Math.round(numbers[0]).toLocaleString('de-AT')+' €':'Info';
      const root=element('span','marker-label '+style,label),icon=window.L.divIcon({className:'marker-icon',html:root.outerHTML,iconSize:[76,32],iconAnchor:[38,16],popupAnchor:[0,-15]});
      const marker=window.L.marker([g.lat,g.lon],{icon,title:[g.offers[0].de.resort||g.offers[0].de.country,label].join(' · '),alt:g.offers[0].de.resort||g.offers[0].de.country}).bindPopup(markerPopup(g)).addTo(state.layer);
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
      state.map=window.L.map('map',{scrollWheelZoom:false,zoomControl:false}).setView([42,16],4);
      window.L.control.zoom({zoomInTitle:'Vergrößern',zoomOutTitle:'Verkleinern'}).addTo(state.map);
      state.map.on('popupopen',event=>{const close=event.popup.getElement()?.querySelector('.leaflet-popup-close-button');if(close){close.setAttribute('aria-label','Popup schließen');close.title='Popup schließen';}});
      const tiles=window.L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19,attribution:'&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap-Mitwirkende</a>'}).addTo(state.map);
      tiles.on('tileerror',()=>{$('map-fallback').hidden=false;$('map-fallback').textContent='Einige Kartenkacheln konnten nicht geladen werden. Markierungen und die Angebotsliste bleiben verfügbar.';});
      state.layer=window.L.layerGroup().addTo(state.map);
    }catch{$('map').hidden=true;$('map-fallback').hidden=false;$('fit').disabled=true;state.map=null;}
  }
  function render(){
    if(!state.ready)return;
    const f=filters();
    state.visible=selectOffers(state.data,f);
    if(!state.visible.some(o=>o.id===state.selected))state.selected=null;
    const offers=state.visible.filter(o=>!isCountryEvidence(o)),evidence=state.visible.filter(isCountryEvidence);
    $('count').textContent=offers.length+' '+(offers.length===1?'Urlaubsangebot':'Urlaubsangebote')+' · '+evidence.length+' '+(evidence.length===1?'Länderhinweis':'Länderhinweise');
    $('offers').replaceChildren();$('offers').setAttribute('aria-busy','false');
    for(const o of offers)append($('offers'),renderOffer(o,locate));
    if(!offers.length){
      const empty=element('div','empty','Keine Urlaubsangebote entsprechen diesen Filtern. Erhöhe das Budget oder wähle eine andere Angebotsart.');append(empty,button('Alle Filter zurücksetzen',reset));append($('offers'),empty);
    }
    $('evidence').replaceChildren(...evidence.map(renderEvidence));
    if(!evidence.length)append($('evidence'),element('p','muted','Keine Länderhinweise entsprechen diesen Filtern.'));
    $('countries').replaceChildren(...[...state.data.countries].sort((a,b)=>countryName(a.country).localeCompare(countryName(b.country),'de-AT')).map(countryCard));
    drawMap();if(state.selected)selectCard(state.selected);
  }
  $('fit').addEventListener('click',fitMap);$('reset').addEventListener('click',reset);
  controls.forEach(id=>$(id).addEventListener(id==='query'?'input':'change',()=>{
    if(id==='verified' && $('verified').checked)$('status').value='';
    if(id==='status' && $('status').value && $('status').value!=='package')$('verified').checked=false;
    render();
  }));
  function fail(error){
    $('error').hidden=false;$('error').replaceChildren(element('p','','Die Recherchedaten konnten nicht geladen werden. '+error.message+' Öffne das GitHub-Repository für die Länderberichte oder versuche es erneut.'));
    append($('error'),button('Erneut laden',load),element('p','', ' '),link('Recherche auf GitHub öffnen ↗','https://github.com/Persie0/pauschalreise','',true));
    $('offers').replaceChildren();$('offers').setAttribute('aria-busy','false');$('count').textContent='Recherche nicht verfügbar';$('updated').textContent='Recherche nicht verfügbar';
  }
  async function load(){
    $('error').hidden=true;$('offers').setAttribute('aria-busy','true');
    try{
      const [response,dictionary]=await Promise.all([
        fetch('./data/offers.json',{cache:'no-cache'}),
        fetch('./locales/de.json',{cache:'no-cache'}).then(r=>r.ok?r.json():{}).catch(()=>({}))
      ]);
      if(!response.ok)throw new Error('HTTP '+response.status+'.');
      state.data=normalizeData(await response.json(),dictionary?.notes||{});
      const keep=$('country').value;$('country').replaceChildren(new Option('Alle Länder',''));
      for(const c of [...state.data.countries].sort((a,b)=>countryName(a.country).localeCompare(countryName(b.country),'de-AT')))if(c.slug&&c.country)$('country').add(new Option(c.de.country,c.slug));
      if([...$('country').options].some(o=>o.value===keep))$('country').value=keep;
      $('updated').textContent=state.data.updated?'Recherche vom '+dateLabel(state.data.updated):'Recherchestand';
      state.ready=true;render();
    }catch(e){fail(e);}
  }
  initMap();load();
}
if(typeof document!=='undefined')init();
