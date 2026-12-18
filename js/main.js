/* Abdurrahman Yusuf, portfolio v2. Vanilla JS, no dependencies. Everything here is an enhancement: the page reads fine without it. */
(function () {
  "use strict";
  window.__ay = true;

  var doc = document.documentElement;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var mq = function (q) { return window.matchMedia(q); };
  var safe = function (fn) { try { return fn(); } catch (e) { return null; } };

  /* ---------- entrance: wait for the display face so the name never swaps mid-animation ---------- */
  var started = false;
  function start() {
    if (started) return;
    started = true;
    requestAnimationFrame(function () { requestAnimationFrame(function () { doc.classList.add("ready"); }); });
  }
  if (document.fonts && document.fonts.ready) { document.fonts.ready.then(start); setTimeout(start, 900); } else { start(); }

  /* ---------- theme ---------- */
  var themeBtn = $("#theme");
  function theme() { return doc.getAttribute("data-theme") || (mq("(prefers-color-scheme: dark)").matches ? "dark" : "light"); }
  function syncTheme() {
    var t = theme();
    if (themeBtn) themeBtn.setAttribute("aria-pressed", t === "dark" ? "true" : "false");
    var m = $('meta[name="theme-color"][data-js]');
    if (!m) { m = document.createElement("meta"); m.name = "theme-color"; m.setAttribute("data-js", ""); document.head.appendChild(m); }
    m.content = t === "dark" ? "#10100e" : "#f5f3ee";
  }
  if (themeBtn) {
    themeBtn.addEventListener("click", function () {
      var next = theme() === "dark" ? "light" : "dark";
      doc.setAttribute("data-theme", next);
      safe(function () { localStorage.setItem("theme", next); });
      syncTheme();
    });
    syncTheme();
    var sys = mq("(prefers-color-scheme: dark)");
    var onSys = function () { if (!doc.getAttribute("data-theme")) syncTheme(); };
    if (sys.addEventListener) sys.addEventListener("change", onSys);
  }

  /* ---------- scroll: progress hairline, header rule, "now reading" label, current section in the nav ---------- */
  var bar = $("#bar"), prog = $("#progress");
  var now = $("#now"), nowNo = $("#now-no"), nowT = $("#now-t");
  var sections = $$("[data-section]");
  var navLinks = $$(".main-nav a");
  var navMap = {};
  navLinks.forEach(function (a) { navMap[a.getAttribute("href")] = a; });
  var curKey = null, curNav = null, ticking = false;

  function tops() {
    return sections.map(function (s) { return s.getBoundingClientRect().top; });
  }
  function onScroll() {
    ticking = false;
    // read first, write after: keeps the scroll handler free of forced layouts
    var y = window.pageYOffset || doc.scrollTop || 0;
    var max = doc.scrollHeight - window.innerHeight;
    var t = tops(), pick = 0, i;
    var probe = Math.max(96, window.innerHeight * 0.32);
    for (i = 0; i < sections.length; i++) { if (t[i] <= probe) pick = i; }
    // at the very bottom, the last section wins even when it is short
    if (max > 0 && y >= max - 4) pick = sections.length - 1;

    if (prog) prog.style.transform = "scaleX(" + (max > 0 ? Math.min(1, Math.max(0, y / max)) : 0).toFixed(4) + ")";
    if (bar) bar.classList.toggle("on", y > 8);

    var s = sections[pick];
    var key = s.id || "top";
    if (key !== curKey) {
      curKey = key;
      if (nowNo && nowT) {
        nowNo.textContent = s.getAttribute("data-no") || "";
        nowT.textContent = s.getAttribute("data-title") || s.getAttribute("data-label") || "";
        if (now) { now.classList.remove("swap"); void now.offsetWidth; now.classList.add("swap"); }
      }
      // nav: highlight the top-level section the current one lives in
      var top = s.closest("section[id]");
      var href = top && top.id !== "top" ? "#" + top.id : null;
      var link = href ? navMap[href] : null;
      if (link !== curNav) {
        if (curNav) curNav.removeAttribute("aria-current");
        if (link) link.setAttribute("aria-current", "true");
        curNav = link;
      }
    }
  }
  function req() { if (!ticking) { ticking = true; requestAnimationFrame(onScroll); } }
  window.addEventListener("scroll", req, { passive: true });
  window.addEventListener("resize", req, { passive: true });
  onScroll();

  /* ---------- reveal on scroll ---------- */
  var rv = $$("[data-rv]");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); } });
    }, { threshold: 0.1, rootMargin: "0px 0px -5% 0px" });
    rv.forEach(function (el) { io.observe(el); });
  } else {
    rv.forEach(function (el) { el.classList.add("in"); });
  }

  /* ---------- mobile menu ---------- */
  var menuBtn = $("#menu-btn"), menu = $("#menu");
  function setMenu(open) {
    if (!menu || !menuBtn) return;
    menu.hidden = !open;
    menuBtn.setAttribute("aria-expanded", open ? "true" : "false");
    var u = $("use", menuBtn);
    if (u) u.setAttribute("href", open ? "#i-x" : "#i-menu");
  }
  if (menuBtn && menu) {
    menuBtn.addEventListener("click", function () { setMenu(menu.hidden); });
    menu.addEventListener("click", function (e) { if (e.target.closest("a")) setMenu(false); });
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && !menu.hidden) { setMenu(false); menuBtn.focus(); }
    });
    var wide = mq("(min-width: 721px)");
    var onWide = function (e) { if (e.matches) setMenu(false); };
    if (wide.addEventListener) wide.addEventListener("change", onWide);
  }

  /* ---------- lightbox ---------- */
  var lb = $("#lb");
  if (lb && typeof lb.showModal === "function") {
    var stage = $(".lb-stage", lb);
    var stageImg = document.createElement("img");
    stageImg.alt = "";
    stage.appendChild(stageImg);
    var lbId = $(".lb-id", lb), lbText = $(".lb-text", lb), lbN = $(".lb-n", lb);
    var navBtns = $(".lb-nav", lb);
    var group = [], at = 0, opener = null, token = 0;

    function preload(i) {
      var b = group[(i + group.length) % group.length];
      if (b) { var im = new Image(); im.decoding = "async"; im.src = b.getAttribute("data-full"); }
    }
    function show(i, animate) {
      at = (i + group.length) % group.length;
      var b = group[at];
      var full = b.getAttribute("data-full");
      var thumb = $("img", b);
      var cap = b.getAttribute("data-cap") || "";
      var my = ++token;
      lbId.textContent = b.getAttribute("data-id") || "";
      lbText.textContent = cap;
      lbN.textContent = (at + 1) + " / " + group.length;
      stageImg.alt = cap;
      // show the picture that is already on screen at once, then swap in the large file when it has arrived
      if (thumb) stageImg.src = thumb.currentSrc || thumb.src;
      var big = new Image();
      big.onload = function () { if (my === token) stageImg.src = full; };
      big.src = full;
      if (animate !== false) { stageImg.style.animation = "none"; void stageImg.offsetWidth; stageImg.style.animation = ""; }
      if (group.length > 1) { preload(at + 1); preload(at - 1); }
    }
    function openLb(btn) {
      var g = btn.closest(".gallery");
      group = g ? $$(".zoom", g) : [btn];
      opener = btn;
      navBtns.hidden = group.length < 2;
      lbN.hidden = group.length < 2;
      doc.classList.add("lb-open");
      show(group.indexOf(btn));
      lb.showModal();
    }
    function closeLb() { if (lb.open) lb.close(); }

    document.addEventListener("click", function (e) {
      var z = e.target.closest && e.target.closest(".zoom");
      if (z) { openLb(z); }
    });
    lb.addEventListener("click", function (e) {
      var t = e.target;
      var act = t.closest && t.closest("[data-lb]");
      if (act) {
        var a = act.getAttribute("data-lb");
        if (a === "close") closeLb(); else if (a === "next") show(at + 1); else if (a === "prev") show(at - 1);
        return;
      }
      if (t === lb || t.classList.contains("lb-in") || t.classList.contains("lb-stage")) closeLb();
    });
    lb.addEventListener("keydown", function (e) {
      if (e.key === "ArrowRight") { e.preventDefault(); show(at + 1); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); show(at - 1); }
      else if (e.key === "Home") { e.preventDefault(); show(0); }
      else if (e.key === "End") { e.preventDefault(); show(group.length - 1); }
    });
    lb.addEventListener("close", function () {
      doc.classList.remove("lb-open");
      stageImg.removeAttribute("src");
      if (opener) { opener.focus({ preventScroll: true }); opener = null; }
    });
    // swipe
    var sx = 0, sy = 0, sid = null;
    stage.addEventListener("pointerdown", function (e) { if (e.pointerType === "mouse") return; sid = e.pointerId; sx = e.clientX; sy = e.clientY; });
    stage.addEventListener("pointerup", function (e) {
      if (sid !== e.pointerId) return;
      sid = null;
      var dx = e.clientX - sx, dy = e.clientY - sy;
      if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.5 && group.length > 1) show(at + (dx < 0 ? 1 : -1));
    });
    stage.addEventListener("pointercancel", function () { sid = null; });
  } else {
    // very old browsers: figures open the large file in a new tab
    $$(".zoom").forEach(function (b) {
      b.addEventListener("click", function () { window.open(b.getAttribute("data-full"), "_blank", "noopener"); });
    });
  }
})();
