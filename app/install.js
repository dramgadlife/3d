/* Amgad Life — install the blog like an app.
   - A floating "Amgad Life app" bar for every visitor (corner on desktop; it sits above the page's own bottom bars and steps aside whenever a button would be under it). Hidden once installed, or for 7 days after × .
   - The «حسابي» card and the footer get the same look.
   - Chrome/Edge/Android: the browser's own install window. iPhone/iPad: short Safari steps. Other browsers: menu steps. */
(function () {
  if (window.__alPwa) return; window.__alPwa = 2;
  var en = window.AL_LANG === "en", dp = null, ICON = "https://dramgadlife.github.io/3d/app/icon-192.png", HIDE = "alPwaHide";
  var T = en ? {
    name: "Amgad Life app", sub: "Opens in one tap", btn: "Install", foot: "Install the Amgad Life app",
    title: "Install Amgad Life", close: "Close",
    ios: ["Open the site in Safari", "Tap the Share button (square with an arrow)", "Choose «Add to Home Screen», then «Add»"],
    other: ["Open the browser menu (⋮)", "Choose «Install app» or «Add to Home screen»"],
    done: "The app is already installed on this device ✓", ok: "OK"
  } : {
    name: "تطبيق Amgad Life", sub: "افتحه بلمسة زي أي أبليكيشن", btn: "تثبيت", foot: "نزّل تطبيق Amgad Life",
    title: "نزّل Amgad Life على موبايلك", close: "إغلاق",
    ios: ["افتح الموقع من Safari", "دوس على زرار المشاركة (المربع اللي فيه سهم)", "اختار «إضافة إلى الشاشة الرئيسية» وبعدين «إضافة»"],
    other: ["افتح قايمة المتصفح (⋮)", "اختار «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية»"],
    done: "التطبيق متثبّت على الجهاز ده ✓", ok: "تمام"
  };
  var INST = "alPwaInst";
  try { if (/[?&]source=app\b/.test(location.search)) localStorage.setItem(INST, "1"); } catch (e) {}
  var standalone = function () { try { return ["standalone", "fullscreen", "minimal-ui", "window-controls-overlay"].some(function (m) { return matchMedia("(display-mode: " + m + ")").matches; }) || navigator.standalone === true || document.referrer.indexOf("android-app://") === 0 || localStorage.getItem(INST) === "1"; } catch (e) { return false; } };
  var ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  var hidden = function () { try { var t = +localStorage.getItem(HIDE) || 0; return Date.now() - t < 7 * 864e5; } catch (e) { return false; } };
  /* the browser offers this only while the app is NOT installed: it overrules our saved "installed" mark (the visitor removed the app) */
  addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); dp = e; try { localStorage.removeItem(INST); } catch (x) {} sync(); place(); });
  addEventListener("appinstalled", function () { dp = null; try { localStorage.setItem(INST, "1"); } catch (e) {} sync(); });

  var G = "linear-gradient(135deg,#f6e0a0 0%,#e2c27a 45%,#b8913f 100%)";
  var st = document.createElement("style");
  st.textContent =
    ".alpwa-x{all:unset;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center}" +
    ".alpwa-ic{width:44px;height:44px;border-radius:12px;flex:0 0 auto;box-shadow:0 0 0 1px rgba(226,194,122,.45),0 4px 14px rgba(0,0,0,.5);background:#0d0f10}" +
    ".alpwa-tx{flex:1 1 auto;min-width:0;display:flex;flex-direction:column;gap:3px;line-height:1.3}" +
    ".alpwa-tx b{font-weight:700;font-size:var(--fs-sec,.84375rem);color:#f2efe8}" +
    ".alpwa-tx small{font-size:var(--fs-cap,.75rem);color:rgba(242,239,232,.68);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}" +
    ".alpwa-go{flex:0 0 auto;height:44px;padding:0 14px;border-radius:12px;background:" + G + ";color:#141414;font-weight:800;font-size:var(--fs-btn,.9375rem);cursor:pointer;box-shadow:0 4px 14px rgba(226,194,122,.28)}" +
    ".alpwa-go:active{transform:scale(.97)}" +
    ".alpwa-cl{flex:0 0 auto;width:44px;height:44px;border-radius:50%;color:rgba(242,239,232,.6);font-size:18px;line-height:1;cursor:pointer}" +
    ".alpwa-cl:hover{color:#f2efe8;background:rgba(255,255,255,.06)}" +
    /* floating bar */
    ".alpwa-bar{position:fixed;z-index:2147482000;left:12px;right:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));max-width:440px;margin:0 auto;display:flex;align-items:center;gap:12px;padding:10px 10px 10px 12px;border-radius:18px;" +
    "background:linear-gradient(180deg,rgba(28,31,33,.97),rgba(17,19,20,.97));border:1px solid rgba(226,194,122,.4);box-shadow:0 12px 36px rgba(0,0,0,.55);font-family:inherit;" +
    "transform:translateY(calc(100% + 30px));opacity:0;transition:transform .45s cubic-bezier(.2,.8,.2,1),opacity .3s;pointer-events:none}" +
    ".alpwa-bar.on{transform:none;opacity:1;pointer-events:auto}" +
    "@media (min-width:900px){.alpwa-bar{left:20px;right:auto;bottom:20px;width:380px;margin:0}}" +
    /* account card + footer row */
    "button.card[data-pwa].alpwa-card:not([hidden]){display:flex!important;align-items:center;gap:12px;width:100%;text-align:start;font:inherit;color:inherit;cursor:pointer;border-color:rgba(226,194,122,.4)!important;background:linear-gradient(180deg,rgba(226,194,122,.08),rgba(226,194,122,.02))!important}" +
    ".alpwa-card .alpwa-go{pointer-events:none}[data-pwa][hidden],.alpwa-f[hidden],.alpwa-bar[hidden]{display:none!important}" +
    ".alpwa-f{display:flex;justify-content:center;margin:18px 0 8px}" +
    ".alpwa-fb{display:inline-flex;align-items:center;gap:10px;height:50px;padding:0 18px 0 8px;border-radius:14px;border:1px solid rgba(226,194,122,.5);background:rgba(226,194,122,.07);color:#e2c27a;font-weight:700;font-size:var(--fs-btn,.9375rem);cursor:pointer}" +
    ".alpwa-fb img{width:32px;height:32px;border-radius:9px}" +
    ".alpwa-fb:hover{background:rgba(226,194,122,.13)}" +
    /* steps sheet */
    ".alpwa-m{position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.62);display:flex;align-items:flex-end;justify-content:center;padding:16px}" +
    "@media (min-width:900px){.alpwa-m{align-items:center}}" +
    ".alpwa-m>div{max-width:400px;width:100%;background:#151819;color:#f2efe8;border:1px solid rgba(226,194,122,.35);border-radius:20px;padding:20px;font:var(--fs-body,.9375rem)/1.6 system-ui,sans-serif;box-shadow:0 20px 50px rgba(0,0,0,.6)}" +
    ".alpwa-mh{display:flex;align-items:center;gap:12px;margin-bottom:12px}.alpwa-mh h3{margin:0;font-size:var(--fs-section,1.03125rem);color:#e2c27a}" +
    ".alpwa-m ol{margin:0;padding:0;list-style:none;counter-reset:s}.alpwa-m li{counter-increment:s;display:flex;gap:10px;align-items:flex-start;margin:8px 0}" +
    ".alpwa-m li:before{content:counter(s);flex:0 0 24px;height:24px;border-radius:50%;background:" + G + ";color:#141414;font-weight:800;font-size:var(--fs-sec,.84375rem);display:flex;align-items:center;justify-content:center;margin-top:1px}" +
    ".alpwa-m p{margin:0}.alpwa-ok{width:100%;height:44px;margin-top:16px;border-radius:12px;background:" + G + ";color:#141414;font-weight:800;font-size:var(--fs-btn,.9375rem);cursor:pointer}";
  (document.head || document.documentElement).appendChild(st);

  function el(tag, cls, txt) { var e = document.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }
  function icon(cls) { var i = el("img", cls || "alpwa-ic"); i.src = ICON; i.alt = ""; i.decoding = "async"; return i; }
  function texts() { var t = el("span", "alpwa-tx"); t.appendChild(el("b", "", T.name)); t.appendChild(el("small", "", T.sub)); return t; }

  function sheet(steps) {
    var m = el("div", "alpwa-m"); m.setAttribute("data-i18n-skip", ""); m.setAttribute("data-ov", ""); m.dir = en ? "ltr" : "rtl";
    var b = el("div"), h = el("div", "alpwa-mh"); h.appendChild(icon()); h.appendChild(el("h3", "", T.title)); b.appendChild(h);
    if (typeof steps === "string") b.appendChild(el("p", "", steps));
    else { var ol = el("ol"); steps.forEach(function (s) { ol.appendChild(el("li", "", s)); }); b.appendChild(ol); }
    var ok = el("button", "alpwa-x alpwa-ok", T.ok); ok.type = "button"; b.appendChild(ok); m.appendChild(b);
    m.addEventListener("click", function (e) { if (e.target === m || e.target === ok) m.remove(); });
    document.body.appendChild(m);
  }
  function go() {
    if (standalone()) return sheet(T.done);
    if (dp) { var d = dp; dp = null; d.prompt(); d.userChoice && d.userChoice.then(function (c) { if (c && c.outcome === "accepted") { try { localStorage.setItem(INST, "1"); } catch (e) {} sync(); hideBar(); } }).catch(function () {}); return; }
    sheet(ios ? T.ios : T.other);
  }
  document.addEventListener("click", function (e) {
    var t = e.target; if (!t || !t.closest) return;
    if (t.closest(".alpwa-cl")) { e.preventDefault(); e.stopPropagation(); try { localStorage.setItem(HIDE, String(Date.now())); } catch (x) {} hideBar(); return; }
    if (t.closest("[data-pwa]")) { e.preventDefault(); go(); }
  }, true);

  /* floating bar */
  var bar = null;
  function hideBar() { if (bar) { bar.classList.remove("on"); var b = bar; bar = null; setTimeout(function () { b.remove(); }, 500); } room(); }
  function makeBar() {
    if (bar || standalone() || hidden() || !document.body) return;
    bar = el("div", "alpwa-bar"); bar.setAttribute("data-i18n-skip", ""); bar.dir = en ? "ltr" : "rtl"; bar.setAttribute("role", "region"); bar.setAttribute("aria-label", T.name);
    var cl = el("button", "alpwa-x alpwa-cl", "×"); cl.type = "button"; cl.setAttribute("aria-label", T.close);
    var gb = el("button", "alpwa-x alpwa-go", T.btn); gb.type = "button"; gb.setAttribute("data-pwa", "");
    bar.appendChild(icon()); bar.appendChild(texts()); bar.appendChild(gb); bar.appendChild(cl);
    document.body.appendChild(bar);
  }
  /* height taken by the page's own bars fixed at the bottom (measured, no class list): the install bar sits above them */
  function floor() {
    var f = 0, l = document.body.children;
    for (var i = 0; i < l.length; i++) {
      var e = l[i]; if (e === bar || /\balpwa-/.test(e.className)) continue;
      var c = getComputedStyle(e); if (c.position !== "fixed" || c.display === "none" || c.visibility === "hidden") continue;
      var h = e.offsetHeight, b = parseFloat(c.bottom);
      if (h && h < innerHeight * 0.6 && b >= 0 && b < 40) f = Math.max(f, b + h);
    }
    return f;
  }
  /* how far up from the bottom edge the bar reaches (0 when it is not displayed) */
  function reach() { return bar && bar.offsetHeight ? parseFloat(getComputedStyle(bar).bottom) + bar.offsetHeight : 0; }
  /* would a button be under the bar? (test its resting rectangle; [data-over-bar] moves up by itself) */
  function blocked() {
    var r = reach(); if (!r) return false;
    var x = bar.offsetLeft, w = bar.offsetWidth, h = bar.offsetHeight, top = innerHeight - r, v = bar.style.visibility, hit = false;
    bar.style.visibility = "hidden";
    for (var i = 0; i <= 8 && !hit; i++) for (var j = 0; j <= 4 && !hit; j++) {
      var e = document.elementFromPoint(x + 2 + (w - 4) * i / 8, top + 2 + (h - 4) * j / 4);
      hit = !!(e && e.closest && e.closest("a,button,[role=button],input,select,textarea,summary") && !e.closest("[data-over-bar]"));
    }
    bar.style.visibility = v; return hit;
  }
  /* room under the page so the bar never hides the last lines, and --alpwa-h for whatever floats above it */
  function room() {
    var b = document.body; if (!b) return;
    var r = Math.ceil(reach()), on = r && bar.classList.contains("on") ? r + "px" : "0px", d = document.documentElement.style;
    if (d.getPropertyValue("--alpwa-h") !== on) d.setProperty("--alpwa-h", on);
    if (r) { if (!b.hasAttribute("data-alpwa-pb")) b.setAttribute("data-alpwa-pb", b.style.paddingBottom || ""); if (b.style.paddingBottom !== r + "px") b.style.paddingBottom = r + "px"; }
    else if (b.hasAttribute("data-alpwa-pb")) { b.style.paddingBottom = b.getAttribute("data-alpwa-pb"); b.removeAttribute("data-alpwa-pb"); }
  }
  function place() {
    if (standalone() || hidden()) return hideBar();
    var sp = document.getElementById("alsplash"); if (sp && !sp.classList.contains("out") && getComputedStyle(sp).display !== "none") { if (bar) bar.classList.remove("on"); room(); return; }
    makeBar(); if (!bar) return;
    var f = floor(), at = f ? Math.ceil(f) + 8 + "px" : "";
    if (bar.style.bottom !== at) bar.style.bottom = at;
    var show = !blocked();
    if (show) requestAnimationFrame(function () { if (bar) { bar.classList.add("on"); room(); } });
    else bar.classList.remove("on");
    room();
  }
  var tk = false; function later() { if (!tk) { tk = true; setTimeout(function () { tk = false; place(); }, 120); } }
  addEventListener("scroll", later, {passive: true});
  addEventListener("resize", later);
  addEventListener("hashchange", later);
  document.addEventListener("transitionend", function (e) { if (bar && !bar.contains(e.target)) later(); });

  /* «حسابي» card and footer row */
  function upgrade() {
    var l = document.querySelectorAll("button.card[data-pwa]:not(.alpwa-card)");
    for (var i = 0; i < l.length; i++) {
      var c = l[i]; c.classList.add("alpwa-card"); c.setAttribute("data-i18n-skip", ""); c.textContent = "";
      var gb = el("span", "alpwa-x alpwa-go", T.btn);
      c.appendChild(icon()); c.appendChild(texts()); c.appendChild(gb);
    }
  }
  function foot() {
    if (document.querySelector(".alpwa-f")) return;
    var f = document.querySelector("footer, [role=contentinfo]"); if (!f) return;
    var w = el("div", "alpwa-f"); w.setAttribute("data-i18n-skip", "");
    var b = el("button", "alpwa-x alpwa-fb"); b.type = "button"; b.setAttribute("data-pwa", "");
    b.appendChild(icon("")); b.appendChild(el("span", "", T.foot)); w.appendChild(b); f.insertBefore(w, f.firstChild);
  }
  function sync() {
    var on = standalone(); upgrade(); foot();
    var l = document.querySelectorAll("[data-pwa]"); for (var i = 0; i < l.length; i++) { var n = l[i].closest(".alpwa-f") || l[i]; if (!l[i].closest(".alpwa-bar")) n.hidden = on; }
    if (on) hideBar();
  }
  var pend = false;
  function boot() { sync(); var tries = 0; setTimeout(function loop() { place(); if (++tries < 14) setTimeout(loop, 1500); }, 1500); new MutationObserver(function (l) {
    /* a bar opening, closing or redrawing anywhere on the page moves the install bar */
    var child = false, other = false;
    for (var i = 0; i < l.length; i++) { if (bar && bar.contains(l[i].target)) continue; other = true; if (l[i].type === "childList") child = true; }
    if (other) later();
    if (child && !pend) { pend = true; requestAnimationFrame(function () { pend = false; sync(); }); }
  }).observe(document.body, {childList: true, subtree: true, attributes: true, attributeFilter: ["class", "hidden"]}); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
