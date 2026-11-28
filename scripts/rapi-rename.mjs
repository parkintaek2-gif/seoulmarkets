#!/usr/bin/env node
// rapi-rename.mjs — renames the RapidAPI listing. Studio has no name field, so this uses the same GraphQL endpoint the Studio page uses.
// Step 1 (--learn): records the GraphQL requests the General page makes (endpoint, headers names, operation names) — read-only.
// Step 2 (--rename "<new name>"): sends updateApi with only id and name, then reads the name back.
// usage: node scripts/rapi-rename.mjs --learn | --rename "<new name>"
import { 새탭에서, 자리잡기, 재기 } from './lib/cdp.mjs';
const API = 'api_d6a7e86d-6af3-4ca9-9139-f0c20b2c5148';
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const url = 'https://rapidapi.com/_studio/' + API + '/publish/general';
const ri = process.argv.indexOf('--rename');
const newName = ri > 0 ? process.argv[ri + 1] : '';
await 새탭에서(url, async (c) => {
  await c.보내기('Network.enable', {}, 8000);
  const seen = [];
  c.듣기('Network.requestWillBeSent', (e) => {
    const r = e.request || {};
    if (r.method === 'POST' && /graphql/i.test(r.url || '')) {
      let op = ''; try { const b = JSON.parse(r.postData || '{}'); op = (Array.isArray(b) ? b : [b]).map((x) => x.operationName).join(','); } catch { op = '(unparsed)'; }
      seen.push({ url: r.url, op, headers: r.headers || {} });
    }
  });
  await 자리잡기(c, { 최대: 45000 }); await wait(4000);
  await 재기(c, 'location.reload(); 1', 8000).catch(() => {});
  await wait(12000);
  console.log('graphql requests seen: ' + seen.length);
  const byUrl = new Map(); for (const s of seen) byUrl.set(s.url, (byUrl.get(s.url) || []).concat(s.op));
  for (const [u, ops] of byUrl) console.log('  ' + u + ' :: ' + [...new Set(ops)].join(', ').slice(0, 300));
  if (!seen.length) { console.log('STOP no graphql request seen'); return; }
  const pick = seen.find((s) => /getApi|api/i.test(s.op)) || seen[0];
  const headerNames = Object.keys(pick.headers).filter((h) => !/^(content-length|user-agent|accept-encoding|sec-|referer|origin|accept-language)/i.test(h));
  console.log('headers used: ' + headerNames.join(', '));
  if (!newName) return;
  const extra = {}; for (const h of headerNames) if (!/^(content-type|accept|cookie)$/i.test(h)) extra[h] = pick.headers[h];
  const run = async (query, variables, operationName) => JSON.parse(String(await 재기(c, `(async () => {
    const r = await fetch(${JSON.stringify(pick.url)}, { method: 'POST', credentials: 'include', headers: Object.assign({ 'content-type': 'application/json', accept: 'application/json' }, ${JSON.stringify(extra)}), body: JSON.stringify({ operationName: ${JSON.stringify(operationName)}, query: ${JSON.stringify(query)}, variables: ${JSON.stringify(variables)} }) });
    return JSON.stringify({ status: r.status, text: (await r.text()).slice(0, 700) });
  })()`, 40000)));
  const before = await run('query api($id: ID!) { api(id: $id) { id name slugifiedName } }', { id: API }, 'api');
  console.log('before ' + before.status + ' ' + before.text);
  const res = await run('mutation updateApi($api: ApiUpdateInput!) { updateApi(api: $api) { id name slugifiedName } }', { api: { id: API, name: newName } }, 'updateApi');
  console.log('update ' + res.status + ' ' + res.text);
  const after = await run('query api($id: ID!) { api(id: $id) { id name slugifiedName } }', { id: API }, 'api');
  console.log('after ' + after.status + ' ' + after.text);
});
