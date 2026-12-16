// canlidoviz.com (Döviz.App) serbest piyasa alış/satış kurlarını okuyup rates.json yazar.
// Yalnızca herkese açık kurlar; kullanıcı verisi yok.
import fs from 'node:fs';
const UA = { 'user-agent': 'Mozilla/5.0 (varlik-defteri kur okuyucu)' };
const num = x => { x = String(x); x = x.includes('.') && x.includes(',') ? x.replace(/\./g, '').replace(',', '.') : x.replace(',', '.'); return parseFloat(x); };
async function page(path) {
  const r = await fetch('https://canlidoviz.com' + path, { headers: UA });
  if (!r.ok) throw new Error(path + ' HTTP ' + r.status);
  return (await r.text()).replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');
}
const NUM = '([0-9]+(?:[.,][0-9]+)*)';
async function get(path) {
  const txt = await page(path);
  const m = txt.match(new RegExp('Serbest Piyasa[^0-9]{0,40}?al[ıi]ş fiyat[ıi][^0-9]{0,30}' + NUM + '\\s*TL[^0-9]{0,40}sat[ıi]ş fiyat[ıi][^0-9]{0,20}' + NUM, 'i'));
  if (!m) throw new Error(path + ': serbest piyasa cümlesi bulunamadı: ' + txt.slice(0, 200));
  return [num(m[1]), num(m[2])];
}
const [usd, usdSell] = await get('/doviz-kurlari/dolar');
const [eur, eurSell] = await get('/doviz-kurlari/euro');
const [gold, goldSell] = await get('/altin-fiyatlari/gram-altin');
if (!(usd > 1 && usd < 1000 && eur > 1 && eur < 1000 && eur > usd * 0.5 && gold > 100 && gold < 200000)) {
  console.error('Mantık denetimi başarısız', { usd, eur, gold });
  process.exit(1);
}
const out = { usd, eur, gold, usdSell, eurSell, goldSell, source: 'Döviz.App (canlidoviz.com) serbest piyasa', pageUpdatedAt: null, fetchedAt: new Date().toISOString() };
fs.writeFileSync('rates.json', JSON.stringify(out, null, 1) + '\n');
console.log(out);
