#!/usr/bin/env node
// serp-presence.mjs — for each query: fetches the first results page (Naver or Bing) and prints how often our domain appears and which other domains appear most. A count of mentions on the page, not a rank.
// usage: node scripts/serp-presence.mjs naver|bing <our domain> <query> [...]      (bing: env SERP_MKT=en-US | ja-JP | zh-TW)
const [, , engine, ours, ...qs] = process.argv;
const ua = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36';
const skip = /naver\.(com|net)|pstatic\.net|bing\.com|microsoft\.com|msn\.com|w3\.org|schema\.org|live\.com|bing\.net|gstatic|google\.com|navercorp/;
for (const q of qs) {
  try {
    const mkt = process.env.SERP_MKT || 'en-US';
    const url = engine === 'naver' ? 'https://search.naver.com/search.naver?query=' + encodeURIComponent(q) : 'https://www.bing.com/search?q=' + encodeURIComponent(q) + '&setmkt=' + mkt + '&setlang=' + mkt.slice(0, 2) + '&cc=' + mkt.slice(3);
    const h = await (await fetch(url, { headers: { 'user-agent': ua, 'accept-language': engine === 'naver' ? 'ko-KR,ko' : mkt + ',' + mkt.slice(0, 2) } })).text();
    const hosts = (h.match(/https?:\/\/[a-z0-9.-]+\.[a-z]{2,}/gi) || []).map((u) => u.replace(/^https?:\/\/(www\.|m\.)?/, '').toLowerCase());
    const mine = hosts.filter((x) => x.endsWith(ours)).length;
    const cnt = new Map(); for (const x of hosts) { if (skip.test(x) && !/blog\.naver|cafe\.naver|post\.naver|kin\.naver|in\.naver/.test(x)) continue; cnt.set(x, (cnt.get(x) || 0) + 1); }
    const top = [...cnt.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([d, n]) => d + ' ' + n).join(' · ');
    console.log(q + ' | ours ' + mine + ' | bytes ' + h.length + ' | ' + top);
  } catch (e) { console.log(q + ' | ERR ' + String(e.message).slice(0, 60)); }
  await new Promise((r) => setTimeout(r, 900));
}
