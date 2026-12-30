import test from 'node:test';
import assert from 'node:assert/strict';
import { buildCatalogIndex, matchCatalog, catalogResultsUrl, readCatalogFilters, catalogQueryTerms } from '../src/lib/catalogSearch.ts';
import { parseAdvisorLookup, rankAdvisorLookup, advisorLookupMessage, isCatalogueFollowUp } from '../src/lib/advisorCatalogLookup.ts';

// Synthetic fixtures only: model-like names, prices and stock intentionally not a live catalog snapshot.
function p(id, name, { brand = 'SONOFF', price = 777, stock = 3, category = 'smart-switches', protocol = 'Wi-Fi', description = '' } = {}) {
  return { id, name, slug: id, brand, price, stock, category_id: category, category: { slug: category, name: category }, protocol, description };
}
const products = [
  p('relay-r4m', 'SONOFF MINI-R4M Matter Relay', {protocol:'Matter'}),
  p('relay-r4', 'SONOFF MINIR4 Wi-Fi Relay'),
  p('relay-r4m-spaced', 'MINI R4 M Matter Switch', {protocol:'Matter'}),
  p('snzb-04p', 'SONOFF SNZB-04P Zigbee Door Window Sensor', {category:'smart-sensors',protocol:'Zigbee'}),
  p('lock', 'Aqara Fingerprint Smart Door Lock', {brand:'Aqara',price:3333,category:'smart-locks'}),
  p('lock-oos', 'Aqara Smart Door Lock D100', {brand:'Aqara',price:2222,stock:0,category:'smart-locks'}),
  p('cam-b1p', 'SONOFF CAM-B1P Outdoor Camera', {category:'cameras'}),
  p('ezviz-c6', 'EZVIZ C6 Indoor Security Camera', {brand:'EZVIZ',category:'cameras',price:1888}),
  p('curtains', 'Tuya Smart Curtain Motor', {brand:'Tuya',category:'curtains-blinds'}),
  p('unrelated', 'Aqara Zigbee Hub', {brand:'Aqara',category:'smart-hubs',description:'Compatible with smart locks and cameras, SONOFF and MINIR4M'}),
];
const index = buildCatalogIndex(products);
const hits = (q, filters) => matchCatalog(index, q, filters).matches.map(h => h.product.id);

test('model separators and case match, exact is ranked above typo', () => {
  assert.equal(hits('SONOFF MINIR4M')[0], 'relay-r4m');
  assert.equal(hits('sonoff mini-r4-m')[0], 'relay-r4m');
  assert.equal(hits('CAMB1P')[0], 'cam-b1p');
  assert.ok(hits('SNZB 04P').includes('snzb-04p'));
  assert.ok(hits('mini-r4m').includes('relay-r4m-spaced'));
  assert.ok(!hits('MINIR4M').includes('unrelated'));
});
test('Arabic/Egyptian synonyms, brand transliterations and Arabic prefix/diacritics', () => {
  assert.equal(hits('سونوف حساس باب زيجبي')[0], 'snzb-04p');
  assert.equal(hits('سونوف ميني ار ٤ ام')[0], 'relay-r4m');
  assert.equal(hits('قُفل بالبصمة أكارا')[0], 'lock');
  assert.equal(hits('كاميرات ايزفيز')[0], 'ezviz-c6');
  assert.equal(hits('الستاير')[0], 'curtains');
  assert.equal(hits('كاميرا خارجية')[0], 'cam-b1p');
  assert.equal(hits('الستائر')[0], 'curtains');
});
test('typos and transposition are tolerated without unrelated description-model matches', () => {
  assert.ok(['relay-r4m', 'relay-r4m-spaced'].includes(hits('sonof minir4m')[0]));
  assert.equal(hits('camrea ezviz')[0], 'ezviz-c6');
  assert.ok(hits('minir4z').includes('relay-r4m'));
  assert.deepEqual(hits('zzzz9999'), []);
});
test('category, brand, min/max price combine, stock preserved and no fabricated products', () => {
  assert.deepEqual(hits('camera', {category:'cameras',brand:'EZVIZ',minPrice:1000,maxPrice:2000}), ['ezviz-c6']);
  assert.deepEqual(hits('قفل', {brand:'Aqara',maxPrice:3000}), ['lock-oos']);
  assert.deepEqual(hits('camera', {category:'smart-locks'}), []);
});
test('hero route encodes bilingual query and exact filter values', () => {
  const url = catalogResultsUrl('كاميرا EZVIZ', {category:'cameras',brand:'EZVIZ',minPrice:1200,maxPrice:3000});
  const params = new URL(url, 'https://example.invalid').searchParams;
  assert.equal(params.get('q'), 'كاميرا EZVIZ');
  assert.deepEqual(readCatalogFilters(params), {category:'cameras',brand:'EZVIZ',minPrice:1200,maxPrice:3000});
});
test('advisor strips conversational text and Arabic budget digits; exact results include stock status', () => {
  const request = parseAdvisorLookup('هل عندكم قفل ذكي أقل من ٣٠٠٠ جنيه؟');
  assert.equal(request.filters.maxPrice, 3000);
  assert.equal(parseAdvisorLookup('smart lock under 3k EGP').filters.maxPrice, 3000);
  assert.equal(parseAdvisorLookup('قفل ذكي أقل من ٣ آلاف جنيه').filters.maxPrice, 3000);
  assert.equal(parseAdvisorLookup('smart lock above 2000 EGP').filters.minPrice, 2000);
  assert.ok(isCatalogueFollowUp('وبكام؟'));
  const hit = rankAdvisorLookup(products, request);
  assert.equal(hit.kind, 'exact');
  assert.deepEqual(hit.products.map(p => p.id), ['lock-oos']);
  assert.equal(hit.products[0].stock, 0);
  const english = rankAdvisorLookup(products, parseAdvisorLookup('Do you have SONOFF Mini R4M?'));
  assert.equal(english.kind,'exact');
  assert.equal(english.products[0].id,'relay-r4m');
});
test('advisor explicitly labels closest, outside-budget and real no-match', () => {
  const near = rankAdvisorLookup(products, parseAdvisorLookup('MINIR4Z price'));
  assert.equal(near.kind, 'closest');
  assert.ok(near.products.length > 0);
  const budget = rankAdvisorLookup(products, parseAdvisorLookup('Aqara smart lock under 1000 EGP'));
  assert.equal(budget.kind, 'budget');
  assert.equal(budget.products[0].id, 'lock-oos');
  const none = rankAdvisorLookup(products, parseAdvisorLookup('Do you have XYZ99999?'));
  assert.equal(none.kind, 'none');
  assert.deepEqual(none.products, []);
  assert.match(advisorLookupMessage('closest', false), /exact match/);
  assert.match(advisorLookupMessage('none', true), /ملقتش/);
});
test('whole-home, educational and policy questions retain existing advisor behavior', () => {
  for (const query of ['How do I install a switch?', 'ما الفرق بين Zigbee و Matter؟', 'I want a bundle for 3 bedrooms', 'مرحبا', 'طرق الدفع', 'I want to control my lights remotely']) {
    assert.equal(parseAdvisorLookup(query), null, query);
  }
});
test('index and query handle 1500 products, not a 1000-row slice', () => {
  const dataset = Array.from({length:1499}, (_, i) => p('fixture-' + i, 'Generic Device ' + i, {category:'accessories'}));
  dataset.push(p('last', 'Unique SONOFF SNZB-06P Presence Sensor', {category:'smart-sensors'}));
  const result = matchCatalog(buildCatalogIndex(dataset), 'SNZB06P');
  assert.equal(result.matches[0].product.id, 'last');
});
