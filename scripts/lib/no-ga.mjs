// no-ga.mjs — pages opened in a fresh browser context by our own checks must not be counted by GA4.
// 2026-11-29 measured: 43 of klifemap's 49 "direct" users that day were our hourly payment check (new desktop users landing on /checkout.html).
// public/ga.js on the sites skips GA when localStorage.noga === '1'; a fresh context has no such value, so it is set before any page script runs.
export function noGa(ctx) {
  const open = ctx.newPage.bind(ctx);
  ctx.newPage = async (...a) => {
    const p = await open(...a);
    try { await p.evaluateOnNewDocument(() => { try { localStorage.setItem('noga', '1'); } catch (e) { /* storage blocked: nothing to do */ } }); } catch (e) { /* page closed early */ }
    return p;
  };
  return ctx;
}
