/* Amgad Life — private chat between each patient and Dr. Amgad (replaces WhatsApp), plus a tiny visit counter.
   The blog's own script calls ALChat.mount(el, ctx) for the #chat page; ctx gives the blog's api(), getSess(), base(), esc(), feat(), back().
   Messages, photos and voice notes live only on the doctor's server. Each patient sees only their own chat: the server takes the
   account from the sign-in, never from the page, and media is fetched with the sign-in too (no public links). */
(function () {
  "use strict";
  if (window.ALChat) return;
  var V = "1";
  var MAX_VOICE_SEC = 180, IMG_MAX = 1600, IMG_Q = 0.8, POLL_FAST = 5000, POLL_SLOW = 20000, FAST_FOR = 120000;
  var OUTK = "alChatOut"; // text messages waiting to be sent (phone offline or server off)
  var EN = window.AL_LANG === "en", LOC = EN ? "en-GB" : "ar-EG";
  function T(ar, en) { return EN ? en : ar; } // the chat is skipped by the English layer (patients' own words stay as written), so it carries its own English

  var css = "" +
    "#alc{display:flex;flex-direction:column;gap:0;background:rgba(255,255,255,.04);border:1px solid rgba(255,255,255,.12);border-radius:18px;overflow:hidden;min-height:min(78vh,720px)}" +
    "#alc .ch{display:flex;align-items:center;gap:12px;padding:12px 14px;border-bottom:1px solid rgba(255,255,255,.1);background:rgba(0,0,0,.25)}" +
    "#alc .ch img{width:40px;height:40px;border-radius:50%;object-fit:cover;flex:none;background:#222}" +
    "#alc .ch b{display:block;font:700 17px Alexandria,sans-serif;color:#fff}#alc .ch small{display:block;color:var(--soft,#A8B0AA);font-size:13px;line-height:1.4}" +
    "#alc .cl{flex:1 1 auto;overflow-y:auto;padding:14px 12px;display:flex;flex-direction:column;gap:8px;max-height:62vh;min-height:300px;overscroll-behavior:contain}" +
    "#alc .cm{max-width:82%;padding:8px 12px 6px;border-radius:16px;background:#1f2622;color:#F2EFE8;align-self:flex-start;font-size:16px;line-height:1.55;overflow-wrap:anywhere;white-space:pre-wrap}" +
    "#alc .cm.me{align-self:flex-end;background:linear-gradient(135deg,#3a3220,#2a2517);border:1px solid rgba(212,175,90,.35)}" +
    "#alc .cm small{display:block;margin-top:2px;font-size:11.5px;color:rgba(255,255,255,.55);text-align:end;white-space:nowrap}" +
    "#alc .cm.fail small{color:#ffb4a8}#alc .cm .rt{background:none;border:0;color:#F0D58C;text-decoration:underline;font:600 13px inherit;cursor:pointer;padding:0;margin-inline-start:8px}" +
    "#alc .cm img{display:block;max-width:100%;max-height:320px;border-radius:12px;cursor:zoom-in;background:#111}" +
    "#alc .cm audio{display:block;width:240px;max-width:100%;height:40px}" +
    "#alc .cday{align-self:center;font-size:12px;color:var(--soft,#A8B0AA);background:rgba(255,255,255,.06);border-radius:999px;padding:2px 10px}" +
    "#alc .cempty{margin:auto;text-align:center;color:var(--soft,#A8B0AA);max-width:24em;font-size:15px}" +
    "#alc .cf{display:flex;align-items:flex-end;gap:8px;padding:10px;border-top:1px solid rgba(255,255,255,.1);background:rgba(0,0,0,.25)}" +
    "#alc .cf textarea{flex:1 1 auto;min-height:44px;max-height:140px;resize:none;font:16px/1.5 'IBM Plex Sans Arabic',sans-serif;padding:10px 12px;border-radius:14px;border:1px solid rgba(255,255,255,.25);background:rgba(0,0,0,.35);color:#F2EFE8}" +
    "#alc .cb{flex:none;width:44px;height:44px;border-radius:50%;border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.06);color:#F2EFE8;display:grid;place-items:center;cursor:pointer;padding:0}" +
    "#alc .cb svg{width:22px;height:22px}#alc .cb.go{background:linear-gradient(135deg,#F0D58C,#D4AF5A 55%,#B98F34);color:#1d1606;border:0}" +
    "#alc .cb.rec{background:#c93a2e;color:#fff;border:0;animation:alcp 1.2s ease-in-out infinite}@keyframes alcp{50%{box-shadow:0 0 0 8px rgba(201,58,46,.25)}}" +
    "#alc .crec{flex:1 1 auto;display:flex;align-items:center;gap:10px;min-height:44px;color:#ffb4a8;font:700 16px Alexandria,sans-serif;direction:ltr;justify-content:flex-end}" +
    "#alc .crec button{background:none;border:0;color:var(--soft,#A8B0AA);text-decoration:underline;font:600 14px 'IBM Plex Sans Arabic',sans-serif;cursor:pointer}" +
    "#alc .cnote{padding:0 14px 10px;font-size:12.5px;color:var(--soft,#A8B0AA);background:rgba(0,0,0,.25)}" +
    "#alc .cerr{padding:6px 14px;color:#ffb4a8;font-size:14px;background:rgba(0,0,0,.25)}#alc .cerr:empty{display:none}" +
    ".alc-full{position:fixed;inset:0;z-index:2147483001;background:rgba(0,0,0,.92);display:grid;place-items:center;padding:12px;cursor:zoom-out}.alc-full img{max-width:100%;max-height:100%;border-radius:8px}" +
    "#navChat{position:relative;display:inline-grid;place-items:center;width:40px;height:40px;border-radius:12px;border:1px solid rgba(255,255,255,.18);background:rgba(255,255,255,.06);color:#F2EFE8;flex:none;text-decoration:none}" +
    "#navChat[hidden]{display:none}#navChat svg{width:20px;height:20px}#navChat i{position:absolute;top:-4px;inset-inline-end:-4px;min-width:18px;height:18px;border-radius:9px;background:#c93a2e;color:#fff;font:700 11px/18px Alexandria,sans-serif;font-style:normal;text-align:center;padding:0 4px}#navChat i[hidden]{display:none}" +
    "#book .wrap{grid-template-columns:minmax(0,1fr)!important}" +
    "@media(max-width:600px){#navChat{width:36px;height:36px;border-radius:10px}#alc{min-height:0}#alc .cl{max-height:none;height:calc(100svh - 260px);min-height:220px}#alc .cnote{font-size:11.5px}}";
  var st = document.createElement("style"); st.id = "alChatCss"; st.textContent = css; (document.head || document.documentElement).appendChild(st);

  var I = {
    send: '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M3.4 20.4 21 12 3.4 3.6 3.4 10.2 15 12 3.4 13.8z" transform="scale(-1 1) translate(-24 0)"/></svg>'.replace(' transform="scale(-1 1) translate(-24 0)"', EN ? "" : ' transform="scale(-1 1) translate(-24 0)"'),
    img: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="3"/><circle cx="9" cy="10" r="1.8"/><path d="m21 16-5-5-8 8"/></svg>',
    mic: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="3" width="6" height="11" rx="3"/><path d="M5 11a7 7 0 0 0 14 0M12 18v3"/></svg>',
    stop: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="7" width="10" height="10" rx="2" fill="currentColor"/></svg>',
    chat: '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-11.6 7.1L4 20l1-4.6A8 8 0 1 1 21 12Z"/><path d="M8.5 11h7M8.5 14h4.5"/></svg>'
  };
  window.AL_CHAT_ICON = I.chat;

  var C = null; // current mount: {el, ctx, list, msgs, lastId, timer, ...}
  var mediaUrl = {}; // media id -> object URL (kept for the visit)

  function sess(ctx) { try { return ctx.getSess(); } catch (e) { return null; } }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return {"&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"}[c]; }); }
  function uid() { return "c" + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  function hhmm(at) { try { return new Date(at).toLocaleTimeString(LOC, {hour: "numeric", minute: "2-digit"}); } catch (e) { return ""; } }
  function dayOf(at) { try { var d = new Date(at), t = new Date(); var y = new Date(t); y.setDate(t.getDate() - 1);
    if (d.toDateString() === t.toDateString()) return T("النهارده", "Today"); if (d.toDateString() === y.toDateString()) return T("امبارح", "Yesterday");
    return d.toLocaleDateString(LOC, {day: "numeric", month: "long"}); } catch (e) { return ""; } }
  function outbox() { try { var l = JSON.parse(localStorage.getItem(OUTK)); return Array.isArray(l) ? l : []; } catch (e) { return []; } }
  function setOutbox(l) { try { l.length ? localStorage.setItem(OUTK, JSON.stringify(l)) : localStorage.removeItem(OUTK); } catch (e) {} }

  // raw upload (photo or voice): the blog's api() sends JSON only
  async function upload(ctx, kind, blob, extra) {
    var s = sess(ctx); if (!s) throw {status: 401};
    var q = "kind=" + kind + "&cid=" + encodeURIComponent(extra.cid) + (extra.dur ? "&dur=" + Math.round(extra.dur) : "") + (extra.w ? "&w=" + extra.w + "&h=" + extra.h : "");
    var r = await fetch(ctx.base() + "/v1/chat/media?" + q, {method: "POST", headers: {Authorization: "Bearer " + s.session, "Content-Type": blob.type || "application/octet-stream"}, body: blob, cache: "no-store"});
    var j = null; try { j = await r.json(); } catch (e) {}
    if (!r.ok) throw {status: r.status, message: j && j.message};
    return j && j.message;
  }
  async function media(ctx, id) {
    if (mediaUrl[id]) return mediaUrl[id];
    var s = sess(ctx); if (!s) throw {status: 401};
    var r = await fetch(ctx.base() + "/v1/chat/media/" + encodeURIComponent(id), {headers: {Authorization: "Bearer " + s.session}, cache: "force-cache"});
    if (!r.ok) throw {status: r.status};
    return (mediaUrl[id] = URL.createObjectURL(await r.blob()));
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

  function bubble(m) {
    var mine = m.from === "patient", d = document.createElement("div");
    d.className = "cm" + (mine ? " me" : "") + (m.state === "fail" ? " fail" : ""); d.dataset.id = m.id || m.cid;
    var body = "";
    if (m.kind === "image") body = m.localUrl ? '<img alt="' + T("صورة", "Photo") + '" src="' + m.localUrl + '">' : '<img alt="' + T("صورة", "Photo") + '" data-mid="' + esc(m.media && m.media.id) + '">';
    else if (m.kind === "voice") body = m.localUrl ? '<audio controls preload="metadata" src="' + m.localUrl + '"></audio>' : '<audio controls preload="none" data-mid="' + esc(m.media && m.media.id) + '"></audio>';
    if (m.text) body += (body ? "<div>" : "") + esc(m.text) + (body ? "</div>" : "");
    var tail = m.state === "fail" ? T("ما اتبعتتش", "Not sent") + '<button type="button" class="rt" data-retry="' + esc(m.cid) + '">' + T("حاول تاني", "Try again") + '</button>'
      : m.state === "send" ? T("بيتبعت…", "Sending…") : m.state === "wait" ? T("هتتبعت أول ما النت يرجع", "Will send when you're back online") : hhmm(m.at) + (mine && m.read ? T(" · اتقرت", " · Read") : "");
    d.innerHTML = body + "<small>" + tail + "</small>";
    return d;
  }
  function loadMedia(root) {
    [].forEach.call(root.querySelectorAll("[data-mid]"), function (n) {
      var id = n.getAttribute("data-mid"); n.removeAttribute("data-mid"); if (!id) return;
      if (n.tagName === "AUDIO") { n.addEventListener("play", function f() { n.removeEventListener("play", f); if (n.src) return; n.pause();
          media(C.ctx, id).then(function (u) { n.src = u; n.play().catch(function () {}); }).catch(function () { n.insertAdjacentHTML("afterend", "<span>" + T("الفويس مش متاح دلوقتي", "Voice note not available right now") + "</span>"); }); });
        media(C.ctx, id).then(function (u) { if (!n.src) n.src = u; }).catch(function () {}); return; }
      media(C.ctx, id).then(function (u) { n.src = u; }).catch(function () { n.alt = T("الصورة مش متاحة دلوقتي", "Photo not available right now"); });
    });
  }
  function paint() {
    if (!C) return;
    var L = C.list, atEnd = L.scrollHeight - L.scrollTop - L.clientHeight < 80;
    var all = C.msgs.concat(C.pending);
    if (!all.length) { L.innerHTML = '<p class="cempty">' + T("اكتب لد. أمجد هنا، أو ابعت صورة أو فويس. محدش بيشوف الشات ده غيرك إنت ود. أمجد.", "Write to Dr. Amgad here, or send a photo or a voice note. Only you and Dr. Amgad can see this chat.") + '</p>'; return; }
    L.innerHTML = ""; var last = "";
    all.forEach(function (m) { var dd = dayOf(m.at || Date.now()); if (dd !== last) { last = dd; var s = document.createElement("div"); s.className = "cday"; s.textContent = dd; L.appendChild(s); } L.appendChild(bubble(m)); });
    loadMedia(L);
    if (atEnd || C.stick) { C.follow = true; L.scrollTop = L.scrollHeight; C.stick = false; }
  }
  function err(t) { if (C) C.el.querySelector(".cerr").textContent = t || ""; }

  async function pull(first) {
    if (!C || C.busy) return; C.busy = true;
    try {
      var r = await C.ctx.api("/v1/chat?after=" + encodeURIComponent(C.lastId || "") + "&limit=100", {keepSession: true});
      var got = (r && Array.isArray(r.messages)) ? r.messages : [];
      if (got.length) {
        var seen = {}; C.msgs.forEach(function (m) { seen[m.id] = 1; });
        got.forEach(function (m) { if (!seen[m.id]) C.msgs.push(m); else C.msgs = C.msgs.map(function (x) { return x.id === m.id ? m : x; }); });
        C.pending = C.pending.filter(function (p) { return !got.some(function (m) { return m.cid && m.cid === p.cid; }); });
        C.lastId = got[got.length - 1].id; C.active = Date.now(); paint();
      } else if (first) paint();
      if (r && r.readUpTo) C.msgs.forEach(function (m) { if (m.from === "patient" && m.id <= r.readUpTo) m.read = true; });
      var lastDoc = null; C.msgs.forEach(function (m) { if (m.from === "doctor") lastDoc = m.id; });
      if (lastDoc && lastDoc !== C.readSent && !document.hidden) { C.readSent = lastDoc; C.ctx.api("/v1/chat/read", {method: "POST", body: {upTo: lastDoc}, keepSession: true}).catch(function () {}); badge(0); }
      err("");
    } catch (e) {
      if (e && e.status === 401) { err(T("لازم تدخل حسابك تاني.", "Please sign in again.")); setTimeout(function () { location.hash = "#login"; }, 1500); return; }
      err(e && e.status === 0 ? T("مش قادرين نوصل للسيرفر دلوقتي. رسايلك هتتبعت أول ما يرجع.", "We can't reach the server right now. Your messages will go as soon as it's back.") : T("حصلت مشكلة في تحميل الرسايل، بنحاول تاني.", "Messages didn't load. Trying again."));
      if (first) paint();
    } finally { if (C) C.busy = false; }
  }
  function schedule() {
    if (!C) return; clearTimeout(C.timer);
    var fast = Date.now() - C.active < FAST_FOR;
    C.timer = setTimeout(function () { if (!C) return; if (!document.hidden) pull(false).then(flush); schedule(); }, fast ? POLL_FAST : POLL_SLOW);
  }

  async function sendText(text, cid) {
    var p = {cid: cid || uid(), from: "patient", kind: "text", text: text, at: new Date().toISOString(), state: "send"};
    C.pending = C.pending.filter(function (x) { return x.cid !== p.cid; }).concat([p]); C.stick = true; paint();
    var ob = outbox(); if (!ob.some(function (x) { return x.cid === p.cid; })) { ob.push({cid: p.cid, text: text, at: p.at}); setOutbox(ob); }
    try {
      var r = await C.ctx.api("/v1/chat", {method: "POST", body: {text: text, cid: p.cid}, keepSession: true});
      setOutbox(outbox().filter(function (x) { return x.cid !== p.cid; }));
      C.pending = C.pending.filter(function (x) { return x.cid !== p.cid; });
      if (r && r.message && !C.msgs.some(function (m) { return m.id === r.message.id; })) { C.msgs.push(r.message); C.lastId = r.message.id; }
      C.active = Date.now(); paint(); schedule();
    } catch (e) { p.state = "wait"; p.at = p.at; paint(); err(T("الرسالة محفوظة على موبايلك وهتتبعت أول ما السيرفر يرجع.", "Your message is saved on this phone and will go as soon as the server is back.")); }
  }
  async function flush() {
    if (!C || C.flushing) return; var ob = outbox(); if (!ob.length) return; C.flushing = true;
    try { for (var i = 0; i < ob.length; i++) { if (!C) break;
        try { var r = await C.ctx.api("/v1/chat", {method: "POST", body: {text: ob[i].text, cid: ob[i].cid}, keepSession: true});
          setOutbox(outbox().filter(function (x) { return x.cid !== ob[i].cid; }));
          C.pending = C.pending.filter(function (x) { return x.cid !== ob[i].cid; });
          if (r && r.message && !C.msgs.some(function (m) { return m.id === r.message.id; })) { C.msgs.push(r.message); C.lastId = r.message.id; }
        } catch (e) { break; } }
      paint();
    } finally { if (C) C.flushing = false; }
  }
  async function sendMedia(kind, blob, extra) {
    var p = {cid: uid(), from: "patient", kind: kind, at: new Date().toISOString(), state: "send", localUrl: URL.createObjectURL(blob), blob: blob, extra: extra};
    C.pending.push(p); C.stick = true; paint(); return retryMedia(p);
  }
  async function retryMedia(p) {
    p.state = "send"; paint();
    try {
      var m = await upload(C.ctx, p.kind, p.blob, Object.assign({cid: p.cid}, p.extra));
      C.pending = C.pending.filter(function (x) { return x.cid !== p.cid; });
      if (m) { if (m.media && m.media.id) mediaUrl[m.media.id] = p.localUrl; if (!C.msgs.some(function (x) { return x.id === m.id; })) { C.msgs.push(m); C.lastId = m.id; } }
      C.active = Date.now(); paint(); schedule(); err("");
    } catch (e) {
      p.state = "fail"; paint();
      err(e && e.status === 413 ? (p.kind === "voice" ? T("الفويس طويل، الحد 3 دقايق.", "The voice note is too long. The limit is 3 minutes.") : T("الصورة كبيرة، جرّب صورة تانية.", "The photo is too big. Try another one.")) : T("ما اتبعتتش. اتأكد من النت ودوس «حاول تاني». لو قفلت الصفحة لازم تبعتها من الأول.", "Not sent. Check your connection and tap Try again. If you close the page you'll need to send it again."));
    }
  }

  // voice: tap the mic to start, tap again to send, or cancel
  function recMime() { var l = ["audio/webm;codecs=opus", "audio/mp4", "audio/webm", "audio/ogg;codecs=opus"]; for (var i = 0; i < l.length; i++) if (window.MediaRecorder && MediaRecorder.isTypeSupported && MediaRecorder.isTypeSupported(l[i])) return l[i]; return ""; }
  async function recStart() {
    if (!window.MediaRecorder || !navigator.mediaDevices) { err(T("الموبايل ده مش بيسجّل فويس من المتصفح. ابعت رسالة مكتوبة.", "This browser can't record voice notes. Please type your message.")); return; }
    var stream; try { stream = await navigator.mediaDevices.getUserMedia({audio: {echoCancellation: true, noiseSuppression: true}}); }
    catch (e) { err(T("محتاجين إذن الميكروفون عشان تسجّل فويس. افتح إعدادات المتصفح واسمح للموقع بالميكروفون.", "Voice notes need the microphone. Allow it for this site in your browser settings.")); return; }
    var mt = recMime(), rec = new MediaRecorder(stream, mt ? {mimeType: mt, audioBitsPerSecond: 32000} : undefined), chunks = [], t0 = Date.now();
    C.rec = {rec: rec, stream: stream, cancel: false, t0: t0};
    rec.ondataavailable = function (ev) { if (ev.data && ev.data.size) chunks.push(ev.data); };
    rec.onstop = function () {
      stream.getTracks().forEach(function (t) { t.stop(); });
      var r = C && C.rec; if (C) C.rec = null; recUi(false); if (!r || r.cancel) return;
      var dur = (Date.now() - t0) / 1000; if (dur < 1) { err(T("الفويس قصير قوي.", "That voice note is too short.")); return; }
      var blob = new Blob(chunks, {type: (rec.mimeType || mt || "audio/webm").split(";")[0]});
      sendMedia("voice", blob, {dur: dur});
    };
    rec.start(1000); recUi(true);
    C.recTick = setInterval(function () { if (!C || !C.rec) return; var s = Math.floor((Date.now() - t0) / 1000);
      var o = C.el.querySelector(".crec b"); if (o) o.textContent = Math.floor(s / 60) + ":" + ("0" + s % 60).slice(-2);
      if (s >= MAX_VOICE_SEC) recStop(false); }, 250);
  }
  function recStop(cancel) { if (!C || !C.rec) return; C.rec.cancel = !!cancel; clearInterval(C.recTick); try { C.rec.rec.stop(); } catch (e) { recUi(false); } }
  function recUi(on) {
    if (!C) return; var f = C.el.querySelector(".cf"), ta = f.querySelector("textarea"), mic = f.querySelector("[data-mic]"), pic = f.querySelector("[data-pic]"), go = f.querySelector("[data-go]");
    var box = f.querySelector(".crec");
    if (on) { ta.hidden = true; pic.hidden = true; go.hidden = true; mic.classList.add("rec"); mic.innerHTML = I.stop; mic.setAttribute("aria-label", T("ابعت الفويس", "Send voice note"));
      if (!box) { box = document.createElement("div"); box.className = "crec"; box.innerHTML = '<button type="button" data-cancel>' + T("إلغاء", "Cancel") + '</button><span>' + T("بيسجّل", "Recording") + '</span><b>0:00</b>'; f.insertBefore(box, mic); box.querySelector("[data-cancel]").onclick = function () { recStop(true); }; } }
    else { if (box) box.remove(); ta.hidden = false; pic.hidden = false; go.hidden = false; mic.classList.remove("rec"); mic.innerHTML = I.mic; mic.setAttribute("aria-label", T("سجّل فويس", "Record a voice note")); }
  }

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
    el.innerHTML = '<div id="alc" role="region" data-i18n-skip aria-label="' + T("الشات مع د. أمجد", "Chat with Dr. Amgad") + '">' +
      '<div class="ch"><img alt="" src="https://dramgadlife.github.io/3d/entry/dr-amgad.webp" onerror="this.style.visibility=\'hidden\'"><div><b>' + T("د. أمجد", "Dr. Amgad") + '</b><small>' + T("بيرد في أقرب وقت. الرسايل دي بينك وبينه بس.", "Replies as soon as he can. These messages are between you and him only.") + '</small></div></div>' +
      '<div class="cl" aria-live="polite" data-i18n-skip></div>' +
      '<div class="cerr" role="status"></div>' +
      '<form class="cf" novalidate><button type="button" class="cb" data-pic aria-label="' + T("ابعت صورة", "Send a photo") + '">' + I.img + '</button>' +
      '<textarea rows="1" maxlength="2000" placeholder="' + T("اكتب رسالتك…", "Type your message…") + '" aria-label="' + T("رسالتك", "Your message") + '"></textarea>' +
      '<button type="button" class="cb" data-mic aria-label="' + T("سجّل فويس", "Record a voice note") + '">' + I.mic + '</button>' +
      '<button type="submit" class="cb go" data-go aria-label="' + T("ابعت", "Send") + '">' + I.send + '</button>' +
      '<input type="file" accept="image/*" hidden></form>' +
      '<p class="cnote">' + T("لو عندك علامة خطر (تنميل، ضعف مفاجئ، ألم شديد بيزيد، أو ورم وسخونية) متستناش الرد وروح أقرب طوارئ.", "If you have a warning sign (numbness, sudden weakness, severe pain that keeps getting worse, or swelling with fever), don't wait for a reply: go to the nearest emergency room.") + '</p></div>';
    C = {el: el, ctx: ctx, list: el.querySelector(".cl"), msgs: [], pending: [], lastId: "", active: Date.now(), stick: true};
    outbox().forEach(function (x) { C.pending.push({cid: x.cid, from: "patient", kind: "text", text: x.text, at: x.at, state: "wait"}); });
    var f = el.querySelector(".cf"), ta = f.querySelector("textarea"), file = f.querySelector("input[type=file]");
    if (draft) ta.value = draft;
    var grow = function () { ta.style.height = "auto"; ta.style.height = Math.min(140, ta.scrollHeight) + "px"; ta.style.overflowY = ta.scrollHeight > 140 ? "auto" : "hidden"; }; ta.addEventListener("input", grow); grow();
    f.addEventListener("submit", function (e) { e.preventDefault(); var t = ta.value.trim(); if (!t) return; ta.value = ""; grow(); sendText(t); });
    ta.addEventListener("keydown", function (e) { if (e.key === "Enter" && !e.shiftKey && matchMedia("(pointer:fine)").matches) { e.preventDefault(); f.requestSubmit ? f.requestSubmit() : f.dispatchEvent(new Event("submit")); } });
    f.querySelector("[data-pic]").onclick = function () { file.click(); };
    file.onchange = async function () { var fl = file.files && file.files[0]; file.value = ""; if (!fl) return;
      if (!/^image\//.test(fl.type)) { err(T("ابعت صورة بس.", "Please send a photo.")); return; }
      try { var s = await shrink(fl); sendMedia("image", s.blob, {w: s.w, h: s.h}); } catch (e) { err(T("مش قادرين نفتح الصورة دي، جرّب صورة تانية.", "We couldn't open that photo. Try another one.")); } };
    f.querySelector("[data-mic]").onclick = function () { if (C.rec) recStop(false); else recStart(); };
    C.list.addEventListener("click", function (e) {
      var r = e.target.closest("[data-retry]"); if (r) { var p = C.pending.filter(function (x) { return x.cid === r.getAttribute("data-retry"); })[0]; if (p && p.blob) retryMedia(p); else if (p) sendText(p.text, p.cid); return; }
      var im = e.target.closest(".cm img"); if (im && im.src) { var o = document.createElement("div"); o.className = "alc-full"; o.innerHTML = '<img alt="">'; o.firstChild.src = im.src; o.onclick = function () { o.remove(); }; document.body.appendChild(o); }
    });
    C.list.addEventListener("scroll", function () { C.follow = C.list.scrollHeight - C.list.scrollTop - C.list.clientHeight < 80; }, {passive: true});
    C.list.addEventListener("load", function () { if (C && C.follow) C.list.scrollTop = C.list.scrollHeight; }, true);
    C.vis = function () { if (!document.hidden && C) { pull(false).then(flush); } }; document.addEventListener("visibilitychange", C.vis);
    paint(); pull(true).then(flush); schedule();
    setTimeout(function () { if (C && matchMedia("(pointer:fine)").matches) ta.focus(); }, 50);
  }
  function unmount() { if (!C) return; clearTimeout(C.timer); clearInterval(C.recTick); if (C.rec) recStop(true); document.removeEventListener("visibilitychange", C.vis); C = null; }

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
  addEventListener("hashchange", function () { if (location.hash.indexOf("#chat") !== 0) unmount(); navChat(); });
  setInterval(function () { if (!document.hidden) navChat(); }, 60000);

  // visit counter: one count per visit, no name and no IP kept; a random id on this device tells new visitors from returning ones
  function hit(base) {
    try {
      if (sessionStorage.getItem("alHit")) return; sessionStorage.setItem("alHit", "1");
      var vid = localStorage.getItem("alVid"); if (!vid) { vid = uid(); localStorage.setItem("alVid", vid); }
      var ref = ""; try { ref = document.referrer ? new URL(document.referrer).hostname : ""; } catch (e) {}
      if (ref === location.hostname) ref = "";
      var body = JSON.stringify({vid: vid, page: location.pathname === "/" ? (location.hash.split("?")[0] || "/") : location.pathname, ref: ref, lang: window.AL_LANG || "ar", mobile: matchMedia("(max-width:700px)").matches});
      fetch(base + "/v1/hit", {method: "POST", headers: {"Content-Type": "text/plain"}, body: body, keepalive: true, mode: "cors", credentials: "omit"}).catch(function () {});
    } catch (e) {}
  }

  window.ALChat = {v: V, mount: mount, unmount: unmount, nav: navChat, hit: hit, icon: I.chat};
})();
