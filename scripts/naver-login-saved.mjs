#!/usr/bin/env node
// naver-login-saved.mjs — sign in to Naver with an account saved in Chrome (boss, 2026-11-29: "parkintaek으로 자동로그인해서 봐").
// Opens the login page, clears both boxes, opens Chrome's own saved-account list on the id box and walks it with the arrow keys
// until Chrome fills the wanted id together with its password. Only then presses 로그인. The password is never typed or read
// (only whether the box is filled). A captcha or a list without the wanted id stops it without pressing anything.
// usage: node scripts/naver-login-saved.mjs <naver id> <return url> [--logout-first]
import fs from 'node:fs';
import { createRequire } from 'node:module';
const require = createRequire('file:///C:/Users/User/Documents/GitHub/klifemap/package.json');
const puppeteer = require('puppeteer-core');
const [, , want, back] = process.argv;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const b = await puppeteer.connect({ browserURL: 'http://127.0.0.1:9222', defaultViewport: null, protocolTimeout: 120000 });
const page = await b.newPage();
try {
  await page.setViewport({ width: 1200, height: 900 });
  await page.bringToFront();
  if (process.argv.includes('--logout-first')) { await page.goto('https://nid.naver.com/nidlogin.logout?returl=https://www.naver.com/', { waitUntil: 'domcontentloaded', timeout: 60000 }); await wait(3000); }
  await page.goto('https://nid.naver.com/nidlogin.login?url=' + encodeURIComponent(back), { waitUntil: 'domcontentloaded', timeout: 60000 });
  await wait(5000);
  const state = () => page.evaluate(() => { const id = document.querySelector('#id'), pw = document.querySelector('#pw'); return { at: location.href.slice(0, 70), id: id ? id.value : null, pwFilled: pw ? pw.value.length > 0 : null, captcha: [...document.querySelectorAll('[id*=captcha]')].some((e) => e.getBoundingClientRect().height > 0) }; });
  let s = await state();
  console.log('login page: ' + JSON.stringify(s));
  if (s.id === null) { console.log('no login form: already signed in or redirected'); }
  else {
    const clear = async (sel) => { await page.click(sel); await page.keyboard.down('Control'); await page.keyboard.press('KeyA'); await page.keyboard.up('Control'); await page.keyboard.press('Backspace'); };
    let ok = false;
    for (let k = 1; k <= 5 && !ok; k++) {
      await clear('#pw'); await clear('#id'); await wait(400);
      await page.click('#id'); await wait(1200);
      for (let i = 0; i < k; i++) { await page.keyboard.press('ArrowDown'); await wait(250); }
      await page.keyboard.press('Enter'); await wait(1800);
      s = await state();
      console.log('list entry ' + k + ': id=' + s.id + ' pwFilled=' + s.pwFilled + (s.at.includes('nidlogin') ? '' : ' (left the login page: ' + s.at + ')'));
      if (s.id === null || !s.at.includes('nidlogin')) break;
      ok = s.id === want && s.pwFilled;
    }
    fs.writeFileSync(process.env.TEMP + '/naver-login-before.png', await page.screenshot());
    if (s.id !== null && s.at.includes('nidlogin')) {
      if (s.captcha) console.log('STOP captcha shown');
      else if (!ok) console.log('STOP the saved-account list did not give ' + want);
      else { await page.click('#loginBtn_row'); await wait(9000); console.log('after login press: ' + page.url().slice(0, 100)); console.log((await page.evaluate(() => document.body.innerText.replace(/\s+/g, ' '))).slice(0, 300)); }
    }
  }
  fs.writeFileSync(process.env.TEMP + '/naver-login-last.png', await page.screenshot());
} finally { await page.close().catch(() => {}); b.disconnect(); }
