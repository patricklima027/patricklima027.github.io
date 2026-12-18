/* Gracie Knoxville, v2 plataforma: grade semanal clicavel, reserva de aula e aula particular.
   Prévia: nada e enviado para lugar nenhum; ao enviar aparece a confirmação de demonstração. */
(function () {
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var reduce = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var DAY = { mon: "Monday", tue: "Tuesday", wed: "Wednesday", thu: "Thursday", fri: "Friday", sat: "Saturday" };
  var BELT = { none: "No belt yet", white: "White", blue: "Blue", purple: "Purple", brown: "Brown", black: "Black" };
  var ORDER = ["mon", "tue", "wed", "thu", "fri", "sat"];

  function val(form, name) { var el = form.elements[name]; return el ? (el.value || "") : ""; }
  function checked(form, name) { var el = form.querySelector('input[name="' + name + '"]:checked'); return el ? el.value : ""; }
  function go(el) { if (el) el.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" }); }
  function setSum(root, key, text) { var n = $('[data-sum="' + key + '"]', root); if (n) n.textContent = text || "—"; }

  /* ---------- grade semanal ---------- */
  var wk = $("#classes");
  var slots = wk ? $$(".slot", wk) : [];
  var tabs = wk ? $$(".wk-tab", wk) : [];
  var days = wk ? $$(".wk-day", wk) : [];
  var todayId = (function () {
    try {
      var w = new Intl.DateTimeFormat("en-US", { weekday: "short", timeZone: "America/New_York" }).format(new Date()).toLowerCase().slice(0, 3);
      return ORDER.indexOf(w) > -1 ? w : "mon";
    } catch (x) { return "mon"; }
  })();
  var realToday = (function () {
    try { var w = new Intl.DateTimeFormat("en-US", { weekday: "short", timeZone: "America/New_York" }).format(new Date()).toLowerCase().slice(0, 3); return ORDER.indexOf(w) > -1 ? w : ""; } catch (x) { return ""; }
  })();
  function showDay(id) {
    days.forEach(function (d) { d.classList.toggle("is-on", d.getAttribute("data-day") === id); });
    tabs.forEach(function (t) { t.setAttribute("aria-pressed", t.getAttribute("data-day") === id ? "true" : "false"); });
  }
  if (wk) {
    showDay(todayId === "wed" || todayId === "fri" ? "tue" : todayId);
    if (realToday) { var h = $('.wk-day[data-day="' + realToday + '"] .wk-today', wk); if (h) h.hidden = false; }
    tabs.forEach(function (t) { t.addEventListener("click", function () { showDay(t.getAttribute("data-day")); }); });
    $$('input[name="wkf"]', wk).forEach(function (r) {
      r.addEventListener("change", function () {
        var f = checked(wk, "wkf");
        slots.forEach(function (s) { var a = s.getAttribute("data-aud"); s.parentNode.hidden = !(f === "all" || a === "all" || a === f); });
        days.forEach(function (d) {
          var list = $(".wk-list", d), none = $(".wk-none", d);
          if (!list) return;
          none.hidden = $$("li:not([hidden])", list).length > 0;
        });
      });
    });
  }

  /* ---------- confirmação de demonstração (nada e enviado) ---------- */
  function demoForm(form, done, hooks) {
    var err = $(".pf-err", form);
    var sub = $('[form="' + form.id + '"]');
    function fail(msg, el) {
      err.textContent = msg; err.hidden = false;
      if (el) { try { el.focus(); } catch (x) {} el.setAttribute("aria-invalid", "true"); }
    }
    function clear() { err.hidden = true; $$("[aria-invalid]", form).forEach(function (n) { n.removeAttribute("aria-invalid"); }); }
    form.addEventListener("input", clear); form.addEventListener("change", clear);
    form.addEventListener("submit", function (ev) {
      ev.preventDefault(); clear();
      var bad = hooks.validate(form, fail);
      if (bad) return;
      var recap = $("[data-recap]", done);
      recap.innerHTML = "";
      hooks.recap(form).forEach(function (row) {
        var d = document.createElement("div"), a = document.createElement("dt"), b = document.createElement("dd");
        a.textContent = row[0]; b.textContent = row[1]; d.appendChild(a); d.appendChild(b); recap.appendChild(d);
      });
      form.hidden = true;
      var side = form.parentNode.querySelector(".bk-side"); if (side) side.hidden = true;
      done.hidden = false; go(done.closest("section")); done.focus({ preventScroll: true });
    });
    $("[data-edit]", done).addEventListener("click", function () {
      done.hidden = true; form.hidden = false; var side = form.parentNode.querySelector(".bk-side"); if (side) side.hidden = false;
      var f = $("input,select", form); if (f) f.focus({ preventScroll: true });
    });
    $("[data-reset]", done).addEventListener("click", function () {
      form.reset(); done.hidden = true; form.hidden = false; var side = form.parentNode.querySelector(".bk-side"); if (side) side.hidden = false;
      if (hooks.reset) hooks.reset(); go(done.closest("section"));
    });
  }
  function contactOk(form, fail) {
    if (!val(form, "name").trim()) { fail("Add your name so the gym knows who to reply to.", form.elements.name); return false; }
    var ph = val(form, "phone").replace(/\D/g, ""), em = val(form, "email").trim();
    if (!ph && !em) { fail("Add a phone number or an e-mail so the gym can reply.", form.elements.phone); return false; }
    if (ph && ph.length < 7) { fail("That phone number looks short. Check it and try again.", form.elements.phone); return false; }
    if (em && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(em)) { fail("That e-mail does not look right. Check it and try again.", form.elements.email); return false; }
    return true;
  }

  /* ---------- reserva de aula ---------- */
  var bk = $("#bk-form");
  if (bk) {
    var side = $("#book .bk-side"), done = $("#bk-done");
    var selC = bk.elements["class"], selD = bk.elements.day, selT = bk.elements.time, age = bk.elements.age;
    var allOpts = $$("optgroup option", selC).map(function (o) { return { v: o.value, t: o.textContent, a: o.getAttribute("data-aud"), g: o.parentNode.label }; });
    var groups = {};
    function classSlots(c, d) { return slots.filter(function (s) { return (!c || c === "help" || s.getAttribute("data-class") === c) && (!d || s.getAttribute("data-day") === d); }); }
    function who() { return checked(bk, "who"); }
    function rebuildClasses(keep) {
      var w = who(), cur = keep != null ? keep : selC.value;
      selC.innerHTML = '<option value="">Choose a class</option><option value="help">Not sure, help me choose</option>';
      ["Kids", "Adults", "All ages"].forEach(function (g) {
        var items = allOpts.filter(function (o) {
          if (o.g !== g) return false;
          if (w === "kid") return o.a !== "adult";
          if (w === "adult") return o.a !== "kids";
          return true;
        });
        if (!items.length) return;
        var og = document.createElement("optgroup"); og.label = g;
        items.forEach(function (o) { var op = document.createElement("option"); op.value = o.v; op.textContent = o.t; og.appendChild(op); });
        selC.appendChild(og);
      });
      selC.value = cur; if (selC.value !== cur) selC.value = "";
    }
    function refreshDays() {
      var c = selC.value;
      $$("option", selD).forEach(function (o) {
        if (!o.value) return;
        var any = classSlots(c, o.value).length > 0 || c === "help";
        o.disabled = !any && !!c && c !== "help";
        o.textContent = DAY[o.value] + (c && c !== "help" && !classSlots(c, o.value).length ? " (no class)" : "");
      });
      if (selD.value && selD.options[selD.selectedIndex].disabled) selD.value = "";
    }
    function refreshTimes(keep) {
      var c = selC.value, d = selD.value, cur = keep != null ? keep : selT.value;
      selT.innerHTML = "";
      function add(v, t) { var o = document.createElement("option"); o.value = v; o.textContent = t; selT.appendChild(o); }
      if (!c || !d) { add("", "Pick a class and day first"); selT.disabled = false; return; }
      if (c === "help") { add("any", "Any time that day"); selT.value = "any"; return; }
      var m = classSlots(c, d);
      if (m.length !== 1) add("", "Choose a time");
      m.forEach(function (s) { add(s.getAttribute("data-time"), s.getAttribute("data-time")); });
      selT.value = cur; if (selT.value !== cur && m.length !== 1) selT.value = "";
    }
    function ageHint() {
      var h = $("#bk-age-hint"), n = parseInt(age.value, 10), c = selC.value; h.textContent = "";
      if (!n) return;
      if (c === "little" && (n < 5 || n > 7)) h.textContent = "Little Champs is for ages 5–7. The gym can suggest a better fit.";
      else if (c === "jr" && (n < 8 || n > 13)) h.textContent = "Jr. Grapplers is for ages 8–13. The gym can suggest a better fit.";
      else if ((c === "comb" || c === "reflex" || c === "master" || c === "spar") && n < 14) h.textContent = "This is an adult class. The kids classes may fit better.";
    }
    function mark() {
      var c = selC.value, d = selD.value, t = selT.value;
      slots.forEach(function (s) {
        var on = c && c !== "help" && s.getAttribute("data-class") === c && s.getAttribute("data-day") === d && s.getAttribute("data-time") === t;
        s.setAttribute("aria-pressed", on ? "true" : "false");
      });
    }
    function sum() {
      var c = selC.value, d = selD.value, t = selT.value, b = checked(bk, "belt"), w = who();
      var name = c ? (c === "help" ? "Help me choose" : selC.options[selC.selectedIndex].textContent.replace(/\s*\(.*\)$/, "")) : "";
      setSum(side, "main", name || "Nothing picked yet");
      setSum(side, "day", d ? DAY[d] : "");
      setSum(side, "time", t === "any" ? "Any time" : t);
      setSum(side, "who", w === "kid" ? "A kid" : w === "adult" ? "An adult" : "");
      setSum(side, "belt", b ? BELT[b] : "");
    }
    function sync(src) {
      if (src === "who") rebuildClasses();
      if (src === "who" || src === "class") { refreshDays(); }
      if (src === "who" || src === "class" || src === "day") { refreshTimes(); }
      ageHint(); mark(); sum();
    }
    $$('input[name="who"]', bk).forEach(function (r) { r.addEventListener("change", function () { sync("who"); }); });
    selC.addEventListener("change", function () { sync("class"); });
    selD.addEventListener("change", function () { sync("day"); });
    selT.addEventListener("change", function () { sync("time"); });
    age.addEventListener("input", ageHint);
    $$('input[name="belt"]', bk).forEach(function (r) { r.addEventListener("change", sum); });

    slots.forEach(function (s) {
      s.addEventListener("click", function () {
        var a = s.getAttribute("data-aud");
        if (a === "kids") bk.querySelector('input[name="who"][value="kid"]').checked = true;
        else if (a === "adult") bk.querySelector('input[name="who"][value="adult"]').checked = true;
        rebuildClasses(s.getAttribute("data-class"));
        selC.value = s.getAttribute("data-class");
        refreshDays(); selD.value = s.getAttribute("data-day");
        refreshTimes(s.getAttribute("data-time")); selT.value = s.getAttribute("data-time");
        ageHint(); mark(); sum();
        go($("#book .bk")); setTimeout(function () { var n = bk.elements.name; if (n) n.focus({ preventScroll: true }); }, reduce ? 0 : 700);
      });
    });
    var help = $("#classes [data-help]");
    if (help) help.addEventListener("click", function () { rebuildClasses("help"); selC.value = "help"; sync("class"); go($("#book .bk")); });

    demoForm(bk, done, {
      validate: function (f, fail) {
        if (!who()) { fail("Choose who is training: adult or kid.", f.querySelector('input[name="who"]')); return true; }
        if (!selC.value) { fail("Pick a class, or choose “Not sure, help me choose”.", selC); return true; }
        if (!selD.value) { fail("Pick a day.", selD); return true; }
        if (!selT.value) { fail("Pick a time.", selT); return true; }
        return !contactOk(f, fail);
      },
      recap: function (f) {
        var c = selC.options[selC.selectedIndex].textContent.replace(/\s*\(.*\)$/, "");
        return [["Class", c], ["Day", DAY[selD.value]], ["Time", selT.value === "any" ? "Any time" : selT.value],
                ["For", who() === "kid" ? "A kid" + (age.value ? ", age " + age.value : "") : "An adult" + (age.value ? ", age " + age.value : "")],
                ["Belt", BELT[checked(f, "belt")] || "Not said"], ["Name", val(f, "name")],
                ["Reply to", [val(f, "phone"), val(f, "email")].filter(Boolean).join(" · ")]];
      },
      reset: function () { rebuildClasses(""); refreshDays(); refreshTimes(""); mark(); sum(); ageHint(); }
    });
    rebuildClasses(""); refreshDays(); refreshTimes(""); sum();
  }

  /* ---------- aula particular ---------- */
  var pv = $("#pv-form");
  if (pv) {
    var pside = $("#private .bk-side"), pdone = $("#pv-done");
    var grid = $(".pv-grid", pv), blocks = $$(".pv-times", pv), pickHint = $(".pv-pick", pv);
    var INST = { any: "Any available instructor", lead: "Lead instructor", assistant: "Assistant instructor", kids: "Kids coach" };
    function parse(label) { var m = /^(\d+):(\d+) (am|pm)$/.exec(label); if (!m) return null; var h = parseInt(m[1], 10) % 12 + (m[3] === "pm" ? 12 : 0); return h * 60 + parseInt(m[2], 10); }
    function fmt(min) { var h = Math.floor(min / 60) % 24, m = min % 60, s = h >= 12 ? "pm" : "am"; return (h % 12 || 12) + ":" + (m < 10 ? "0" : "") + m + " " + s; }
    function range(label, len) { var a = parse(label); if (a == null) return label; var e = a + len, s2 = fmt(a), e2 = fmt(e); return s2.slice(-2) === e2.slice(-2) ? s2.slice(0, -3) + "–" + e2 : s2 + "–" + e2; }
    function curTime() { var r = pv.querySelector('input[name="ptime"]:checked'); return r ? { day: r.value.split("|")[0], label: r.getAttribute("data-label") } : null; }
    function showTimes() {
      var d = checked(pv, "pday");
      blocks.forEach(function (b) { b.hidden = b.getAttribute("data-day") !== d; });
      pickHint.hidden = !!d;
    }
    function psum() {
      var t = curTime(), len = checked(pv, "len"), b = checked(pv, "pbelt"), i = checked(pv, "inst");
      setSum(pside, "main", t ? INST[i] : "Nothing picked yet");
      setSum(pside, "day", t ? DAY[t.day] : (checked(pv, "pday") ? DAY[checked(pv, "pday")] : ""));
      setSum(pside, "time", t ? range(t.label, parseInt(len || "60", 10)) : "");
      setSum(pside, "len", len ? len + " min" : "");
      setSum(pside, "belt", b ? BELT[b] : "");
    }
    $$('input[name="pday"]', pv).forEach(function (r) { r.addEventListener("change", function () {
      var t = curTime(); if (t && t.day !== r.value) pv.querySelector('input[name="ptime"]:checked').checked = false;
      showTimes(); psum();
    }); });
    $$('input[name="ptime"]', pv).forEach(function (r) { r.addEventListener("change", function () {
      var d = r.value.split("|")[0]; var dr = pv.querySelector('input[name="pday"][value="' + d + '"]'); if (dr) dr.checked = true; showTimes(); psum();
    }); });
    ["len", "pbelt", "inst"].forEach(function (n) { $$('input[name="' + n + '"]', pv).forEach(function (r) { r.addEventListener("change", psum); }); });
    demoForm(pv, pdone, {
      validate: function (f, fail) {
        if (!curTime()) { fail("Pick a day and an open time.", pv.querySelector('input[name="pday"]')); return true; }
        if (!val(f, "goal")) { fail("Choose a goal so the instructor can prepare.", f.elements.goal); return true; }
        return !contactOk(f, fail);
      },
      recap: function (f) {
        var t = curTime(), len = parseInt(checked(f, "len") || "60", 10);
        return [["Instructor", INST[checked(f, "inst")]], ["Day", DAY[t.day]], ["Time", range(t.label, len)], ["Length", len + " min"],
                ["Goal", val(f, "goal")], ["Belt", BELT[checked(f, "pbelt")] || "Not said"], ["Name", val(f, "name")],
                ["Reply to", [val(f, "phone"), val(f, "email")].filter(Boolean).join(" · ")]];
      },
      reset: function () { showTimes(); psum(); }
    });
    showTimes(); psum();
  }

  /* a barra fixa Ligar + Agendar sai de cena enquanto a pessoa esta preenchendo um formulario */
  if ("IntersectionObserver" in window) {
    var inForm = {};
    $$(".bk").forEach(function (b, i) {
      new IntersectionObserver(function (en) {
        inForm[i] = en[en.length - 1].isIntersecting;
        document.body.classList.toggle("in-form", Object.keys(inForm).some(function (k) { return inForm[k]; }));
      }, { threshold: 0.05 }).observe(b);
    });
  }
})();
