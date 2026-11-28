#!/usr/bin/env node
// zendesk-submit.mjs — fills a Zendesk "submit a request" form. Without --send it only lists dropdown options and shows what would be filled.
// usage: node scripts/zendesk-submit.mjs <url with ticket_form_id> <plan.json> [--send]
//   plan.json: { "email": "...", "subject": "...", "descriptionFile": "path", "dropdowns": { "<custom field id>": "<option value>" } }
import fs from 'node:fs';
import { 새탭에서, 자리잡기, 재기 } from './lib/cdp.mjs';
const [, , url, planPath] = process.argv;
const plan = JSON.parse(fs.readFileSync(planPath, 'utf8'));
const description = fs.readFileSync(plan.descriptionFile, 'utf8').trim();
const send = process.argv.includes('--send');
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
await 새탭에서(url, async (c) => {
  await 자리잡기(c, { 최대: 45000 }); await wait(6000);
  const opts = JSON.parse(String(await 재기(c, `(() => JSON.stringify([...document.querySelectorAll('input[type=hidden][data-tagger]')].map((e) => ({ id: e.id, options: (() => { const out = []; const walk = (a) => a.forEach((o) => { if (o.options) walk(o.options); else out.push(o.value + ' = ' + o.label); }); try { walk(JSON.parse(e.getAttribute('data-tagger'))); } catch (x) {} return out; })() }))))()`, 20000)));
  for (const o of opts) console.log(o.id + ' :: ' + o.options.join(' ; ').slice(0, 900));
  const filled = String(await 재기(c, `(() => {
    const set = (id, v) => { const e = document.getElementById(id); if (!e) return id + ' missing'; const proto = e.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype; Object.getOwnPropertyDescriptor(proto, 'value').set.call(e, v); e.dispatchEvent(new Event('input', { bubbles: true })); e.dispatchEvent(new Event('change', { bubbles: true })); return ''; };
    const bad = [set('request_anonymous_requester_email', ${JSON.stringify(plan.email)}), set('request_subject', ${JSON.stringify(plan.subject)}), set('request_description', ${JSON.stringify(description)})];
    const dd = ${JSON.stringify(plan.dropdowns || {})};
    for (const k of Object.keys(dd)) bad.push(set('request_custom_fields_' + k, dd[k]));
    // the description is usually a rich-text editor that copies its content into the textarea on submit: fill the editor too
    const html = ${JSON.stringify(description.split(/\n\s*\n/).map((p) => '<p>' + p.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/\n/g, '<br>') + '</p>').join(''))};
    let editor = document.querySelector('form [contenteditable=true]');
    if (!editor) { const f = document.querySelector('form iframe'); try { editor = f && f.contentDocument && f.contentDocument.body; } catch (e) { editor = null; } }
    if (editor) { editor.focus(); editor.innerHTML = html; editor.dispatchEvent(new Event('input', { bubbles: true })); editor.dispatchEvent(new Event('keyup', { bubbles: true })); editor.dispatchEvent(new Event('blur', { bubbles: true })); }
    window.__editorKind = editor ? (editor.tagName + (editor.isContentEditable ? ' editable' : '')) : 'none';
    return bad.filter(Boolean).join(', ') || 'filled';
  })()`, 20000));
  console.log('fill: ' + filled);
  const state = String(await 재기(c, `(() => JSON.stringify({ email: document.getElementById('request_anonymous_requester_email').value, subject: document.getElementById('request_subject').value, descLen: document.getElementById('request_description').value.length, editor: window.__editorKind, hidden: [...document.querySelectorAll('input[type=hidden][data-tagger]')].map((e) => e.id.replace('request_custom_fields_', '') + '=' + e.value) }))()`, 20000));
  console.log('state: ' + state);
  if (!send || filled !== 'filled') return;
  await 재기(c, `(() => { const b = document.querySelector('form#new_request input[type=submit], form input[name=commit]'); b.click(); return 1; })()`, 20000);
  await wait(9000);
  const after = JSON.parse(String(await 재기(c, `(() => JSON.stringify({ at: location.href, text: document.body.innerText.replace(/\\s+/g, ' ').slice(0, 500), errors: [...document.querySelectorAll('.notification-error, .form-field .notification, [role=alert]')].map((e) => e.innerText.trim()).filter(Boolean).slice(0, 5) }))()`, 20000)));
  console.log('after: ' + after.at);
  console.log('errors: ' + JSON.stringify(after.errors));
  console.log('text: ' + after.text.slice(0, 300));
});
