#!/usr/bin/env node
// audit-autocomplete.mjs — re-checks search-suggestion claims: prints what Naver (ko) or Google (en) autocomplete returns for each query today.
// usage: node scripts/audit-autocomplete.mjs naver|google <query> [...]
const [, , engine, ...qs] = process.argv;
for (const q of qs) {
  try {
    let list = [];
    if (engine === 'naver') {
      const j = await (await fetch('https://ac.search.naver.com/nx/ac?q=' + encodeURIComponent(q) + '&con=0&frm=nv&ans=2&r_format=json&r_enc=UTF-8&q_enc=UTF-8&st=100')).json();
      list = ((j.items || [])[0] || []).map((x) => x[0]);
    } else {
      const j = await (await fetch('https://suggestqueries.google.com/complete/search?client=firefox&hl=en&gl=us&q=' + encodeURIComponent(q))).json();
      list = j[1] || [];
    }
    console.log(q + ' | ' + list.length + ' | ' + list.slice(0, 6).join(' · '));
  } catch (e) { console.log(q + ' | ERR ' + String(e.message).slice(0, 60)); }
}
