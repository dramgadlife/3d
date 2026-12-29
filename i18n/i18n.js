/* Amgad Life — English layer. Arabic stays the source; when the visitor picks English, visible Arabic text is swapped from i18n/en.json.
   Text that isn't in the dictionary stays Arabic (and is listed in window.__i18nMiss for the next round of translation). */
(function () {
  var KEY = "alLang", BASE = "https://dramgadlife.github.io/3d/i18n/", V = "30", M3D = "dramgadlife.github.io/3d/";
  var framed = false; try { framed = window.top !== window; } catch (e) { framed = true; }
  var onBlog = !framed && /blogspot\.com$|^(www\.)?amgadlife\.com$/.test(location.hostname);
  var q = null; try { q = new URLSearchParams(location.search).get("lang"); } catch (e) {}
  var lang = "ar";
  if (!onBlog) lang = q === "en" ? "en" : "ar";
  else {
    try { if (q === "en" || q === "ar") localStorage.setItem(KEY, q); } catch (e) {}
    try { lang = localStorage.getItem(KEY) || "ar"; } catch (e) {}
    if (lang !== "en") lang = "ar";
  }
  window.AL_LANG = lang;
  var root = document.documentElement;

  function toggle() {
    var me = document.getElementById("navMe"); if (!me || document.getElementById("navLang")) return !!me;
    var b = document.createElement("button"); b.type = "button"; b.id = "navLang"; b.className = "btn ghost nlang"; b.setAttribute("data-i18n-skip", "");
    var lf = document.createElement("span"); lf.className = "lf"; lf.textContent = lang === "en" ? "عربي" : "English"; var ls = document.createElement("span"); ls.className = "ls"; ls.textContent = lang === "en" ? "عربي" : "EN"; b.appendChild(lf); b.appendChild(ls); b.setAttribute("lang", lang === "en" ? "ar" : "en");
    b.setAttribute("aria-label", lang === "en" ? "اقرا الموقع بالعربي" : "Read the site in English");
    b.addEventListener("click", function () { try { localStorage.setItem(KEY, lang === "en" ? "ar" : "en"); } catch (e) {} location.reload(); });
    me.parentNode.insertBefore(b, me.nextSibling);
    return true;
  }
  var st = document.createElement("style");
  st.textContent = ".nlang{flex:0 0 auto;white-space:nowrap;cursor:pointer;margin:0}.nlang .ls{display:none}@media (max-width:600px){.nlang{min-width:36px;padding-left:8px!important;padding-right:8px!important}.nlang .lf{display:none}.nlang .ls{display:inline}}html.al-en .vob{display:none!important}";
  (document.head || root).appendChild(st);
  if (onBlog) { var tries = 0; (function t() { if (!toggle() && ++tries < 60) setTimeout(t, 250); })(); }
  if (lang !== "en") return;

  // the 3D viewer pages on GitHub Pages get lang=en too, so their text switches as well
  var addLang = function (u) { if (!u || u.indexOf(M3D) < 0 || /[?&]lang=/.test(u)) return null; return u.replace(/(#.*)?$/, function (h) { return (u.split("#")[0].indexOf("?") < 0 ? "?" : "&") + "lang=en" + (h || ""); }); };
  var fix3d = function (el) {
    if (!el || el.nodeType !== 1) return;
    var list = el.matches && el.matches("iframe,a") ? [el] : [];
    if (el.querySelectorAll) list = list.concat([].slice.call(el.querySelectorAll("iframe,a")));
    list.forEach(function (n) { var at = n.tagName === "A" ? "href" : "src", v = n.getAttribute(at), u = addLang(v); if (u) n.setAttribute(at, u); });
  };
  var PREV3D = false; try { PREV3D = localStorage.getItem("al3dPreview") !== "0"; } catch (e) {}
  if (onBlog && PREV3D) new MutationObserver(function (ms) { ms.forEach(function (m) { if (m.type === "attributes") fix3d(m.target); else for (var j = 0; j < m.addedNodes.length; j++) fix3d(m.addedNodes[j]); }); })
    .observe(root, {childList: true, subtree: true, attributes: true, attributeFilter: ["src", "href"]});
  root.classList.add("al-en"); root.setAttribute("lang", "en"); if (onBlog) root.setAttribute("dir", "ltr");
  var hide = document.createElement("style"); hide.textContent = onBlog ? "html.al-en body{opacity:0}" : ""; (document.head || root).appendChild(hide);
  var show = function () { if (hide.parentNode) hide.parentNode.removeChild(hide); };
  setTimeout(show, 3000);

  var AR = /[\u0600-\u06FF]/, D = null, RX = null, miss = window.__i18nMiss = new Set();
  var norm = function (s) { return s.replace(/\s+/g, " ").replace(/^[>\s]+/, "").trim(); };
  var DIG = /[\u0660-\u0669]/g, MARKS = /[\u200E\u200F\u061C]/g, TP = [];
  function exact(k) { return D[k] != null ? D[k] : null; }
  function tpl(k) {
    for (var i = 0; i < TP.length; i++) { var m = TP[i].re.exec(k); if (!m) continue;
      var out = TP[i].out, ok = true;
      TP[i].names.forEach(function (n, j) { var v = m[j + 1], t = AR.test(v) ? one(v.trim()) : v;
        if (t == null) { if (n === "n") t = v; else ok = false; }
        out = out.split("{" + n + "}").join(t == null ? v : t); });
      if (ok) return out; }
    return null;
  }
  function one(k) { var t = exact(k); if (t == null) t = tpl(k);
    if (t == null && k.indexOf("، ") > 0) { var ps = k.split("، "), r = []; for (var i = 0; i < ps.length; i++) { var x = exact(ps[i]); if (x == null) x = tpl(ps[i]); if (x == null) return null; r.push(x); } t = r.join(", "); }
    return t; }
  function tr(s) {
    if (!s || !AR.test(s)) return s;
    var s2 = s.replace(MARKS, "").replace(DIG, function (c) { return String(c.charCodeAt(0) - 0x660); });
    if (!AR.test(s2)) return s2;
    var k = norm(s2), t = one(norm(s.replace(MARKS, ""))); if (t == null) t = one(k);
    if (t != null) return s2.replace(s2.trim(), t);
    if (RX) { var out = s2.replace(RX, function (m) { return D[m] != null ? D[m] : m; }); if (out !== s2 && !AR.test(out)) return out; }
    miss.add(k); return s;
  }
  var ATTRS = ["title", "alt", "aria-label", "placeholder"], DONE = new WeakMap();
  function walk(n) {
    if (n.nodeType === 3) { var v = n.nodeValue; if (DONE.get(n) === v) return; if (AR.test(v)) { var t = tr(v); if (t !== v) { n.nodeValue = t; DONE.set(n, t); if (!onBlog && n.parentNode && n.parentNode.style) { n.parentNode.style.direction = "ltr"; try { if (getComputedStyle(n.parentNode).textAlign === "right") n.parentNode.style.textAlign = "left"; } catch (e) {} } } } return; }
    if (n.nodeType !== 1) return;
    var tag = n.nodeName; if (tag === "SCRIPT" || tag === "STYLE" || tag === "TEXTAREA" || n.isContentEditable) return;
    if (n.closest && n.closest("[data-i18n-skip]")) return;
    for (var i = 0; i < ATTRS.length; i++) { var a = n.getAttribute && n.getAttribute(ATTRS[i]); if (a && AR.test(a)) { var ta = tr(a); if (ta !== a) n.setAttribute(ATTRS[i], ta); } }
    if (tag === "INPUT" && (n.type === "button" || n.type === "submit") && AR.test(n.value)) n.value = tr(n.value);
    for (var c = n.firstChild; c; c = c.nextSibling) walk(c);
  }
  function build(d) {
    var T = d._t || {}; Object.keys(T).forEach(function (k) { var names = []; var src = k.replace(/[.*+?^$()|[\]\\]/g, "\\$&").replace(/\{(\w+)\}/g, function (_, n) { names.push(n); return "(.+?)"; }); try { TP.push({re: new RegExp("^" + src + "$"), out: T[k], names: names}); } catch (e) {} });
    TP.sort(function (a, b) { return b.re.source.length - a.re.source.length; });
    window.AL_TR = function (x) { return D ? tr(x) : x; };
    D = d; var ks = Object.keys(d).filter(function (k) { return k.length >= 4 && k.charAt(0) !== "_"; }).sort(function (a, b) { return b.length - a.length; });
    var esc = function (s) { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); };
    try { RX = new RegExp("(?<=^|[\\s\\p{P}\\p{S}\\d])(?:" + ks.map(esc).join("|") + ")(?=$|[\\s\\p{P}\\p{S}\\d])", "gu"); } catch (e) { RX = null; }
    if (document.title && AR.test(document.title)) document.title = tr(document.title);
    walk(document.body || root);
    var pend = [], sch = false;
    new MutationObserver(function (ms) {
      for (var i = 0; i < ms.length; i++) { var m = ms[i]; if (m.type === "characterData") pend.push(m.target); else if (m.type === "attributes") pend.push(m.target); else for (var j = 0; j < m.addedNodes.length; j++) pend.push(m.addedNodes[j]); }
      if (!sch) { sch = true; Promise.resolve().then(function () { sch = false; var p = pend; pend = []; for (var k = 0; k < p.length; k++) walk(p[k]); }); }
    }).observe(document.body || root, {childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS});
    show();
  }
  var go = function () { fetch(BASE + "en.json?v=" + V, {cache: "force-cache"}).then(function (r) { return r.json(); }).then(build).catch(show); };
  if (document.body) go(); else document.addEventListener("DOMContentLoaded", go);
})();
