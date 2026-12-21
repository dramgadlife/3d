/* Amgad Life — «نزّل التطبيق»: install the blog like an app (Chrome/Edge prompt; iPhone and other browsers get short steps). */
(function () {
  if (window.__alPwa) return; window.__alPwa = 1;
  var en = window.AL_LANG === "en", dp = null;
  var T = en ? {
    btn: "Install the app", title: "Install Amgad Life",
    ios: "On iPhone or iPad, open the site in Safari, tap the Share button (the square with an arrow), then «Add to Home Screen».",
    other: "Open the browser menu (⋮) and choose «Install app» or «Add to Home screen».",
    done: "The app is already installed on this device ✓", ok: "OK"
  } : {
    btn: "نزّل التطبيق", title: "نزّل أمجد لايف على موبايلك",
    ios: "على الآيفون أو الآيباد: افتح الموقع من Safari، ودوس على زرار المشاركة (المربع اللي فيه سهم)، وبعدين «إضافة إلى الشاشة الرئيسية».",
    other: "افتح قايمة المتصفح (⋮) واختار «تثبيت التطبيق» أو «إضافة إلى الشاشة الرئيسية».",
    done: "التطبيق متثبّت على الجهاز ده ✓", ok: "تمام"
  };
  var standalone = function () { try { return matchMedia("(display-mode: standalone)").matches || navigator.standalone === true; } catch (e) { return false; } };
  var ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  addEventListener("beforeinstallprompt", function (e) { e.preventDefault(); dp = e; });
  addEventListener("appinstalled", function () { dp = null; sync(); });
  var st = document.createElement("style");
  st.textContent = "button.card[data-pwa]{display:block;width:100%;text-align:inherit;font:inherit;color:inherit;cursor:pointer}" +
    ".alpwa-f{text-align:center;margin:14px 0 4px}.alpwa-b{display:inline-flex;align-items:center;gap:8px;height:40px;padding:0 16px;border-radius:12px;border:1px solid rgba(226,194,122,.55);background:rgba(226,194,122,.1);color:#e2c27a;font:600 14px/1 inherit;cursor:pointer}" +
    ".alpwa-m{position:fixed;inset:0;z-index:2147483000;background:rgba(0,0,0,.6);display:flex;align-items:flex-end;justify-content:center;padding:16px}" +
    ".alpwa-m>div{max-width:420px;width:100%;background:#15181a;color:#f2efe8;border:1px solid rgba(226,194,122,.35);border-radius:16px;padding:18px 18px 14px;font:15px/1.6 system-ui,sans-serif}" +
    ".alpwa-m h3{margin:0 0 8px;font-size:17px;color:#e2c27a}.alpwa-m button{margin-top:12px;width:100%;height:42px;border:0;border-radius:12px;background:#e2c27a;color:#111;font:700 15px/1 system-ui,sans-serif;cursor:pointer}";
  (document.head || document.documentElement).appendChild(st);
  function sheet(msg) {
    var m = document.createElement("div"); m.className = "alpwa-m"; m.setAttribute("data-i18n-skip", "");
    m.dir = en ? "ltr" : "rtl";
    var b = document.createElement("div"), h = document.createElement("h3"), p = document.createElement("p"), ok = document.createElement("button");
    h.textContent = T.title; p.textContent = msg; ok.type = "button"; ok.textContent = T.ok;
    b.appendChild(h); b.appendChild(p); b.appendChild(ok); m.appendChild(b);
    m.addEventListener("click", function (e) { if (e.target === m || e.target === ok) m.remove(); });
    document.body.appendChild(m);
  }
  function go() {
    if (standalone()) return sheet(T.done);
    if (dp) { var d = dp; dp = null; d.prompt(); return; }
    sheet(ios ? T.ios : T.other);
  }
  document.addEventListener("click", function (e) {
    var b = e.target && e.target.closest && e.target.closest("[data-pwa]");
    if (b) { e.preventDefault(); go(); }
  });
  function sync() { var on = standalone(); var l = document.querySelectorAll("[data-pwa]"); for (var i = 0; i < l.length; i++) l[i].hidden = on; }
  function foot() {
    if (document.querySelector(".alpwa-f")) return;
    var f = document.querySelector("footer, [role=contentinfo]"); if (!f) return;
    var w = document.createElement("p"); w.className = "alpwa-f"; w.setAttribute("data-i18n-skip", "");
    var b = document.createElement("button"); b.type = "button"; b.className = "alpwa-b"; b.setAttribute("data-pwa", "");
    b.textContent = "📲 " + T.btn; w.appendChild(b); f.insertBefore(w, f.firstChild); sync();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", foot); else foot();
  new MutationObserver(sync).observe(document.documentElement, {childList: true, subtree: true});
})();
