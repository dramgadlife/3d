// Origin guard (shared by host.html and page.html web mode; inlined by patch.cjs / make-site.cjs). Owner rule: the viewer runs only when embedded by the blog, the patient portal or local dev.
// No encryption of the models (CC BY-SA 4.0): this only keeps other sites from hot-linking the viewer and shows our brand instead.
(() => {
  const ALLOW = ['https://injury-rehabilitation.blogspot.com', 'https://desktop-ghr55qf.tailfa600d.ts.net:8443', 'http://localhost:8765', 'http://127.0.0.1'];
  const BLOG = /^injury-rehabilitation\.blogspot\.[a-z.]+$/, LOOP = /^(localhost|127\.0\.0\.1)$/;
  const url = (s) => { try { return new URL(s); } catch (_) { return null; } };
  const allowed = (s) => {
    const u = url(s); if (!u || u.origin === 'null') return false;
    if (u.protocol === 'https:' && BLOG.test(u.hostname)) return true;
    return ALLOW.some((a) => { const b = url(a); return b.origin === u.origin || (!b.port && LOOP.test(b.hostname) && b.protocol === u.protocol && b.hostname === u.hostname); });
  };
  const framed = parent !== window, anc = location.ancestorOrigins && location.ancestorOrigins[0], ref = url(document.referrer);
  const emb = framed ? anc || (ref && ref.origin) || '' : ref ? ref.origin : '';
  // page.html inside our own host.html (same origin) was already checked by the host; a bare loopback open (no embedder) is local dev
  const ok = emb ? allowed(emb) || (framed && emb === location.origin) : LOOP.test(location.hostname);
  const BLOG_URL = 'https://injury-rehabilitation.blogspot.com';
  window.__guard = { ok, emb, card() {
    document.documentElement.innerHTML = '<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Dr Amgad Life</title><body style="margin:0;height:100vh;overflow:hidden;display:flex;align-items:center;justify-content:center;background:#0b1210;color:#fff;font:600 18px/1.7 system-ui,sans-serif;text-align:center"><div style="max-width:24em;padding:28px"><div style="font:700 22px/1.3 system-ui;letter-spacing:.3px;opacity:.9">Dr Amgad Life</div><p dir="rtl" style="margin:14px 0 18px">العرض ده من Dr Amgad Life — افتحه من مدونة د. أمجد</p><a href="' + BLOG_URL + '" target="_top" style="display:inline-block;padding:10px 22px;border-radius:22px;background:#2fbf8f;color:#04110c;text-decoration:none;font-weight:700">injury-rehabilitation.blogspot.com</a><p style="font:12px/1.5 system-ui;opacity:.55;margin-top:22px">3D models adapted from Z-Anatomy / BodyParts3D © DBCLS, CC BY-SA 4.0</p></div></body>';
  } };
})();
