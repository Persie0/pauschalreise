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

const cataloguePath = new URL('../data/offers.json', import.meta.url);
const localePath = new URL('../locales/de.json', import.meta.url);
const allowedStatuses = new Set(['package', 'estimate', 'one-room', 'floor', 'near-miss', 'screened']);
const explicitlyNonqualifying = new Set(['near-miss']);
const DAY_MS = 24 * 60 * 60 * 1000;

async function readCatalogue() {
  const catalogue = JSON.parse(await readFile(cataloguePath, 'utf8'));
  assert.ok(Array.isArray(catalogue.offers) && catalogue.offers.length > 0, 'Catalogue must contain offers');
  assert.ok(Array.isArray(catalogue.countries) && catalogue.countries.length > 0, 'Catalogue must contain countries');
  return catalogue;
}

function rowLabel(row) {
  return [row.country, row.hotel, row.resort, row.status].filter(Boolean).join(' | ');
}

function parseCalendarDate(value, label) {
  assert.equal(typeof value, 'string', label + ': date must be a string');
  assert.match(value, /^\d{4}-\d{2}-\d{2}$/, label + ': date must use YYYY-MM-DD');
  const millis = Date.parse(value + 'T00:00:00Z');
  assert.ok(Number.isFinite(millis), label + ': date is not valid');
  assert.equal(new Date(millis).toISOString().slice(0, 10), value, label + ': invalid calendar date');
  return millis;
}

test('actual catalogue has an exact German translation for every nonempty note', async () => {
  const catalogue = await readCatalogue();
  const locale = JSON.parse(await readFile(localePath, 'utf8'));
  assert.ok(locale.notes && typeof locale.notes === 'object' && !Array.isArray(locale.notes), 'German notes dictionary missing');
  for (const row of [...catalogue.offers, ...catalogue.countries]) {
    const source = row.notes;
    if (source == null || typeof source === 'string' && !source.trim()) continue;
    const label = rowLabel(row);
    assert.equal(typeof source, 'string', label + ': notes must be a string');
    assert.ok(Object.hasOwn(locale.notes, source), label + ': exact German note translation missing');
    assert.ok(typeof locale.notes[source] === 'string' && locale.notes[source].trim(), label + ': German note translation empty');
    assert.equal(noteLabel(source, locale.notes), locale.notes[source], label + ': website must use exact translation');
  }
});

test('actual catalogue statuses and country links are valid', async () => {
  const catalogue = await readCatalogue();
  const bySlug = new Map();
  for (const country of catalogue.countries) {
    assert.match(country.slug, /^[a-z0-9][a-z0-9_-]*$/, 'Invalid country slug: ' + country.slug);
    assert.ok(typeof country.country === 'string' && country.country.trim(), 'Missing country name: ' + country.slug);
    assert.ok(!bySlug.has(country.slug), 'Duplicate country slug: ' + country.slug);
    bySlug.set(country.slug, country);
  }
  for (const offer of catalogue.offers) {
    const label = rowLabel(offer);
    assert.ok(allowedStatuses.has(offer.status), label + ': unsupported status');
    assert.ok(bySlug.has(offer.slug), label + ': no linked country for slug ' + offer.slug);
    assert.equal(bySlug.get(offer.slug).country, offer.country, label + ': country name does not match slug');
  }
});

test('dated catalogue entries have 14 nights entirely in August 2027 or explicit near-miss status', async () => {
  const catalogue = await readCatalogue();
  const earliest = parseCalendarDate('2027-08-01', 'August start');
  const latest = parseCalendarDate('2027-08-31', 'August end');
  for (const offer of catalogue.offers) {
    const label = rowLabel(offer);
    const hasStart = offer.start != null, hasEnd = offer.end != null;
    if (!hasStart && !hasEnd) continue;
    // Even nonqualifying leads must preserve real calendar dates when supplied.
    const start = hasStart ? parseCalendarDate(offer.start, label + ' start') : null;
    const end = hasEnd ? parseCalendarDate(offer.end, label + ' end') : null;
    const exactAugust = start != null && end != null && start >= earliest && end <= latest &&
      end - start === 14 * DAY_MS;
    if (offer.status === 'package' || offer.status === 'estimate') {
      assert.ok(exactAugust, label + ': eligible dated offer must be exactly 14 nights within August 2027 (' + offer.start + ' – ' + offer.end + ')');
    } else {
      assert.ok(exactAugust || explicitlyNonqualifying.has(offer.status),
        label + ': dated lead outside the 14-night August rule must be explicitly classified as near-miss (' + offer.start + ' – ' + offer.end + ')');
    }
  }
});

test('new country and beach labels remain searchable in German', async () => { const catalogue=JSON.parse(await readFile(cataloguePath,'utf8')); const locale=JSON.parse(await readFile(localePath,'utf8')); const normalized=normalizeData(catalogue,locale.notes); assert.equal(countryName('Cuba'),'Kuba'); assert.equal(countryName('Jordan'),'Jordanien'); assert.equal(countryName('Bahrain'),'Bahrain'); assert.equal(beachLabel('30 m, private beach'),'30 m, Privatstrand'); assert.equal(beachLabel('1,700 m, free shuttle'),'1.700 m, kostenloser Shuttle'); assert.ok(selectOffers(normalized,{query:'Kuba',sort:'price'}).some(o=>o.slug==='cuba')); });

test('Caribbean destination labels and evidence remain localized', async()=> { const c=await readCatalogue(); const locale=JSON.parse(await readFile(localePath,'utf8')); const n=normalizeData(c,locale.notes); assert.equal(countryName('Jamaica'),'Jamaika'); assert.ok(selectOffers(n,{query:'Jamaika',sort:'price'}).some(o=>o.slug==='jamaica' && o.status==='floor')); });

test('new destinations and beach labels are localized', async()=> { const c=await readCatalogue(); const locale=JSON.parse(await readFile(localePath,'utf8')); const n=normalizeData(c,locale.notes); assert.equal(countryName('United States'),'USA'); assert.equal(countryName('Caribbean Netherlands'),'Karibische Niederlande'); assert.equal(beachLabel('110–150 m, private beach'),'110–150 m, Privatstrand'); assert.ok(selectOffers(n,{query:'Karibische Niederlande',sort:'price'}).some(o=>o.slug==='caribbean-netherlands' && o.status==='floor')); assert.ok(selectOffers(n,{query:'USA',sort:'price'}).some(o=>o.slug==='united-states' && o.status==='floor')); });
