#!/usr/bin/env node
// zendesk-form-look.mjs — read-only: lists the ticket-form choices on a Zendesk "submit a request" page, and with a form id the fields of that form.
// usage: node scripts/zendesk-form-look.mjs <url>
import { 새탭에서, 자리잡기, 재기 } from './lib/cdp.mjs';
const url = process.argv[2];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
await 새탭에서(url, async (c) => {
  await 자리잡기(c, { 최대: 45000 }); await wait(6000);
  const r = JSON.parse(String(await 재기(c, `(() => JSON.stringify({
    at: location.href,
    selects: [...document.querySelectorAll('select')].map((s) => ({ id: s.id, name: s.name, options: [...s.options].map((o) => o.value + ' = ' + o.textContent.trim()) })),
    fields: [...document.querySelectorAll('form input, form textarea, form select, form [role=combobox], form [contenteditable=true]')].filter((e) => e.type !== 'hidden' || /ticket_form|custom_fields/.test(e.name || '')).map((e) => ({ tag: e.tagName, type: e.type || '', id: e.id, name: e.name || '', label: ((e.id && document.querySelector('label[for="' + e.id + '"]')) || {}).textContent || e.getAttribute('aria-label') || '', val: String(e.value || '').slice(0, 40), req: e.required || e.getAttribute('aria-required') || '' })),
    buttons: [...document.querySelectorAll('form button, form input[type=submit]')].map((b) => (b.textContent || b.value || '').trim()).filter(Boolean),
    captcha: !!document.querySelector('iframe[src*=recaptcha], .g-recaptcha, iframe[src*=hcaptcha], iframe[src*=turnstile]')
  }))()`, 25000)));
  console.log(JSON.stringify(r, null, 1).slice(0, 6000));
});
