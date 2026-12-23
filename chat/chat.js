/* Amgad Life — private chat between each patient and Dr. Amgad (replaces WhatsApp), plus a tiny visit counter.
   The assessment's "what happened" question uses the same recorder, storage, player and upload (mountRecorder, sendVoice).
   The blog's own script calls ALChat.mount(el, ctx) for the #chat page; ctx gives the blog's api(), getSess(), base(), feat(), back(), uid().
   Messages, photos and voice notes live only on the doctor's server. Each patient sees only their own chat: the server takes the
   account from the sign-in, never from the page, and media is fetched with the sign-in too (no public links). */
(function () {
  "use strict";
  if (window.ALChat) return;
  var V = "5";
  var PAGE = 200, TEXT_MAX = 2000, RETRY_MIN = 5000, LIMIT_MIN = 30000, LIMIT_MAX = 300000, MAX_VOICE_SEC = 180, IMG_MAX = 1600, IMG_Q = 0.8, POLL_FAST = 5000, POLL_SLOW = 20000, POLL_MAX = 40000, FAST_FOR = 120000;
  var MAX_PHOTOS = 6, ZOOM_MAX = 6, TA_MAX = 96;
  var OUTK = "alChatOut"; // text messages waiting to be sent (phone offline or server off), each with its account
  var VOICEK = "alChatVoice", VOICE_KEEP = 20, UP_MAX = 120000; // media ids of the voice notes already uploaded, per account
  var EN = window.AL_LANG === "en", LOC = EN ? "en-GB" : "ar-EG";
  function T(ar, en) { return EN ? en : ar; } // the chat is skipped by the English layer (patients' own words stay as written), so it carries its own English

  var css = "" +
    "#alc{display:flex;flex-direction:column;gap:0;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.12);border-radius:18px;overflow:hidden;height:calc(100vh - 110px);height:calc(100svh - 110px);height:calc(100dvh - 110px);min-height:420px;max-height:860px}" +
    "#alc .ch{display:flex;align-items:center;gap:var(--sp-2,8px);padding:var(--sp-2,8px) var(--sp-3,12px);border-bottom:1px solid rgba(255,255,255,.1);background:rgba(0,0,0,.25)}" +
    "#alc .ch img{width:40px;height:40px;border-radius:50%;object-fit:cover;flex:none;background:#222}" +
    "#alc .ch b{display:block;font:700 var(--fs-section,1.03125rem) Alexandria,sans-serif;color:#fff}#alc .ch small{display:block;color:var(--soft,#A8B0AA);font-size:var(--fs-cap,.75rem);line-height:1.35}" +
    "#alc [hidden]{display:none!important}#alc .cw{flex:1 1 0;min-height:0;display:flex;flex-direction:column;position:relative}" +
    "#alc .cl{flex:1 1 auto;overflow-y:auto;padding:var(--sp-3,12px);display:flex;flex-direction:column;gap:8px;min-height:0;overscroll-behavior:contain;scrollbar-width:thin;scrollbar-color:rgba(212,175,90,.5) transparent}#alc .cl>*{flex:none}" +
    "#alc .cm{max-width:82%;padding:var(--sp-2,8px) var(--sp-3,12px) var(--sp-1,4px);border-radius:var(--r-2,16px);background:#1f2622;color:#F2EFE8;align-self:flex-start;font-size:var(--fs-body,.9375rem);line-height:1.6;overflow-wrap:anywhere;white-space:pre-wrap}" +
    "#alc .cm.me{align-self:flex-end;background:linear-gradient(135deg,#3a3220,#2a2517);border:1px solid rgba(212,175,90,.35)}" +
    "#alc .cm small{display:block;font-size:var(--fs-cap,.75rem);color:rgba(255,255,255,.55);text-align:end}" +
    "#alc .cm.fail small{font-size:var(--fs-body,.9375rem);color:#ffb4a8}#alc .cm .rt{background:none;border:0;color:#F0D58C;text-decoration:underline;font:600 var(--fs-btn,.9375rem) 'IBM Plex Sans Arabic',sans-serif;cursor:pointer;padding:0 6px;min-height:44px;margin-inline-start:8px}" +
    "#alc .cm a.lk{line-height:44px;padding:9px 0;overflow-wrap:anywhere;unicode-bidi:isolate;color:#F0D58C;text-decoration:underline}#alc .cm a.lk:focus-visible{outline:2px solid #F0D58C;outline-offset:2px}" +
    "#alc .cm img{display:block;max-width:100%;max-height:320px;border-radius:12px;cursor:zoom-in;background:#111}" +
    "#alc .ap,.alr .ap{display:flex;align-items:center;gap:8px;width:260px;max-width:100%;direction:ltr}#alc .ap input,.alr .ap input{flex:1 1 auto;min-width:0;height:44px;margin:0;accent-color:#D4AF5A}#alc .ap .at,.alr .ap .at{font-size:var(--fs-cap,.75rem);color:var(--soft,#A8B0AA)}" +
    "#alc .pp,.alr .pp{flex:none;width:44px;height:44px;border-radius:50%;border:0;background:linear-gradient(135deg,#F0D58C,#D4AF5A 55%,#B98F34);color:#1d1606;display:grid;place-items:center;cursor:pointer;padding:0}#alc .pp svg,.alr .pp svg{width:20px;height:20px}" +
    "#alc .cdown{position:absolute;bottom:8px;left:50%;transform:translateX(-50%);min-height:44px;padding:0 16px;border-radius:999px;border:1px solid rgba(212,175,90,.5);background:#1b1f1c;color:#F0D58C;font:600 var(--fs-btn,.9375rem) 'IBM Plex Sans Arabic',sans-serif;cursor:pointer;white-space:nowrap}" +
    "#alc .csr{position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%)}" +
    "#alc .cstate{margin:auto;text-align:center;color:var(--soft,#A8B0AA)}" +
    "#alc .ctray{display:flex;gap:8px;padding:8px 10px 0;overflow-x:auto;flex:none;background:rgba(0,0,0,.25)}#alc .ti{display:flex;align-items:center;flex:none}#alc .ti>img{width:64px;height:64px;object-fit:cover;border-radius:10px}" +
    "#alc .ti .x{width:44px;height:44px;border:0;background:none;color:#ffb4a8;font-size:24px;cursor:pointer;padding:0}" +
    "#alc .cmenu{position:absolute;bottom:100%;inset-inline-start:10px;display:flex;flex-direction:column;background:#1b1f1c;border:1px solid rgba(212,175,90,.5);border-radius:14px;overflow:hidden;z-index:2}#alc .cmenu button{min-height:48px;padding:0 20px;border:0;background:none;color:#F2EFE8;font:600 var(--fs-btn,.9375rem) 'IBM Plex Sans Arabic',sans-serif;cursor:pointer}" +
    "#alc .cday{align-self:center;font-size:var(--fs-cap,.75rem);color:var(--soft,#A8B0AA);background:rgba(255,255,255,.06);border-radius:999px;padding:2px 10px}" +
    "#alc .cempty{margin:auto;text-align:center;color:var(--soft,#A8B0AA);max-width:24em;font-size:var(--fs-body,.9375rem)}" +
    "#alc .cf{position:relative;flex:none;padding-bottom:max(var(--sp-2,8px),env(safe-area-inset-bottom))!important;display:flex;align-items:flex-end;gap:var(--sp-2,8px);padding:var(--sp-2,8px);border-top:1px solid rgba(255,255,255,.1);background:rgba(0,0,0,.25)}" +
    "#alc .cf textarea{box-sizing:border-box;margin:0;flex:1 1 auto;min-width:0;min-height:max(44px,3.5rem);max-height:96px;resize:none;font:16px/1.5 'IBM Plex Sans Arabic',sans-serif;padding:10px 12px;border-radius:14px;border:1px solid rgba(255,255,255,.25);background:rgba(0,0,0,.35);color:#F2EFE8}" +
    "#alc .cb{flex:none;width:44px;height:44px;border-radius:50%;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.06);color:#F2EFE8;display:grid;place-items:center;cursor:pointer;padding:0}" +
    "#alc .cb svg{width:22px;height:22px}#alc .cb.go{background:linear-gradient(135deg,#F0D58C,#D4AF5A 55%,#B98F34);color:#1d1606;border:0}" +
    "#alc .cb.rec{background:#c93a2e;color:#fff;border:0;animation:alcp 1.2s ease-in-out infinite}@keyframes alcp{50%{box-shadow:0 0 0 8px rgba(201,58,46,.25)}}" +
    "#alc .crec{flex:1 1 auto;display:flex;align-items:center;gap:10px;min-height:44px;color:#ffb4a8;font:700 var(--fs-body,.9375rem) Alexandria,sans-serif;direction:ltr;justify-content:flex-end}" +
    "#alc .crec button{background:none;border:0;color:var(--soft,#A8B0AA);text-decoration:underline;font:600 var(--fs-btn,.9375rem) 'IBM Plex Sans Arabic',sans-serif;cursor:pointer}" +
    "#alc .cnote{flex:none;margin:0;padding:0 var(--sp-3,12px) var(--sp-2,8px);font-size:var(--fs-body,.9375rem);line-height:1.45;color:var(--soft,#A8B0AA);background:rgba(0,0,0,.25)}" +
    "#alc .cerr{padding:6px 14px;color:#ffb4a8;font-size:var(--fs-body,.9375rem);background:rgba(0,0,0,.25)}#alc .cerr:empty{display:none}" +
    ".alc-view{position:fixed;inset:0;z-index:2147483001;background:rgba(0,0,0,.94);display:flex;flex-direction:column;direction:ltr;touch-action:none}.alc-view .vs,.alc-view img{touch-action:none}.alc-view .vs{flex:1 1 auto;min-height:0;overflow:hidden;display:grid;grid-template:minmax(0,1fr)/minmax(0,1fr);place-items:center;cursor:grab}" +
    ".alc-view img{max-width:100%;max-height:100%;transform-origin:50% 50%;user-select:none;-webkit-user-drag:none}.alc-view .vt{display:flex;justify-content:center;gap:10px;padding:10px 10px max(10px,env(safe-area-inset-bottom))}" +
    ".alc-view .vb{min-width:48px;height:48px;padding:0 14px;border-radius:999px;border:1px solid rgba(212,175,90,.5);background:#1b1f1c;color:#F0D58C;font:600 var(--fs-section,1.03125rem) Alexandria,sans-serif;cursor:pointer}" +
    ".alr{margin:8px 0}.alr-b{display:inline-flex;align-items:center;justify-content:center;gap:8px;min-height:48px;padding:0 18px;border-radius:999px;border:1px solid rgba(212,175,90,.5);background:#1b1f1c;color:#F0D58C;font:600 var(--fs-btn,.9375rem) 'IBM Plex Sans Arabic',sans-serif;cursor:pointer}.alr-b svg{width:22px;height:22px;flex:none}" +
    ".alr .ap .at{flex:none}.alr-b.rec{background:#c93a2e;color:#fff;border:0;animation:alcp 1.2s ease-in-out infinite}.alr-has{display:flex;flex-wrap:wrap;align-items:center;gap:8px}.alr-line{margin:6px 0 0;color:#ffb4a8;line-height:1.5}.alr-line:empty{display:none}" +
    "#navChat{position:relative;display:inline-grid;place-items:center;width:40px;height:40px;border-radius:12px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.06);color:#F2EFE8;flex:none;text-decoration:none}" +
    "#navChat[hidden]{display:none}#navChat svg{width:20px;height:20px}#navChat i{position:absolute;top:-4px;inset-inline-end:-4px;min-width:18px;height:18px;border-radius:9px;background:#c93a2e;color:#fff;font:700 var(--fs-cap,.75rem)/1.5 Alexandria,sans-serif;font-style:normal;text-align:center;padding:0 4px}#navChat i[hidden]{display:none}" +
    "#book .wrap{grid-template-columns:minmax(0,1fr)!important}" +
    "@media(max-width:600px){#navChat{width:44px;height:44px;border-radius:10px}#alc{height:calc(100vh - 90px);height:calc(100svh - 90px);height:calc(100dvh - 90px)}#alc .ch{padding:var(--sp-2,8px) var(--sp-3,12px)}}";
  var st = document.createElement("style"); st.id = "alChatCss"; st.textContent = css; (document.head || document.documentElement).appendChild(st);

  var I = {
    send: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M3.4 20.4 21 12 3.4 3.6 3.4 10.2 15 12 3.4 13.8z" transform="scale(-1 1) translate(-24 0)"/></svg>'.replace(' transform="scale(-1 1) translate(-24 0)"', EN ? "" : ' transform="scale(-1 1) translate(-24 0)"'),
    img: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="3"/><circle cx="9" cy="10" r="1.8"/><path d="m21 16-5-5-8 8"/></svg>',
    mic: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
    stop: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="7" width="10" height="10" rx="2" fill="currentColor"/></svg>',
    play: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M8 5.5v13l11-6.5z"/></svg>',
    pause: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M7 5h4v14H7zM13 5h4v14h-4z"/></svg>',
    chat: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z"/><path d="M8.5 11h7M8.5 14h4.5"/></svg>'
  };
  window.AL_CHAT_ICON = I.chat;

  var C = null; // current mount: {el, ctx, uid, msgs, nodes, pending, tray, lastId, ...}
  var mediaUrl = {}; // media id -> {u: object URL, uid} (kept for the visit, per account)
  var seenUid = "", keeps = {}, playing = null; // keeps: composer of the last mount, one per account (per sign-in while the key is unknown), restored only for its owner

  function sess(ctx) { try { return ctx.getSess(); } catch (e) { return null; } }
  // the account key comes from the server identity; "" = not known yet (nothing queued is sent)
  function accountOf(ctx) { try { return String((ctx.uid && ctx.uid()) || ""); } catch (e) { return ""; } }
  function tokenOf(ctx) { var s = sess(ctx); return (s && s.session) || ""; } // tells sign-ins apart while the account key is still unknown
  function alive(c) {
    if (C !== c) return false;
    var u = accountOf(c.ctx);
    if (c.uid) return u === c.uid;
    if (tokenOf(c.ctx) !== c.token) return false;
    if (u) adopt(c, u);
    return true;
  }
  // the account changed under a mounted chat: start it again for the new one
  function check(c) { if (C !== c) return false; if (alive(c)) return true; mount(c.el, c.ctx); return false; }
  // the key of the same sign-in became known: what is on screen is that account's, keep it where it is
  function adopt(c, u) {
    c.uid = seenUid = u;
    Object.keys(mediaUrl).forEach(function (id) { if (!mediaUrl[id].uid) mediaUrl[id].uid = u; });
    own(c.pending.concat(c.tray), u);
    c.ready = load(c);
  }
  function own(items, u) { items.forEach(function (p) { if (!p.uid) { p.uid = u; persist(p, true); } }); }
  // queued items of this account only; a stored entry with no owner can belong to anyone, so it is dropped
  function load(c) {
    var u = c.uid, have = {}; c.pending.concat(c.tray).forEach(function (p) { have[p.cid] = 1; });
    var all = outbox(), owned = all.filter(function (x) { return x.uid; });
    if (owned.length !== all.length) setOutbox(owned);
    owned.forEach(function (x) {
      if (have[x.cid] || x.uid !== u) return;
      c.pending.push({cid: x.cid, uid: x.uid, from: "patient", kind: "text", text: x.text, at: x.at, state: x.state || "wait", code: x.code, cap: x.cap});
    });
    if (!u) return Promise.resolve();
    return mediaAll().then(function (l) {
      if (C !== c || c.uid !== u) return;
      c.pending.concat(c.tray).forEach(function (p) { have[p.cid] = 1; });
      l.forEach(function (r) {
        if (r.uid !== u || have[r.cid] || (r.story && !r.submitted)) return; // not sent from the assessment yet: still its draft
        var p = {cid: r.cid, uid: u, from: "patient", kind: r.kind, blob: r.blob, extra: r.extra, at: r.at, state: r.state, code: r.code, submitted: r.submitted, localUrl: URL.createObjectURL(r.blob)};
        (p.submitted ? c.pending : c.tray).push(p);
      });
      c.pending.sort(function (a, b) { return a.at < b.at ? -1 : a.at > b.at ? 1 : 0; });
      trayUi(c); render(c);
    });
  }
  function newId() { return "c" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  function hhmm(at) { try { return new Date(at).toLocaleTimeString(LOC, {hour: "numeric", minute: "2-digit"}); } catch (e) { return ""; } }
  function mmss(s) { s = Math.max(0, Math.floor(s || 0)); return Math.floor(s / 60) + ":" + ("0" + s % 60).slice(-2); }
  function dayOf(at) { try { var d = new Date(at), t = new Date(); var y = new Date(t); y.setDate(t.getDate() - 1);
    if (d.toDateString() === t.toDateString()) return T("النهارده", "Today"); if (d.toDateString() === y.toDateString()) return T("امبارح", "Yesterday");
    return d.toLocaleDateString(LOC, {day: "numeric", month: "long"}); } catch (e) { return ""; } }
  function cmpId(a, b) { var x = +a, y = +b; if (!isNaN(x) && !isNaN(y)) return x - y; a = String(a); b = String(b); return a < b ? -1 : a > b ? 1 : 0; }
  function mk(tag, attrs, kids) {
    var n = document.createElement(tag), k;
    for (k in attrs) { if (k === "text") n.textContent = attrs[k]; else if (k === "html") n.innerHTML = attrs[k]; else if (k.slice(0, 2) === "on") n.addEventListener(k.slice(2), attrs[k]); else n.setAttribute(k, attrs[k]); }
    (kids || []).forEach(function (x) { if (x) n.appendChild(x); });
    return n;
  }
  function button(cls, act, label, html, fn) { var a = {type: "button", "class": cls, "data-act": act, onclick: fn}; if (label) a["aria-label"] = label; var b = mk("button", a); if (html.charAt(0) === "<") b.innerHTML = html; else b.textContent = html; return b; }

  // text messages waiting to be sent, each owned by an account
  function outbox() { try { var l = JSON.parse(localStorage.getItem(OUTK)); return Array.isArray(l) ? l : []; } catch (e) { return []; } }
  function setOutbox(l) { try { l.length ? localStorage.setItem(OUTK, JSON.stringify(l)) : localStorage.removeItem(OUTK); } catch (e) {} }

  // unsent photos and voice notes: IndexedDB, with a memory copy when it isn't available
  var mem = {}, gone = {}, dbp = null;
  // storage that never answers counts as no storage: the memory copy carries on
  var IDB_MAX = 4000;
  function within(run) { return new Promise(function (ok) { var t = setTimeout(function () { ok(null); }, IDB_MAX); run(function (v) { clearTimeout(t); ok(v); }); }); }
  function db() {
    if (!window.indexedDB) return Promise.resolve(null);
    return dbp || (dbp = within(function (ok) { try { var q = window.indexedDB.open("alChat", 1);
      q.onupgradeneeded = function () { q.result.createObjectStore("media", {keyPath: "cid"}); };
      q.onsuccess = function () { ok(q.result); }; q.onerror = function () { ok(null); }; } catch (e) { ok(null); } }));
  }
  function idb(mode, fn) {
    return db().then(function (d) { if (!d) return null; return within(function (ok) { try { var t = d.transaction("media", mode), r = fn(t.objectStore("media"));
      t.oncomplete = function () { ok(r.result); }; t.onerror = t.onabort = function () { ok(null); }; } catch (e) { ok(null); } }); });
  }
  function mediaPut(p) {
    if (gone[p.cid] || !p.uid) return Promise.resolve();
    var r = mem[p.cid] = {cid: p.cid, uid: p.uid, kind: p.kind, blob: p.blob, extra: p.extra, at: p.at, state: p.state, code: p.code, submitted: p.submitted, story: p.story};
    return idb("readwrite", function (s) { return s.put(r); });
  }
  function mediaDel(cid) { gone[cid] = 1; delete mem[cid]; return idb("readwrite", function (s) { return s["delete"](cid); }); }
  function mediaAll() {
    return idb("readonly", function (s) { return s.getAll(); }).then(function (l) {
      var m = {}; (l || []).concat(Object.keys(mem).map(function (k) { return mem[k]; })).forEach(function (r) { if (!gone[r.cid]) m[r.cid] = r; });
      var all = Object.keys(m).map(function (k) { return m[k]; }).sort(function (a, b) { return a.at < b.at ? -1 : a.at > b.at ? 1 : 0; });
      all.unread = !l && !!window.indexedDB; // the storage didn't answer: what is missing here may still be there
      return all;
    });
  }
  // keep a queued item across visits; add=false only updates an entry that wasn't deleted meanwhile
  function persist(p, add) {
    if (!p.uid) return;
    if (p.kind !== "text") return mediaPut(p);
    var e = {cid: p.cid, uid: p.uid, text: p.text, at: p.at, state: p.state, code: p.code, cap: p.cap}, l = outbox(), found = false;
    l = l.map(function (x) { if (x.cid !== p.cid) return x; found = true; return e; });
    if (!found) { if (!add) return; l.push(e); }
    setOutbox(l);
  }
  function unpersist(p) { if (p.kind !== "text") mediaDel(p.cid); else setOutbox(outbox().filter(function (x) { return x.cid !== p.cid; })); }

  function revoke(u) { try { URL.revokeObjectURL(u); } catch (e) {} }
  function dropMedia(uid) { Object.keys(mediaUrl).forEach(function (id) { if (uid === undefined || mediaUrl[id].uid === uid) { revoke(mediaUrl[id].u); delete mediaUrl[id]; } }); }
  function dropKeep(k) { var h = keeps[k]; if (h) h.tray.concat(h.pending).forEach(function (p) { revoke(p.localUrl); }); delete keeps[k]; }
  function forget(uid) {
    if (!uid) return Promise.resolve();
    uid = String(uid);
    if (C && C.uid === uid) { var c = C; c.pending.concat(c.tray).forEach(function (p) { gone[p.cid] = 1; }); unmount(true); c.el.innerHTML = ""; }
    if (live && live.uid === uid) live.h.stop(true);
    dropKeep(uid);
    var sm = sentMap(); delete sm[uid]; setSentMap(sm);
    Object.keys(sentMem).forEach(function (k) { if (k.indexOf(uid + "|") === 0) delete sentMem[k]; });
    setOutbox(outbox().filter(function (x) { return x.uid !== uid; }));
    dropMedia(uid);
    return mediaAll().then(function (l) { return Promise.all(l.filter(function (r) { return r.uid === uid; }).map(function (r) { return mediaDel(r.cid); })); });
  }

  // raw upload (photo or voice): the blog's api() sends JSON only
  async function upload(ctx, kind, blob, extra) {
    var s = sess(ctx); if (!s) throw {status: 401};
    var q = "kind=" + kind + "&cid=" + encodeURIComponent(extra.cid) + (extra.dur ? "&dur=" + Math.min(MAX_VOICE_SEC, Math.max(1, Math.round(extra.dur))) : "") + (extra.w ? "&w=" + extra.w + "&h=" + extra.h : "");
    var stop = window.AbortController ? new AbortController() : null, t = stop && setTimeout(function () { stop.abort(); }, UP_MAX); // a hung upload is a lost connection
    var r, j = null;
    try {
      try { r = await fetch(ctx.base() + "/v1/chat/media?" + q, {method: "POST", headers: {Authorization: "Bearer " + s.session, "Content-Type": blob.type || "application/octet-stream"}, body: blob, cache: "no-store", signal: stop ? stop.signal : undefined}); }
      catch (e) { throw {status: 0}; }
      try { j = await r.json(); } catch (e) {}
    } finally { if (t) clearTimeout(t); }
    if (!r.ok) throw {status: r.status, message: j && j.message};
    return j && j.message;
  }
  // one upload at a time per item: the chat's queue and sendVoice() share it
  var flights = {}, sentMem = {};
  function sentMap() { try { return JSON.parse(localStorage.getItem(VOICEK)) || {}; } catch (e) { return {}; } }
  function setSentMap(m) { try { Object.keys(m).length ? localStorage.setItem(VOICEK, JSON.stringify(m)) : localStorage.removeItem(VOICEK); } catch (e) {} }
  function sentId(uid, cid) { return sentMem[uid + "|" + cid] || (sentMap()[uid] || {})[cid] || ""; }
  function remember(uid, cid, id) {
    sentMem[uid + "|" + cid] = id;
    var m = sentMap(), l = m[uid] || (m[uid] = {}); l[cid] = id;
    Object.keys(l).slice(0, -VOICE_KEEP).forEach(function (k) { delete l[k]; });
    setSentMap(m);
  }
  function transfer(ctx, uid, p) {
    var k = uid + "|" + p.cid;
    if (flights[k]) return flights[k];
    return (flights[k] = (async function () {
      try {
        if (uid && accountOf(ctx) !== uid) throw {status: 401}; // never with another account's sign-in
        var m = await upload(ctx, p.kind, p.blob, Object.assign({cid: p.cid}, p.extra));
        if (uid && p.kind === "voice" && m && m.media) remember(uid, p.cid, m.media.id);
        return m;
      } finally { delete flights[k]; }
    })());
  }
  // the row; undefined = read and not there; null = not known, the storage didn't answer
  function stored(uid, cid) { return mediaAll().then(function (l) { return l.filter(function (r) { return r.cid === cid && r.uid === uid; })[0] || (l.unread && !gone[cid] ? null : undefined); }); }
  // the media id of a recorded voice note, uploading it if nothing has yet; throws {status} (410: not on this phone any more)
  async function sendVoice(ctx, cid) {
    delete held[cid];
    var uid = accountOf(ctx); if (!uid) throw {status: 401};
    var id = sentId(uid, cid), r = null;
    if (!id) {
      r = await stored(uid, cid); id = sentId(uid, cid);
      if (!id) {
        if (!r) throw {status: r === null ? 0 : 410};
        if (held[cid]) throw {status: 0}; // withdrawn while we were reading it
        if (!r.submitted) await queueVoice(r);
        if (held[cid]) throw {status: 0};
        id = sentId(uid, cid); // another caller may have uploaded it while we were marking it
        if (!id) { var m = await transfer(ctx, uid, r); id = m && m.media && m.media.id; }
      }
    }
    if (!/^[0-9a-f]{32}$/.test(id || "")) throw {status: 415};
    if (r) await mediaDel(cid);
    return id;
  }
  function queueVoice(r) { r.submitted = true; r.state = r.state || "wait"; return mediaPut(r); } // from now on it is also in the chat's queue
  // back to a draft the chat doesn't send
  var held = {}, flushing = null; // held is set at once, so an upload that is about to start sees it
  function voiceHold(ctx, cid) { held[cid] = 1; return stored(accountOf(ctx), cid).then(function (r) { if (r) { r.submitted = false; return mediaPut(r); } }); }

  // assessment recordings still on the phone, without opening the chat. ready() runs only if there are any, and gives the cids
  // that were sent before they could be marked (null = not now). Resolves to the ones of those that are settled
  function voiceFlush(ctx, ready) { return flushing || (flushing = flushVoices(ctx, ready).finally(function () { flushing = null; })); }
  async function flushVoices(ctx, ready) {
    var list = (await mediaAll()).filter(function (r) { return r.story; }), done = [];
    var owed = list.length ? await ready() : null, uid = accountOf(ctx);
    if (!owed || !uid) return done;
    for (var i = 0; i < list.length && accountOf(ctx) === uid; i++) {
      var cid = list[i].cid; if (list[i].uid !== uid) continue;
      var r = await stored(uid, cid);
      if (!r || held[cid] || r.state === "fail") continue;
      if (!r.submitted) { if (owed.indexOf(cid) < 0) continue; await queueVoice(r); }
      done.push(cid);
      if (held[cid]) continue;
      if (sentId(uid, cid)) { await mediaDel(cid); continue; }
      try {
        var m = await transfer(ctx, uid, r);
        if (m && C && C.uid === uid) { add(C, m); render(C); } // the open chat must not send it again
        await mediaDel(cid);
      } catch (e) {
        var s = (e && e.status) || 0;
        if (s < 400 || s >= 500 || s === 401 || s === 408 || s === 429) break; // another time
        r = await stored(uid, cid); // read again: it may have been withdrawn meanwhile
        if (r) { r.state = "fail"; r.code = s; await mediaPut(r); }
      }
    }
    return done;
  }

  async function media(c, id) {
    if (mediaUrl[id] && mediaUrl[id].uid === c.uid) return mediaUrl[id].u;
    var s = sess(c.ctx); if (!s) throw {status: 401};
    var r = await fetch(c.ctx.base() + "/v1/chat/media/" + encodeURIComponent(id), {headers: {Authorization: "Bearer " + s.session}, cache: "force-cache"});
    if (!r.ok) throw {status: r.status};
    var b = await r.blob(); if (!(c.ok ? c.ok() : alive(c))) throw {status: 401};
    if (!mediaUrl[id]) mediaUrl[id] = {u: URL.createObjectURL(b), uid: c.uid};
    return mediaUrl[id].u;
  }

  // photo: shrink on the phone before sending
  async function shrink(file) {
    var bmp; try { bmp = await createImageBitmap(file, {imageOrientation: "from-image"}); } catch (e) {
      bmp = await new Promise(function (ok, no) { var im = new Image(); im.onload = function () { ok(im); }; im.onerror = no; im.src = URL.createObjectURL(file); }); }
    var w = bmp.width, h = bmp.height, k = Math.min(1, IMG_MAX / Math.max(w, h)); w = Math.round(w * k); h = Math.round(h * k);
    var c = document.createElement("canvas"); c.width = w; c.height = h; c.getContext("2d").drawImage(bmp, 0, 0, w, h);
    var blob = await new Promise(function (ok) { c.toBlob(ok, "image/jpeg", IMG_Q); });
    return {blob: blob, w: w, h: h};
  }

  // voice player: play/pause, a slider and the time; only one plays at once
  function player(c, url, id, dur) {
    var a = mk("audio", {preload: "metadata"}), bar = mk("input", {type: "range", min: "0", max: "1000", step: "10", dir: "ltr", "aria-label": T("مكان التشغيل في الفويس", "Voice note position")}), time = mk("span", {"class": "at"});
    var total = function () { return isFinite(a.duration) && a.duration > 0 ? a.duration : +dur || 0; };
    var show = function () { var t = a.currentTime || 0, d = total(); bar.value = d ? Math.round(t / d * 1000) : 0; time.textContent = mmss(t || d); };
    var state = function (on) { b.innerHTML = on ? I.pause : I.play; b.setAttribute("aria-label", on ? T("وقّف الفويس", "Pause voice note") : T("شغّل الفويس", "Play voice note")); };
    var fail = function () { time.textContent = T("الفويس مش متاح دلوقتي", "Voice note not available right now"); };
    var load = function () { return url ? Promise.resolve(url) : media(c, id); };
    var start = function () { var p = a.play(); if (p && p["catch"]) p["catch"](function () {}); };
    var b = button("pp", "play", T("شغّل الفويس", "Play voice note"), I.play, function () {
      if (!a.paused) { a.pause(); return; }
      if (playing && playing !== a) playing.pause(); playing = a;
      if (a.src) start(); else load().then(function (u) { a.src = u; start(); })["catch"](fail);
    });
    bar.addEventListener("input", function () { if (total()) a.currentTime = bar.value / 1000 * total(); });
    a.addEventListener("play", function () { if (playing && playing !== a) playing.pause(); playing = a; state(true); });
    a.addEventListener("pause", function () { state(false); }); a.addEventListener("ended", function () { state(false); });
    a.addEventListener("timeupdate", show); a.addEventListener("loadedmetadata", show);
    load().then(function (u) { if (!a.src) a.src = u; })["catch"](function () {}); // fetched before the tap, so play() keeps the user gesture
    show();
    return mk("div", {"class": "ap"}, [b, bar, time, a]);
  }

  function bubble(c, m) {
    var d = mk("div", {"class": "cm"}), kind = m.kind, id = m.media && m.media.id;
    if (kind === "image") {
      var im = mk("img", {alt: T("صورة", "Photo"), tabindex: "0", role: "button"});
      var load = function () { media(c, id).then(function (u) { im.src = u; })["catch"](function () { im.alt = T("الصورة مش متاحة دلوقتي، دوس عشان تحاول تاني", "Photo not available right now. Tap to try again"); }); };
      var open = function () { if (im.src) openViewer(c, im); else load(); };
      im.addEventListener("click", open); im.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
      if (m.localUrl) im.src = m.localUrl; else load();
      d.appendChild(im);
    } else if (kind === "voice") d.appendChild(player(c, m.localUrl, id, (m.media && m.media.dur) || (m.extra && m.extra.dur)));
    d._text = mk("div"); d._small = mk("small"); d.appendChild(d._text); d.appendChild(d._small);
    return d;
  }
  // a message's words as DOM nodes: plain text, and a link for each web address. Shown exactly as typed, never as HTML.
  var URL_RE = /https?:\/\/[^\s<>"\u061c\u200e\u200f\u202a-\u202e\u2066-\u2069]+/gi;
  function address(s) {
    var cut = s.search(/(?![\x00-\x7f])\p{P}/u); if (cut >= 0) s = s.slice(0, cut); // non-English punctuation ends the address
    for (;;) { // punctuation after it is not part of it, nor is a closing bracket that was not opened inside it
      var z = s.slice(-1), o = {")": "(", "]": "[", "}": "{"}[z];
      if (!/[\p{Terminal_Punctuation}\p{Quotation_Mark}]/u.test(z) && !(o && s.split(o).length < s.split(z).length)) break;
      s = s.slice(0, -1);
    }
    try { var u = new URL(s); return /^https?:$/.test(u.protocol) && !u.username && !u.password ? {text: s, href: u.href} : null; } catch (e) { return null; }
  }
  function rich(el, text) {
    var done = 0, m; el.textContent = "";
    var plain = function (to) { if (to > done) el.appendChild(document.createTextNode(text.slice(done, to))); };
    URL_RE.lastIndex = 0;
    while ((m = URL_RE.exec(text))) {
      var a = !/[A-Za-z0-9]/.test(text.charAt(m.index - 1)) && address(m[0]); if (!a) continue;
      plain(m.index); done = URL_RE.lastIndex = m.index + a.text.length;
      el.appendChild(mk("a", {"class": "lk", href: a.href, target: "_blank", rel: "noopener noreferrer nofollow", dir: "ltr", text: a.text}));
    }
    plain(text.length);
  }
  // only what changed in a shown message: its words and its status line
  function patch(c, d, m) {
    var mine = !m.from || m.from === "patient", local = !m.id;
    var state = !local ? "" : m.state === "fail" ? "fail" : c.sending === m.cid ? "send" : c.offline ? "offline" : "wait";
    var text = m.text || "", why = state === "fail" ? reason(m) : "", sig = [state, why, m.read ? 1 : 0, m.at, text].join("|");
    if (d._sig === sig) return; d._sig = sig;
    d.className = "cm" + (mine ? " me" : "") + (state === "fail" ? " fail" : "");
    if (d._words !== text) { d._words = text; rich(d._text, text); } d._text.hidden = !text;
    d._small.textContent = "";
    d._small.appendChild(mk("span", {text: state === "fail" ? T("ما اتبعتش", "Not sent") + (why ? ": " + why : "") : state === "send" ? T("بيتبعت…", "Sending…") : state === "offline" ? T("هتتبعت أول ما النت يرجع", "Will send when you're back online") : state === "wait" ? T("في الانتظار، هتتبعت لوحدها", "Waiting, will send by itself") : hhmm(m.at) + (mine && m.read ? T(" · اتقرت", " · Read") : "")}));
    if (state === "fail") {
      d._small.appendChild(button("rt", "retry", "", T("جرّب تاني", "Try again"), function () { retry(c, m); }));
      d._small.appendChild(button("rt", "del", "", T("امسح", "Delete"), function () { unpersist(m); c.pending = c.pending.filter(function (x) { return x !== m; }); render(c); }));
    }
  }
  function atEnd(c) { return c.list.scrollHeight - c.list.scrollTop - c.list.clientHeight < 80; }
  function toEnd(c) { c.list.scrollTop = c.list.scrollHeight; c.follow = true; c.unseen = 0; downUi(c); }
  function downUi(c) { c.down.hidden = c.follow; c.down.textContent = T("آخر الرسايل ↓", "Latest messages ↓") + (c.unseen ? " (" + c.unseen + ")" : ""); }
  function ids(c) { return Object.keys(c.msgs).sort(cmpId); }
  // bring the list up to date in place: shown nodes are never rebuilt or moved
  function render(c) {
    if (C !== c) return;
    var L = c.list, stay = c.stick || atEnd(c), want = [], used = {}, last = "";
    var node = function (k, make) { used[k] = 1; var n = c.nodes[k] || (c.nodes[k] = make()); want.push(n); return n; };
    var show = function (k, m) {
      var day = new Date(m.at || Date.now()).toDateString();
      if (day !== last) { last = day; node("d" + k, function () { return mk("div", {"class": "cday"}); }).textContent = dayOf(m.at || Date.now()); }
      patch(c, node(k, function () { return bubble(c, m); }), m);
    };
    if (!c.loaded) {
      var st = node("load", function () { return mk("div", {"class": "cstate"}, [mk("p"), button("rt", "reload", "", T("جرّب تاني", "Try again"), function () { c.fails = 0; render(c); tick(c); })]); });
      st.childNodes[0].textContent = c.fails ? T("الرسايل ما ظهرتش.", "Messages didn't load.") : T("بنحمّل الرسايل…", "Loading messages…"); st.childNodes[1].hidden = !c.fails;
    } else if (!ids(c).length && !c.pending.length) node("empty", function () { return mk("p", {"class": "cempty", text: T("اكتب لد. أمجد هنا، أو ابعت صورة أو فويس. محدش بيشوف الشات ده غيرك إنت ود. أمجد.", "Write to Dr. Amgad here, or send a photo or a voice note. Only you and Dr. Amgad can see this chat.")}); });
    ids(c).forEach(function (id) { show("i" + id, c.msgs[id]); });
    c.pending.forEach(function (p) { show("c" + p.cid, p); });
    Object.keys(c.nodes).forEach(function (k) { if (!used[k]) { c.nodes[k].remove(); delete c.nodes[k]; } });
    var at = L.firstChild;
    want.forEach(function (n) { if (n === at) at = at.nextSibling; else L.insertBefore(n, at); });
    c.stick = false; if (stay) toEnd(c); else downUi(c);
  }
  function err(t) { if (C) C.errBox.textContent = t || ""; }
  function signIn(c) { c.signedOut = true; clearTimeout(c.timer); err(T("لازم تدخل حسابك تاني.", "Please sign in again.")); setTimeout(function () { if (C === c) location.hash = "#login"; }, 1500); }

  // a message the server has: merge it by id; if it was waiting here, its node and local file become the server's
  function add(c, m) {
    var old = c.msgs[m.id], mine = m.from === "patient";
    var p = mine && m.cid && c.pending.filter(function (x) { return x.cid === m.cid; })[0];
    if (p) {
      c.pending = c.pending.filter(function (x) { return x !== p; }); unpersist(p);
      var n = c.nodes["c" + p.cid]; if (n && !c.nodes["i" + m.id]) { c.nodes["i" + m.id] = n; delete c.nodes["c" + p.cid]; }
      if (p.localUrl && m.media && m.media.id && !mediaUrl[m.media.id]) mediaUrl[m.media.id] = {u: p.localUrl, uid: c.uid};
    }
    if (old && old.read) m.read = true;
    c.msgs[m.id] = m;
    return !old;
  }
  function readUpTo(c, upTo) { if (upTo) ids(c).forEach(function (id) { var m = c.msgs[id]; if (m.from === "patient" && cmpId(m.id, upTo) <= 0) m.read = true; }); }
  function fetchAfter(c, after) { return c.ctx.api("/v1/chat?" + (after ? "after=" + encodeURIComponent(after) + "&" : "") + "limit=" + PAGE, {keepSession: true}); } // no "after": the newest ones
  function markRead(c) {
    var last = ids(c).filter(function (id) { return c.msgs[id].from === "doctor"; }).pop();
    if (last === undefined || last === c.readSent || c.reading || document.hidden) return;
    var upTo = c.msgs[last].id; c.reading = true;
    c.ctx.api("/v1/chat/read", {method: "POST", body: {upTo: upTo}, keepSession: true}).then(function () { c.readSent = last; c.reading = false; })["catch"](function () { c.reading = false; });
    badge(0);
  }
  // lastId moves only here, so a doctor message that arrived between our own sends is never skipped
  function pull(c) {
    if (c.pulling) return c.pulling;
    return (c.pulling = (async function () {
      try {
        var fresh = [], wasLoaded = c.loaded, more = true;
        while (more) {
          var r = await fetchAfter(c, c.lastId); if (!alive(c)) return;
          var got = (r && Array.isArray(r.messages)) ? r.messages : [], before = c.lastId;
          got.forEach(function (m) { if (add(c, m) && m.from === "doctor") fresh.push(m); });
          if (got.length) c.lastId = got[got.length - 1].id;
          readUpTo(c, r && r.readUpTo);
          more = !!before && got.length === PAGE && c.lastId !== before;
        }
        c.loaded = true; c.fails = 0; c.offline = false; err("");
        if (wasLoaded && fresh.length) {
          c.active = Date.now(); if (!atEnd(c)) c.unseen += fresh.length;
          c.live.textContent = T("رسالة جديدة من د. أمجد", "New message from Dr. Amgad") + (fresh[fresh.length - 1].text ? ": " + fresh[fresh.length - 1].text : "");
        }
        render(c); markRead(c);
      } catch (e) {
        if (!alive(c)) return;
        if (e && e.status === 401) { signIn(c); return; }
        c.fails++; c.offline = !!e && e.status === 0;
        err(c.offline ? T("مش قادرين نوصل للسيرفر دلوقتي. رسايلك هتتبعت أول ما يرجع.", "We can't reach the server right now. Your messages will go as soon as it's back.") : T("حصلت مشكلة في تحميل الرسايل، بنحاول تاني.", "Messages didn't load. Trying again."));
        render(c);
      } finally { c.pulling = null; }
    })());
  }
  function schedule(c) {
    clearTimeout(c.timer); if (C !== c || c.signedOut || document.hidden) return;
    var delay = c.fails ? Math.min(POLL_MAX, POLL_FAST * Math.pow(2, c.fails - 1)) : Date.now() - c.active < FAST_FOR ? POLL_FAST : POLL_SLOW;
    c.timer = setTimeout(function () { tick(c); }, delay);
  }
  function tick(c) {
    if (!check(c) || c.signedOut || document.hidden) return;
    clearTimeout(c.timer);
    pull(c).then(function () {
      if (!alive(c)) { check(c); return; }
      if (!c.fails) flush(c);
      schedule(c);
    });
  }

  // one sender for text, photos and voice, oldest first
  function flush(c) {
    if (c.flushing) return c.flushing;
    return (c.flushing = (async function () {
      try {
        await c.ready;
        while (alive(c) && !c.signedOut) {
          if (Date.now() < c.netAt) break;
          var p = c.pending.filter(function (x) { return x.state === "wait" && (c.uid || x.direct) && !limited(c, x); })[0];
          if (!p || !(await sendOne(c, p))) break;
        }
      } finally { c.flushing = null; }
    })());
  }
  // the server limits messages and files separately; a caption waits with its photos
  function limited(c, p) { var now = Date.now(); return (p.kind === "text" && now < (c.limit.text || 0)) || ((p.kind !== "text" || p.cap) && now < (c.limit.file || 0)); }
  function reason(p) {
    var s = p.code;
    if (s === 413) return p.kind === "text" ? T("الرسالة طويلة", "Message too long") : p.kind === "image" ? T("الصورة كبيرة", "Photo too big") : T("الفويس طويل أو كبير", "Voice note too long");
    if (s === 415) return T("نوع الملف مش مدعوم", "File type not supported");
    return s ? T("السيرفر ما قبلهاش", "The server didn't accept it") : "";
  }
  // false = stop here and try later
  async function sendOne(c, p) {
    c.sending = p.cid; render(c);
    try {
      var m;
      if (p.kind === "text") { var r = await c.ctx.api("/v1/chat", {method: "POST", body: {text: p.text, cid: p.cid}, keepSession: true}); m = r && r.message; }
      else m = await transfer(c.ctx, p.uid || "", p);
      unpersist(p);
      if (!alive(c)) return false;
      if (m) add(c, m); c.pending = c.pending.filter(function (x) { return x !== p; });
      c.offline = false; c.netTries = 0; c.netAt = 0; c.limitTries[p.kind === "text" ? "text" : "file"] = 0; c.active = Date.now(); err(""); schedule(c);
      return true;
    } catch (e) {
      var s = (e && e.status) || 0;
      if (s === 401) { if (alive(c)) signIn(c); return false; }
      var refused = s >= 400 && s < 500 && s !== 408 && s !== 429;
      // without an account key nothing can be queued: the message waits for the user's own retry
      if (refused || !p.uid) { p.state = "fail"; p.code = refused ? s : 0; persist(p); }
      if (!alive(c)) return false;
      if (refused || !p.uid) return true;
      if (s === 429) {
        var k = p.kind === "text" ? "text" : "file", n = (c.limitTries[k] = (c.limitTries[k] || 0) + 1);
        c.limit[k] = Date.now() + Math.min(LIMIT_MAX, LIMIT_MIN * Math.pow(2, n - 1));
        err(T("بعت رسايل كتير ورا بعض. هتتبعت لوحدها بعد شوية.", "You've sent a lot at once. It will go by itself in a while."));
        return true;
      }
      c.offline = s === 0; c.netAt = Date.now() + Math.min(POLL_MAX, RETRY_MIN * Math.pow(2, c.netTries++));
      err(T("الرسالة محفوظة على موبايلك وهتتبعت أول ما السيرفر يرجع.", "Your message is saved on this phone and will go as soon as the server is back."));
      return false;
    } finally { c.sending = null; render(c); }
  }
  // an explicit tap
  function retry(c, p) {
    if (!check(c)) return;
    p.state = "wait"; p.code = 0; if (!p.uid) p.direct = true; persist(p); c.offline = false; c.netAt = 0; render(c); flush(c);
  }

  // composer: photos and voice notes wait in a tray until the user presses send
  function submit(c) {
    if (!check(c)) return;
    if (c.rec) { c.rec.send = true; recStop(c, false); return; }
    var text = c.box.value.trim(); if (!text && !c.tray.length) return;
    if (text.length > TEXT_MAX) { err(T("الرسالة طويلة، أقصى حد 2000 حرف.", "The message is too long. The limit is 2000 characters.")); return; }
    var now = Date.now(), items = c.tray.splice(0);
    if (text) items.push({cid: newId(), uid: c.uid, kind: "text", text: text, cap: items.length > 0});
    c.netAt = 0;
    items.forEach(function (p, i) { p.from = "patient"; p.state = "wait"; p.submitted = true; p.direct = true; p.at = new Date(now + i).toISOString(); persist(p, true); c.pending.push(p); });
    c.box.value = ""; c.grow(); trayUi(c); c.stick = true; render(c); flush(c);
  }
  function trayAdd(c, p) { p.cid = newId(); p.uid = c.uid; p.at = new Date().toISOString(); p.state = "wait"; p.submitted = false; p.localUrl = URL.createObjectURL(p.blob); c.tray.push(p); mediaPut(p); trayUi(c); }
  function trayDel(c, p) { c.tray = c.tray.filter(function (x) { return x !== p; }); mediaDel(p.cid); revoke(p.localUrl); trayUi(c); }
  function trayUi(c) {
    var used = {};
    c.tray.forEach(function (p) {
      used[p.cid] = 1; if (c.thumbs[p.cid]) return;
      var x = button("x", "unpick", p.kind === "voice" ? T("امسح الفويس", "Delete voice note") : T("شيل الصورة", "Remove photo"), "×", function () { trayDel(c, p); });
      c.thumbs[p.cid] = mk("div", {"class": "ti " + p.kind}, [p.kind === "voice" ? player(c, p.localUrl, null, p.extra.dur) : mk("img", {alt: T("صورة", "Photo"), src: p.localUrl}), x]);
      c.trayBox.appendChild(c.thumbs[p.cid]);
    });
    Object.keys(c.thumbs).forEach(function (k) { if (!used[k]) { c.thumbs[k].remove(); delete c.thumbs[k]; } });
    c.trayBox.hidden = !c.tray.length;
  }
  function pick(c, input) { var files = [].slice.call(input.files || []); input.value = ""; return intake(c, files); }
  // pasted pictures, when the clipboard has no text; they wait in the tray for the send button
  function pasted(c, e) {
    var cd = e.clipboardData; if (c.rec || !cd) return;
    var files = [].slice.call(cd.files || []); if (!files.length || cd.getData("text/plain")) return;
    e.preventDefault(); intake(c, files);
  }
  // every picture enters here, wherever it came from
  async function intake(c, files) {
    if (!files.length || !check(c)) return;
    var held = function () { return c.tray.filter(function (p) { return p.kind === "image"; }).length; };
    var full = function () { err(T("أقصى عدد 6 صور في المرة.", "Up to 6 photos at a time.")); };
    var room = MAX_PHOTOS - held();
    if (files.length > room) full();
    for (var i = 0; i < files.length && i < room; i++) {
      if (!/^image\//.test(files[i].type)) { err(T("ابعت صورة بس.", "Please send a photo.")); continue; }
      try { var s = await shrink(files[i]); if (!alive(c)) return; if (held() >= MAX_PHOTOS) return full(); trayAdd(c, {kind: "image", blob: s.blob, extra: {w: s.w, h: s.h}}); }
      catch (e) { err(T("مش قادرين نفتح الصورة دي، جرّب صورة تانية.", "We couldn't open that photo. Try another one.")); }
    }
  }

  // voice: tap the mic to start, tap again to stop, then listen, delete or send
  function recMime() { var l = ["audio/webm;codecs=opus", "audio/mp4", "audio/webm", "audio/ogg;codecs=opus"]; for (var i = 0; i < l.length; i++) if (window.MediaRecorder && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(l[i])) return l[i]; return ""; }
  // the recorder without a screen. Calls back once with {blob, dur}, {short} or null (cancelled); null if not wanted any more
  var STOP_MAX = 3000, STOP_LAST = 10000; // after stop(): with something recorded, and with nothing yet
  async function capture(wanted, onTime, onEnd) {
    if (!window.MediaRecorder || !navigator.mediaDevices) throw "no";
    var stream;
    try { stream = await navigator.mediaDevices.getUserMedia({audio: {echoCancellation: true, noiseSuppression: true}}); }
    catch (e) { throw "mic"; }
    var off = function () { stream.getTracks().forEach(function (t) { t.stop(); }); };
    if (!wanted()) { off(); return null; }
    var mt = recMime(), rec, chunks = [], t0 = Date.now(), cancelled = false, timer = 0, stopped = 0;
    var end = function (v) { off(); clearInterval(timer); var f = onEnd; onEnd = null; if (f) f(v); };
    var h = {stop: function (cancel) { if (stopped && !cancel) return; stopped = stopped || Date.now(); cancelled = !!cancel; clearInterval(timer); if (cancelled) off(); try { rec.stop(); setTimeout(function () { if (chunks.length || cancelled) finish(); else setTimeout(finish, STOP_LAST - STOP_MAX); }, STOP_MAX); } catch (e) { end(null); } }};
    var finish = function () { // onstop, or the timers above when it never fires. Nothing recorded = the microphone failed
      if (!onEnd) return;
      var dur = ((stopped || Date.now()) - t0) / 1000;
      end(cancelled ? null : dur < 1 ? {short: true} : !chunks.length ? {mic: true} : {blob: new Blob(chunks, {type: (rec.mimeType || mt || "audio/webm").split(";")[0]}), dur: dur});
    };
    try {
      rec = new MediaRecorder(stream, mt ? {mimeType: mt, audioBitsPerSecond: 32000} : undefined);
      rec.ondataavailable = function (ev) { if (ev.data && ev.data.size) chunks.push(ev.data); };
      rec.onstop = finish;
      rec.start(1000);
    } catch (e) { off(); throw "mic"; }
    timer = setInterval(function () { var s = (Date.now() - t0) / 1000; onTime(s); if (s >= MAX_VOICE_SEC) h.stop(false); }, 250);
    return h;
  }
  function chatMicLine() { return T("محتاجين إذن الميكروفون عشان تسجّل فويس. افتح إعدادات المتصفح واسمح للموقع بالميكروفون.", "Voice notes need the microphone. Allow it for this site in your browser settings."); }
  function micLine() { return T("محتاجين إذن الميكروفون عشان تسجّل. اسمح بيه من إعدادات المتصفح، أو اكتب إيه اللي حصل.", "Recording needs the microphone. Allow it in your browser settings, or type what happened."); }
  async function recStart(c) {
    if (c.rec || c.asking) return;
    var h; c.asking = true;
    try {
      h = await capture(function () { return alive(c); }, function (s) { c.recTime.textContent = mmss(s); }, function (v) {
        var send = c.rec && c.rec.send; c.rec = null; recUi(c, false); if (!v || !alive(c)) return;
        if (v.mic) { err(chatMicLine()); return; }
        if (v.short) { err(T("الفويس قصير قوي.", "That voice note is too short.")); return; }
        trayAdd(c, {kind: "voice", blob: v.blob, extra: {dur: v.dur}});
        if (send) submit(c);
      });
    }
    catch (e) {
      err(e === "no" ? T("الموبايل ده مش بيسجّل فويس من المتصفح. ابعت رسالة مكتوبة.", "This browser can't record voice notes. Please type your message.")
        : chatMicLine());
      return;
    }
    finally { c.asking = false; }
    if (!h) return;
    c.rec = h; recUi(c, true);
  }
  function recStop(c, cancel) { if (c.rec) c.rec.stop(!!cancel); }
  function recUi(c, on) {
    c.box.hidden = on; c.picBtn.hidden = on; c.recBox.hidden = !on; c.menu.hidden = true; c.recTime.textContent = "0:00";
    c.mic.classList.toggle("rec", on); c.mic.innerHTML = on ? I.stop : I.mic; c.mic.setAttribute("aria-label", on ? T("وقّف التسجيل", "Stop recording") : T("سجّل فويس", "Record a voice note"));
  }

  // the recorder outside the chat: the page gives an element and o = {get() -> {cid, dur}, set(cid, dur)}. A recording is a draft until sendVoice()
  var SR = null, live = null, asking = 0, gen = 0;
  function mountRecorder(el, ctx, o) { if (SR && SR.url) revoke(SR.url); SR = {el: el, ctx: ctx, o: o, url: ""}; draw(); }
  function draw(note) {
    var s = SR; if (!s) return;
    if (s.url) { revoke(s.url); s.url = ""; }
    var el = s.el; el.textContent = ""; el.className = "alr"; el.setAttribute("data-i18n-skip", "");
    var box = mk("div", {}), line = mk("p", {"class": "alr-line", role: "status", text: note || ""});
    el.appendChild(box); el.appendChild(line);
    if (live) {
      var stop = button("alr-b rec", "stop", T("وقّف التسجيل", "Stop recording"), I.stop, stopRecording); stop.appendChild(live.time); box.appendChild(stop); return;
    }
    var can = !!(window.MediaRecorder && navigator.mediaDevices), cid = s.o.get().cid, uid = accountOf(s.ctx);
    if (!cid) {
      if (can && uid) box.appendChild(button("alr-b", "rec", T("سجّل فويس", "Record a voice note"), I.mic + "<span>" + T("سجّل فويس", "Record a voice note") + "</span>", recNew));
      else line.textContent = noRec();
      return;
    }
    stored(uid, cid).then(function (r) {
      if (SR !== s || box.parentNode !== el || s.o.get().cid !== cid) return;
      var id = r ? "" : sentId(uid, cid);
      if (r === undefined && !id) { s.o.set("", 0); draw(); return; }
      if (r) s.url = URL.createObjectURL(r.blob);
      var me = {ctx: s.ctx, uid: uid, ok: function () { return SR === s && accountOf(s.ctx) === uid; }};
      box.className = "alr-has";
      if (r || id) box.appendChild(player(me, s.url, id, s.o.get().dur));
      box.appendChild(button("alr-b", "drop", "", T("امسح وسجّل تاني", "Delete and record again"), function () { mediaDel(cid); s.o.set("", 0); draw(); }));
    });
  }
  function noRec() { return T("التسجيل مش متاح دلوقتي. اكتب إيه اللي حصل.", "Recording isn't available right now. Please type what happened."); }
  async function recNew() {
    var s = SR; if (!s || live || asking) return;
    var uid = accountOf(s.ctx), n = (asking = ++gen), time = mk("span", {text: "0:00"}), done, saved = new Promise(function (ok) { done = ok; });
    var h;
    try {
      h = await capture(function () { return n === gen; }, function (sec) { time.textContent = mmss(sec); }, function (v) {
        live = null;
        if (!v || !v.blob || accountOf(s.ctx) !== uid) { draw(v && v.short ? T("الفويس قصير قوي. سجّل تاني.", "That voice note is too short. Record again.") : v && v.mic && accountOf(s.ctx) === uid ? micLine() : ""); done(); return; }
        var p = {cid: newId(), uid: uid, kind: "voice", blob: v.blob, extra: {dur: v.dur}, at: new Date().toISOString(), state: "wait", submitted: false, story: true};
        // null = the phone did not confirm it was stored: the page is told the recording lives in this visit only
        mediaPut(p).then(function (key) { if (accountOf(s.ctx) === uid) s.o.set(p.cid, v.dur, key === null); draw(); done(); });
      });
    } catch (e) {
      asking = 0;
      draw(e === "mic" ? micLine() : noRec());
      return;
    }
    asking = 0;
    if (h) { live = {h: h, uid: uid, time: time, done: saved}; draw(); }
  }
  // stop and keep what is being recorded (cancel === true: throw it away and cut the microphone at once; the stop button passes an event); also drops a permission question not answered yet
  function stopRecording(cancel) {
    gen++; asking = 0;
    if (!live) return Promise.resolve();
    var l = live; l.h.stop(cancel === true); return l.done;
  }

  // full-screen photo: pinch, double tap, wheel, buttons and keys; the phone's Back closes only this
  var VW = null, skipPop = 0;
  function openViewer(c, from) {
    if (VW || skipPop) return;
    var img = mk("img", {alt: from.alt || "", draggable: "false"}), stage = mk("div", {"class": "vs"}, [img]);
    img.src = from.src;
    var s = 1, x = 0, y = 0, pts = {}, moved = false, tap = null;
    var apply = function () {
      var mx = Math.max(0, ((img.offsetWidth || 0) * s - (stage.clientWidth || 0)) / 2), my = Math.max(0, ((img.offsetHeight || 0) * s - (stage.clientHeight || 0)) / 2);
      x = Math.min(mx, Math.max(-mx, x)); y = Math.min(my, Math.max(-my, y));
      img.style.transform = "translate(" + x + "px," + y + "px) scale(" + s + ")";
    };
    var at = function (e) { var r = stage.getBoundingClientRect(); return {x: e.clientX - r.left - r.width / 2, y: e.clientY - r.top - r.height / 2}; }; // from the middle
    var zoom = function (to, p) { to = Math.min(ZOOM_MAX, Math.max(1, to)); p = p || {x: 0, y: 0}; x = p.x - (p.x - x) / s * to; y = p.y - (p.y - y) / s * to; s = to; apply(); };
    var reset = function () { x = y = 0; zoom(1); };
    var two = function () { var k = Object.keys(pts), a = pts[k[0]], b = pts[k[1]]; return {d: Math.hypot(a.x - b.x, a.y - b.y) || 1, x: (a.x + b.x) / 2, y: (a.y + b.y) / 2}; };
    stage.addEventListener("pointerdown", function (e) { e.preventDefault(); if (!Object.keys(pts).length) moved = false; else moved = true; var p = at(e); pts[e.pointerId] = {x: p.x, y: p.y, x0: p.x, y0: p.y}; try { stage.setPointerCapture(e.pointerId); } catch (er) {} });
    stage.addEventListener("pointermove", function (e) {
      var q = pts[e.pointerId]; if (!q) return; var p = at(e), n = Object.keys(pts).length, a = n > 1 && two(), dx = p.x - q.x, dy = p.y - q.y;
      q.x = p.x; q.y = p.y; if (Math.hypot(p.x - q.x0, p.y - q.y0) > 10) moved = true;
      if (n > 1) { var b = two(); zoom(s * b.d / a.d, a); x += b.x - a.x; y += b.y - a.y; apply(); }
      else if (s > 1) { x += dx; y += dy; apply(); }
    });
    var up = function (e) {
      var q = pts[e.pointerId]; if (!q) return; delete pts[e.pointerId];
      if (e.type !== "pointerup" || moved || Object.keys(pts).length) { tap = null; return; }
      var now = Date.now();
      if (tap && now - tap.t < 300 && Math.hypot(q.x - tap.x, q.y - tap.y) < 30) { tap = null; if (s > 1) reset(); else zoom(2.5, q); }
      else tap = {t: now, x: q.x, y: q.y};
    };
    stage.addEventListener("pointerup", up); stage.addEventListener("pointercancel", up);
    stage.addEventListener("wheel", function (e) { e.preventDefault(); zoom(s * Math.exp(-e.deltaY / 300), at(e)); }, {passive: false});
    var shut = button("vb", "vclose", T("اقفل", "Close"), "×", function () { closeViewer(true); });
    var bar = mk("div", {"class": "vt"}, [
      button("vb", "zin", T("كبّر", "Zoom in"), "+", function () { zoom(s * 1.5); }),
      button("vb", "zout", T("صغّر", "Zoom out"), "−", function () { zoom(s / 1.5); }),
      button("vb", "zfit", "", T("الحجم الأصلي", "Original size"), reset), shut]);
    var el = mk("div", {"class": "alc-view", "data-ov": "", role: "dialog", "aria-modal": "true", "aria-label": T("عرض الصورة", "Photo viewer"), "data-i18n-skip": ""}, [stage, bar]);
    var keys = function (e) {
      var k = e.key;
      if (k === "Escape") closeViewer(true);
      else if (k === "+" || k === "=") zoom(s * 1.5);
      else if (k === "-") zoom(s / 1.5);
      else if (k === "0") reset();
      else if (k === "ArrowLeft") { x += 60; apply(); } else if (k === "ArrowRight") { x -= 60; apply(); }
      else if (k === "ArrowUp") { y += 60; apply(); } else if (k === "ArrowDown") { y -= 60; apply(); }
      else if (k === "Tab") { var f = bar.childNodes, i = [].indexOf.call(f, document.activeElement); f[(i + (e.shiftKey ? f.length - 1 : 1)) % f.length].focus(); }
      else return;
      e.preventDefault(); e.stopPropagation();
    };
    VW = {el: el, from: from, keys: keys, resize: apply, overflow: document.body.style.overflow};
    document.body.style.overflow = "hidden"; document.body.appendChild(el);
    document.addEventListener("keydown", keys, true); addEventListener("resize", apply);
    history.pushState(Object.assign({}, history.state, {alcView: 1}), "", location.href);
    shut.focus();
  }
  // back = we still own the history marker and must take it off ourselves
  function closeViewer(back) {
    var v = VW; if (!v) return; VW = null;
    document.removeEventListener("keydown", v.keys, true); removeEventListener("resize", v.resize);
    document.body.style.overflow = v.overflow; v.el.remove();
    if (back) { skipPop++; history.back(); }
    try { v.from.focus(); } catch (e) {}
  }
  addEventListener("popstate", function () { if (skipPop) skipPop--; else closeViewer(false); });

  function prefill() {
    var h = location.hash, i = h.indexOf("?"); if (h.indexOf("#chat") !== 0 || i < 0) return "";
    var t = ""; try { t = new URLSearchParams(h.slice(i + 1)).get("t") || ""; } catch (e) {}
    try { history.replaceState(history.state, "", location.pathname + location.search + "#chat"); } catch (e) {}
    return t;
  }

  function mount(el, ctx) {
    unmount();
    var draft = prefill();
    if (!(ctx.feat && ctx.feat().chat)) {
      el.innerHTML = '<div class="tbox" data-i18n-skip><h2>' + T("الشات مع د. أمجد", "Chat with Dr. Amgad") + '</h2><p>' + T("الشات هيفتح قريباً. لو عندك علامة خطر (تنميل، ضعف مفاجئ، ألم شديد بيزيد، أو ورم وسخونية) روح أقرب طوارئ.", "The chat opens soon. If you have a warning sign (numbness, sudden weakness, severe pain that keeps getting worse, or swelling with fever), go to the nearest emergency room.") + '</p></div>';
      return;
    }
    var u = accountOf(ctx);
    if (seenUid && u !== seenUid) dropMedia();
    if (!u) dropMedia("");
    if (u) seenUid = u;

    var c = C = {el: el, ctx: ctx, uid: u, token: tokenOf(ctx), netAt: 0, netTries: 0, limit: {}, limitTries: {}, msgs: {}, nodes: {}, thumbs: {}, pending: [], tray: [], lastId: "", active: Date.now(), stick: true, follow: true, unseen: 0, fails: 0};
    c.list = mk("div", {"class": "cl", "data-i18n-skip": ""});
    c.down = button("cdown", "down", "", "↓", function () { toEnd(c); }); c.down.hidden = true;
    c.live = mk("div", {"class": "csr", "aria-live": "polite"});
    c.errBox = mk("div", {"class": "cerr", role: "status"});
    c.trayBox = mk("div", {"class": "ctray"}); c.trayBox.hidden = true;
    var input = function (kind, extra) { var n = mk("input", Object.assign({type: "file", accept: "image/*", "data-pick": kind}, extra)); n.hidden = true; n.addEventListener("change", function () { pick(c, n); }); return n; };
    var cam = input("camera", {capture: "environment"}), gal = input("gallery", {multiple: ""});
    var choose = function (n) { return function () { c.menu.hidden = true; n.click(); }; };
    c.menu = mk("div", {"class": "cmenu"}, [button("", "camera", "", T("الكاميرا", "Camera"), choose(cam)), button("", "gallery", "", T("من الصور", "From photos"), choose(gal))]); c.menu.hidden = true;
    c.picBtn = button("cb", "pic", T("ابعت صورة", "Send a photo"), I.img, function () { c.menu.hidden = !c.menu.hidden; });
    var ta = c.box = mk("textarea", {rows: "1", maxlength: String(TEXT_MAX), placeholder: T("اكتب رسالتك…", "Type your message…"), "aria-label": T("رسالتك", "Your message")});
    ta.addEventListener("paste", function (e) { pasted(c, e); });
    c.recTime = mk("b", {text: "0:00"});
    c.recBox = mk("div", {"class": "crec"}, [button("", "reccancel", "", T("إلغاء", "Cancel"), function () { recStop(c, true); }), mk("span", {text: T("بيسجّل", "Recording")}), c.recTime]); c.recBox.hidden = true;
    c.mic = button("cb", "mic", T("سجّل فويس", "Record a voice note"), I.mic, function () { if (c.rec) recStop(c, false); else recStart(c); });
    var go = mk("button", {type: "submit", "class": "cb go", html: I.send, "aria-label": T("ابعت", "Send")});
    var form = mk("form", {"class": "cf", novalidate: ""}, [c.menu, c.picBtn, ta, c.recBox, c.mic, go, cam, gal]);
    var avatar = mk("img", {alt: "", src: "https://dramgadlife.github.io/3d/entry/dr-amgad.webp"}); avatar.addEventListener("error", function () { avatar.style.visibility = "hidden"; });
    var root = c.root = mk("div", {id: "alc", role: "region", "data-i18n-skip": "", "aria-label": T("الشات مع د. أمجد", "Chat with Dr. Amgad")}, [
      mk("div", {"class": "ch"}, [avatar, mk("div", {}, [mk("b", {text: T("د. أمجد", "Dr. Amgad")}), mk("small", {text: T("بيرد في أقرب وقت. الرسايل دي بينك وبينه بس.", "Replies as soon as he can. These messages are between you and him only.")})])]),
      mk("div", {"class": "cw"}, [c.list, c.down]), c.live, c.errBox, c.trayBox, form,
      mk("p", {"class": "cnote", text: T("لو عندك علامة خطر (تنميل، ضعف مفاجئ، ألم شديد بيزيد، أو ورم وسخونية) متستناش الرد وروح أقرب طوارئ.", "If you have a warning sign (numbness, sudden weakness, severe pain that keeps getting worse, or swelling with fever), don't wait for a reply: go to the nearest emergency room.")})]);
    el.innerHTML = ""; el.appendChild(root);

    var kk = u && keeps[u] ? u : "t:" + tokenOf(ctx), keep = keeps[kk];
    if (keep) {
      ta.value = keep.text; c.tray = keep.tray; c.pending = keep.pending;
      c.pending.forEach(function (p) { if (p.blob) p.localUrl = p.localUrl || URL.createObjectURL(p.blob); });
      if (u) own(c.pending.concat(c.tray), u);
      delete keeps[kk];
    }
    if (draft) ta.value = ta.value ? ta.value + "\n" + draft : draft;
    trayUi(c);
    c.ready = load(c);

    c.grow = function () { ta.style.height = "auto"; ta.style.height = Math.min(TA_MAX, (ta.scrollHeight || 42) + 2) + "px"; ta.style.overflowY = ta.scrollHeight > TA_MAX ? "auto" : "hidden"; }; ta.addEventListener("input", c.grow);
    form.addEventListener("submit", function (e) { e.preventDefault(); submit(c); });
    ta.addEventListener("keydown", function (e) { if (e.key === "Enter" && !e.shiftKey && !e.isComposing && matchMedia("(pointer:fine)").matches) { e.preventDefault(); submit(c); } });
    c.list.addEventListener("scroll", function () { c.follow = atEnd(c); if (c.follow) c.unseen = 0; downUi(c); }, {passive: true});
    c.list.addEventListener("load", function () { if (c.follow) c.list.scrollTop = c.list.scrollHeight; }, true); // a photo that arrives late
    c.vis = function () { if (document.hidden) clearTimeout(c.timer); else tick(c); };
    c.online = function () { c.fails = 0; c.netAt = 0; tick(c); };
    c.focus = function () { tick(c); };
    // stay above the phone keyboard: take the visible height while it is open
    var vv = window.visualViewport;
    c.fit = function () { var kb = vv && innerHeight - vv.height > 120; root.style.height = kb ? vv.height + "px" : ""; root.style.minHeight = kb ? "0" : ""; if (kb) root.scrollIntoView({block: "start"}); if (c.follow) c.list.scrollTop = c.list.scrollHeight; };
    document.addEventListener("visibilitychange", c.vis); addEventListener("online", c.online); addEventListener("focus", c.focus);
    if (vv) vv.addEventListener("resize", c.fit);
    render(c); c.grow(); tick(c);
    setTimeout(function () { if (C === c && matchMedia("(pointer:fine)").matches) ta.focus(); }, 50);
  }
  function unmount(discard) {
    var c = C; if (!c) return; C = null;
    closeViewer(!!(history.state && history.state.alcView));
    clearTimeout(c.timer); recStop(c, true);
    document.removeEventListener("visibilitychange", c.vis); removeEventListener("online", c.online); removeEventListener("focus", c.focus);
    if (window.visualViewport) window.visualViewport.removeEventListener("resize", c.fit);
    if (playing) { playing.pause(); playing = null; }
    var held = discard === true ? [] : c.pending.filter(function (p) { return !p.uid; }); // not stored anywhere yet
    c.pending.forEach(function (p) { if (p.localUrl && held.indexOf(p) < 0) revoke(p.localUrl); }); // reloaded from storage next time
    if (discard === true) c.tray.forEach(function (p) { revoke(p.localUrl); });
    else keeps[c.uid || "t:" + c.token] = { text: c.box.value, tray: c.tray, pending: held};
  }

  // nav button with the count of unread doctor replies
  var NC = {t: 0, ctx: null};
  function badge(n) { var b = document.getElementById("navChat"); if (!b) return; var i = b.querySelector("i"); i.hidden = !n; i.textContent = n > 9 ? "9+" : String(n); }
  function navChat(ctx) {
    NC.ctx = ctx || NC.ctx; ctx = NC.ctx; if (!ctx) return;
    var on = !!(sess(ctx) && ctx.feat && ctx.feat().chat), b = document.getElementById("navChat");
    if (!b && on) { var me = document.getElementById("navMe"); if (!me) return; b = document.createElement("a"); b.id = "navChat"; b.href = "#chat"; b.setAttribute("aria-label", T("الشات مع د. أمجد", "Chat with Dr. Amgad")); b.innerHTML = I.chat + '<i hidden></i>'; me.parentNode.insertBefore(b, me); }
    if (b) b.hidden = !on; if (!on) return;
    if (location.hash.indexOf("#chat") === 0) { badge(0); return; }
    if (Date.now() - NC.t < 55000) return; NC.t = Date.now();
    ctx.api("/v1/chat?limit=0", {keepSession: true}).then(function (r) { badge(+(r && r.unread) || 0); }).catch(function () {});
  }

  // links that used to open WhatsApp now open the chat in the same tab
  document.addEventListener("click", function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#chat"]'); if (!a) return;
    if (a.target) { e.preventDefault(); location.hash = a.getAttribute("href"); }
  }, true);
  addEventListener("hashchange", function () { stopRecording(); if (location.hash.indexOf("#chat") !== 0) unmount(); navChat(); });
  setInterval(function () { if (!document.hidden) navChat(); }, 60000);

  // visit counter: one count per visit, no name and no IP kept; a random id on this device tells new visitors from returning ones
  function hit(base) {
    try {
      if (sessionStorage.getItem("alHit")) return; sessionStorage.setItem("alHit", "1");
      var vid = localStorage.getItem("alVid"); if (!vid) { vid = newId(); localStorage.setItem("alVid", vid); }
      var ref = ""; try { ref = document.referrer ? new URL(document.referrer).hostname : ""; } catch (e) {}
      if (ref === location.hostname) ref = "";
      var body = JSON.stringify({vid: vid, page: location.pathname === "/" ? (location.hash.split("?")[0] || "/") : location.pathname, ref: ref, lang: window.AL_LANG || "ar", mobile: matchMedia("(max-width:700px)").matches});
      fetch(base + "/v1/hit", {method: "POST", headers: {"Content-Type": "text/plain"}, body: body, keepalive: true, mode: "cors", credentials: "omit"}).catch(function () {});
    } catch (e) {}
  }

  window.ALChat = {v: V, mount: mount, unmount: unmount, forget: forget, nav: navChat, hit: hit, icon: I.chat,
    mountRecorder: mountRecorder, stopRecording: stopRecording, sendVoice: sendVoice, voiceFlush: voiceFlush, voiceHold: voiceHold, voiceDrop: mediaDel,
    voiceKept: function (cid) { return !!mem[cid]; }};
})();
