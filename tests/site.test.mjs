import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const source=await readFile(new URL('../site.js',import.meta.url),'utf8');
const {normalizeData,selectOffers,mapGroups,mapEvidenceStyle,countryName,resortName,hotelName,ratingLabel,beachLabel,noteLabel,temperatureLabel,money,dateLabel}=await import('data:text/javascript;base64,'+Buffer.from(source).toString('base64'));
const data=normalizeData({updated:'2026-12-25',countries:[{country:'Spain',slug:'spain',eu:true},{country:'Albania',slug:'albania',eu:false}],offers:[
{country:'Spain',slug:'spain',hotel:'Café Hotel',resort:'Lloret',status:'package',price:2800,seaTemp:25.6,lat:41.7,lon:2.84},
{country:'Spain',slug:'spain',hotel:'Palm',resort:'Lloret',status:'estimate',price:2000,seaTemp:25.6,lat:41.7,lon:2.84},
{country:'Albania',slug:'albania',hotel:'Beach',resort:'Durrës',status:'one-room',price:1700,seaTemp:26.3,lat:41.3,lon:19.4},
{country:'Albania',slug:'albania',status:'floor',price:1300,seaTemp:null,lat:null,lon:null},
{country:'Spain',slug:'spain',status:'screened',price:null,seaTemp:null,lat:0,lon:null}
]});
const filter=f=>selectOffers(data,{query:'',sort:'price',...f}).map(o=>o.id);
test('default shows all research, priced first',()=>assert.deepEqual(filter({}),['offer-3','offer-2','offer-1','offer-0','offer-4']));
test('budget excludes unpriced and over-budget',()=>assert.deepEqual(filter({price:'2100'}),['offer-3','offer-2','offer-1']));
test('EU filter uses country metadata',()=>assert.deepEqual(filter({eu:true}),['offer-1','offer-0','offer-4']));
test('country and combined warm-water / budget filters',()=>assert.deepEqual(filter({country:'spain',temperature:'25',price:'2500'}),['offer-1']));
test('search accepts accent-free words and multi-token queries',()=>assert.deepEqual(filter({query:'cafe spain'}),['offer-0']));
test('verified filter accepts package only',()=>assert.deepEqual(filter({verified:true}),['offer-0']));
test('status filter preserves country price floors and screened data',()=>assert.deepEqual(filter({status:'screened'}),['offer-4']));
test('warmest sea first excludes no records, leaves unknown last',()=>assert.deepEqual(filter({sort:'sea'}),['offer-2','offer-1','offer-0','offer-3','offer-4']));
test('group approximate coincident resort pins, skip null coordinates',()=>{const groups=mapGroups(data.offers);assert.equal(groups.length,2);assert.equal(groups[0].offers.length,2);assert.equal(groups[1].offers.length,1);});
test('invalid data is reported',()=>assert.throws(()=>normalizeData({offers:[]}),/unerwartetes Format/));

test('map styling marks single-room and mixed-evidence pins as limited',()=>{assert.equal(mapEvidenceStyle([{status:'one-room'}]),'limited');assert.equal(mapEvidenceStyle([{status:'package'},{status:'near-miss'}]),'limited');assert.equal(mapEvidenceStyle([{status:'package'},{status:'package'}]),'package');assert.equal(mapEvidenceStyle([{status:'estimate'}]),'estimate');});

test('Leaflet CSS and JS use the official 1.9.4 integrity pins',async()=>{const html=await readFile(new URL('../index.html',import.meta.url),'utf8');assert.ok(html.includes('sha256-p4NxAoJBhIIN+hmNHrzRCf9tD/miZyoHS5obTRR9BMY='));assert.ok(html.includes('sha256-20nQCchB9co0qIjJZRGuk2/Z9VM+kNiyxNV1lvTlZBo='));});

test('German search includes localized and original country names',()=>{assert.deepEqual(filter({query:'spanien'}),filter({query:'spain'}));assert.deepEqual(filter({query:'Albanien'}),filter({query:'Albania'}));});
test('German evidence labels can be searched without changing evidence filters',()=>assert.deepEqual(filter({query:'Pauschalreise für 4 Personen'}),['offer-0']));
test('country and resort display labels localize while preserving hotel names',()=>{assert.equal(countryName('Greece'),'Griechenland');assert.equal(resortName('Theologos, Rhodes'),'Theologos, Rhodos');assert.equal(hotelName('Nirvana Beach'),'Nirvana Beach');});
test('Austrian German numeric and date formatting',()=>{assert.equal(ratingLabel('8.6/10 (1,245+)'),'8,6/10 (1.245+)');assert.equal(beachLabel('1.8 km, free shuttle'),'1,8 km, kostenloser Shuttle');assert.equal(temperatureLabel(25.6),'25,6 °C');assert.match(money(2181.48),/2\.181,48/);assert.match(dateLabel('2027-08-16'),/16\. Aug\. 2027/);});
test('updated or unknown notes use clearly marked original text, not stale translations',()=>{assert.equal(noteLabel('Original text',{'Original text':'Übersetzung'}),'Übersetzung');assert.equal(noteLabel('Changed source',{'Original text':'Übersetzung'}),'Originalhinweis (nicht übersetzt): Changed source');});
test('German locale dictionary preserves all source URLs',async()=>{const locale=JSON.parse(await readFile(new URL('../locales/de.json',import.meta.url),'utf8'));const urls=s=>[...s.matchAll(/\]\((https?:\/\/[^\s)]+)\)/g)].map(m=>m[1]).sort();for(const [source,translation] of Object.entries(locale.notes)){assert.deepEqual(urls(translation),urls(source),source);}});
