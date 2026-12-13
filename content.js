/* Adds a small timer and log panel to LeetCode problem pages. Lives in a
   shadow root so LeetCode's styles and ours never mix. */
(function () {
  var slug = null;
  var host = null;
  var shadow = null;
  var open = false;
  var tickTimer = null;

  var CSS = [
    ":host{all:initial}",
    "*{box-sizing:border-box;font-family:Inter,system-ui,-apple-system,sans-serif}",
    ".pill{position:fixed;right:20px;bottom:20px;z-index:2147483647;display:flex;align-items:center;gap:8px;",
    "background:#111827;color:#fff;border:none;border-radius:999px;padding:10px 16px;font-size:15px;font-weight:600;cursor:pointer;box-shadow:0 4px 14px rgba(0,0,0,.25)}",
    ".pill .dot{width:10px;height:10px;border-radius:50%;background:#16a34a}",
    ".pill .dot.amber{background:#d97706}.pill .dot.red{background:#dc2626}",
    ".pill .due{background:#c2410c;border-radius:999px;padding:2px 8px;font-size:12px}",
    ".panel{position:fixed;right:20px;bottom:72px;z-index:2147483647;width:330px;background:#fff;color:#111827;",
    "border:1px solid #d1d5db;border-radius:12px;box-shadow:0 10px 30px rgba(0,0,0,.2);padding:16px;display:flex;flex-direction:column;gap:12px}",
    ".title{font-size:15px;font-weight:700;line-height:1.3}",
    ".row{display:flex;gap:8px;align-items:center}",
    ".clock{font-size:34px;font-weight:700;font-variant-numeric:tabular-nums;letter-spacing:-0.5px}",
    ".status{font-size:13px;font-weight:600;padding:8px 10px;border-radius:8px}",
    ".s-green{background:#f0fdf4;color:#166534}.s-amber{background:#fffbeb;color:#92400e}.s-red{background:#fef2f2;color:#991b1b}",
    "button.btn{border:1px solid #d1d5db;background:#fff;color:#111827;border-radius:8px;padding:7px 12px;font-size:13px;font-weight:600;cursor:pointer}",
    "button.btn:hover{background:#f3f4f6}",
    "button.primary{background:#1d4ed8;border-color:#1d4ed8;color:#fff}button.primary:hover{background:#1e40af}",
    "label{font-size:12px;font-weight:600;color:#374151;display:flex;flex-direction:column;gap:4px}",
    "input,select,textarea{font-size:13px;border:1px solid #d1d5db;border-radius:8px;padding:7px 8px;color:#111827;background:#fff;width:100%}",
    "textarea{min-height:56px;resize:vertical}",
    ".muted{font-size:12px;color:#4b5563}",
    ".msg{font-size:13px;font-weight:600;color:#166534}",
    ".tag{display:inline-block;background:#fff7ed;color:#9a3412;border:1px solid #fdba74;border-radius:6px;padding:2px 6px;font-size:11px;font-weight:700}",
    "hr{border:none;border-top:1px solid #e5e7eb;margin:0}"
  ].join("");

  function currentSlug() {
    var m = location.pathname.match(/^\/problems\/([^/]+)/);
    return m ? m[1] : null;
  }

  function pageTitle() {
    var t = document.title.replace(/\s*-\s*LeetCode\s*$/i, "").trim();
    return t || slug;
  }

  function pageDifficulty() {
    var el = document.querySelector('[class*="text-difficulty-"]');
    var t = el ? el.textContent.trim() : "";
    if (t === "Med." || t === "Med") t = "Medium";
    return ["Easy", "Medium", "Hard"].indexOf(t) >= 0 ? t : "";
  }

  function elapsedMs(t) {
    if (!t) return 0;
    return (t.acc || 0) + (t.running ? Date.now() - t.start : 0);
  }

  function fmt(ms) {
    var s = Math.floor(ms / 1000);
    return Math.floor(s / 60) + ":" + String(s % 60).padStart(2, "0");
  }

  function statusFor(mins, limit) {
    if (mins >= limit) return { cls: "s-red", dot: "red", text: "Time's up. Close to done? Up to 10 more min. Otherwise read the solution, close it, write it yourself." };
    if (mins >= 15) return { cls: "s-amber", dot: "amber", text: "15 min passed. One hint allowed. Read it, close it, keep going." };
    return { cls: "s-green", dot: "", text: "No hints yet. Feeling stuck is the practice. Stay in it." };
  }

  function el(tag, attrs, text) {
    var e = document.createElement(tag);
    Object.keys(attrs || {}).forEach(function (k) {
      if (k === "class") e.className = attrs[k];
      else e.setAttribute(k, attrs[k]);
    });
    if (text != null) e.textContent = text;
    return e;
  }

  function unmount() {
    if (tickTimer) clearInterval(tickTimer);
    tickTimer = null;
    if (host) host.remove();
    host = shadow = null;
  }

  async function render() {
    if (!slug) return unmount();
    var data = await RT.getAll();
    var timer = data.timers[slug];
    var problem = data.problems[slug];

    if (!host) {
      host = el("div", { id: "redolog-host" });
      document.documentElement.appendChild(host);
      shadow = host.attachShadow({ mode: "open" });
    }
    shadow.innerHTML = "";
    var style = el("style");
    style.textContent = CSS;
    shadow.appendChild(style);

    var diff = (problem && problem.difficulty) || pageDifficulty() || "Medium";
    var limit = RT.LIMITS[diff] || 25;

    // Floating pill: always visible, shows the clock.
    var pill = el("button", { class: "pill", "aria-label": "Open RedoLog timer" });
    var dot = el("span", { class: "dot" });
    var pillTime = el("span", null, fmt(elapsedMs(timer)));
    pill.appendChild(dot);
    pill.appendChild(pillTime);
    if (RT.isDue(problem)) pill.appendChild(el("span", { class: "due" }, "Redo due"));
    pill.addEventListener("click", function () { open = !open; render(); });
    shadow.appendChild(pill);

    var clock = null;
    var status = null;

    if (open) {
      var panel = el("div", { class: "panel", role: "dialog", "aria-label": "RedoLog" });
      panel.appendChild(el("div", { class: "title" }, pageTitle()));
      if (problem && problem.attempts && problem.attempts.length) {
        var last = problem.attempts[problem.attempts.length - 1];
        var info = "Attempt " + (problem.attempts.length + 1) + " · last: " + RT.RESULTS[last.result] + " (" + last.minutes + " min)";
        panel.appendChild(el("div", { class: "muted" }, info));
        if (RT.isDue(problem)) panel.appendChild(el("span", { class: "tag" }, "Redo due today"));
      }

      var limitRow = el("label", null, "Limit");
      var limitSel = el("select");
      [["Easy", 15], ["Medium", 25], ["Hard", 40]].forEach(function (o) {
        var opt = el("option", { value: o[0] }, o[0] + " · " + o[1] + " min");
        if (o[0] === diff) opt.selected = true;
        limitSel.appendChild(opt);
      });
      limitSel.addEventListener("change", function () { diff = limitSel.value; limit = RT.LIMITS[diff]; tick(); });
      limitRow.appendChild(limitSel);

      clock = el("div", { class: "clock" }, fmt(elapsedMs(timer)));
      status = el("div", { class: "status s-green" });

      var controls = el("div", { class: "row" });
      var startBtn = el("button", { class: "btn primary" }, timer && timer.running ? "Pause" : (elapsedMs(timer) ? "Resume" : "Start"));
      startBtn.addEventListener("click", async function () {
        var d = await RT.getAll();
        var t = d.timers[slug] || { acc: 0, running: false };
        if (t.running) { t.acc = elapsedMs(t); t.running = false; }
        else { t.start = Date.now(); t.running = true; }
        d.timers[slug] = t;
        await RT.setTimers(d.timers);
        render();
      });
      var resetBtn = el("button", { class: "btn" }, "Reset");
      resetBtn.addEventListener("click", async function () {
        var d = await RT.getAll();
        delete d.timers[slug];
        await RT.setTimers(d.timers);
        render();
      });
      controls.appendChild(startBtn);
      controls.appendChild(resetBtn);

      panel.appendChild(limitRow);
      panel.appendChild(clock);
      panel.appendChild(controls);
      panel.appendChild(status);
      panel.appendChild(el("hr"));

      // Log form.
      var patLabel = el("label", null, "Pattern");
      var patInput = el("input", { list: "redolog-patterns", placeholder: "e.g. Sliding window" });
      patInput.value = (problem && problem.pattern) || "";
      var dl = el("datalist", { id: "redolog-patterns" });
      RT.PATTERNS.forEach(function (p) { dl.appendChild(el("option", { value: p })); });
      patLabel.appendChild(patInput);
      patLabel.appendChild(dl);

      var resLabel = el("label", null, "Result");
      var resSel = el("select");
      Object.keys(RT.RESULTS).forEach(function (k) { resSel.appendChild(el("option", { value: k }, RT.RESULTS[k])); });
      resLabel.appendChild(resSel);

      var noteLabel = el("label", null, "Why was I slow? (one line)");
      var note = el("textarea", { placeholder: "e.g. Took 10 min to see it was a sliding window" });
      noteLabel.appendChild(note);

      var saveBtn = el("button", { class: "btn primary" }, "Save attempt");
      var msg = el("div", { class: "msg" });
      saveBtn.addEventListener("click", async function () {
        var d = await RT.getAll();
        var t = d.timers[slug];
        var mins = Math.max(1, Math.round(elapsedMs(t) / 60000));
        var p = d.problems[slug] || {
          slug: slug, title: pageTitle(), url: "https://leetcode.com/problems/" + slug + "/",
          difficulty: diff, attempts: [], stage: 0, created: RT.ymd()
        };
        p.title = pageTitle() || p.title;
        p.difficulty = diff;
        p.pattern = patInput.value.trim() || p.pattern || "";
        RT.applyAttempt(p, { date: RT.ymd(), minutes: mins, result: resSel.value, note: note.value.trim() });
        d.problems[slug] = p;
        delete d.timers[slug];
        await RT.setProblems(d.problems);
        await RT.setTimers(d.timers);
        await render();
        var m = shadow.querySelector(".msg");
        if (m) m.textContent = p.done ? "Saved. No redo needed." : "Saved. Redo on " + RT.prettyDate(p.nextDue) + ".";
      });

      panel.appendChild(patLabel);
      panel.appendChild(resLabel);
      panel.appendChild(noteLabel);
      panel.appendChild(saveBtn);
      panel.appendChild(msg);
      shadow.appendChild(panel);
    }

    function tick() {
      RT.getAll().then(function (d) {
        var t = d.timers[slug];
        var ms = elapsedMs(t);
        var st = statusFor(ms / 60000, limit);
        pillTime.textContent = fmt(ms);
        dot.className = "dot " + st.dot;
        if (clock) clock.textContent = fmt(ms);
        if (status) { status.className = "status " + st.cls; status.textContent = st.text; }
      });
    }

    if (tickTimer) clearInterval(tickTimer);
    tickTimer = setInterval(tick, 1000);
    tick();
  }

  // LeetCode is a single-page app, so watch the URL for problem changes.
  setInterval(function () {
    var s = currentSlug();
    if (s !== slug) { slug = s; open = false; render(); }
  }, 1000);
})();
