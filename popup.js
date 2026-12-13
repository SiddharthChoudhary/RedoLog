/* Popup: due-today list, week-by-week history, export and backup. */
var currentTab = "due";

function el(tag, cls, text) {
  var e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text != null) e.textContent = text;
  return e;
}

function itemRow(p, onDelete) {
  var row = el("div", "item");
  var a = el("a", null, p.title || p.slug);
  a.href = p.url;
  a.target = "_blank";
  a.rel = "noopener";
  row.appendChild(a);

  var meta = el("div", "meta");
  if (p.difficulty) meta.appendChild(el("span", "chip", p.difficulty));
  if (p.pattern) meta.appendChild(el("span", "chip", p.pattern));
  var last = p.attempts[p.attempts.length - 1];
  if (last) meta.appendChild(el("span", null, RT.RESULTS[last.result] + " · " + last.minutes + " min"));
  if (p.done) meta.appendChild(el("span", "chip done", "Done"));
  else if (RT.isDue(p)) meta.appendChild(el("span", "chip due", "Due " + RT.prettyDate(p.nextDue)));
  else if (p.nextDue) meta.appendChild(el("span", "chip", "Redo " + RT.prettyDate(p.nextDue)));
  var del = el("button", "del", "Remove");
  del.setAttribute("aria-label", "Remove " + (p.title || p.slug));
  del.addEventListener("click", function () { onDelete(p.slug); });
  meta.appendChild(del);
  row.appendChild(meta);

  if (last && last.note) row.appendChild(el("div", "note", "Why slow: " + last.note));
  return row;
}

async function render() {
  var data = await RT.getAll();
  var problems = data.problems;
  var all = Object.values(problems);
  var due = RT.dueList(problems);
  var list = document.getElementById("list");
  list.innerHTML = "";

  var thisWeek = RT.weekStart(RT.ymd());
  var weekCount = all.filter(function (p) {
    return p.attempts.some(function (a) { return RT.weekStart(a.date) === thisWeek; });
  }).length;
  document.getElementById("summary").textContent =
    due.length + " due today · " + weekCount + " practiced this week · " + all.length + " tracked";

  function onDelete(slug) {
    RT.getAll().then(function (d) {
      delete d.problems[slug];
      return RT.setProblems(d.problems);
    }).then(render);
  }

  if (currentTab === "due") {
    if (!due.length) { list.appendChild(el("div", "empty", "Nothing due today. Go solve something new.")); return; }
    due.forEach(function (p) { list.appendChild(itemRow(p, onDelete)); });
    return;
  }

  if (!all.length) { list.appendChild(el("div", "empty", "No problems logged yet. Open a LeetCode problem and use the timer.")); return; }

  if (currentTab === "all") {
    all.sort(function (a, b) { return (b.lastAttempt || "") < (a.lastAttempt || "") ? -1 : 1; })
      .forEach(function (p) { list.appendChild(itemRow(p, onDelete)); });
    return;
  }

  // By week: group each problem under the week of its latest attempt.
  var groups = {};
  all.forEach(function (p) {
    var w = RT.weekStart(p.lastAttempt || p.created);
    (groups[w] = groups[w] || []).push(p);
  });
  Object.keys(groups).sort().reverse().forEach(function (w) {
    var label = (w === thisWeek ? "This week · " : "Week of ") + RT.prettyDate(w) + " (" + groups[w].length + ")";
    list.appendChild(el("div", "week", label));
    groups[w].forEach(function (p) { list.appendChild(itemRow(p, onDelete)); });
  });
}

function download(name, text, type) {
  var blob = new Blob([text], { type: type });
  var a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
}

function csvCell(v) {
  var s = v == null ? "" : String(v);
  return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

document.getElementById("export-csv").addEventListener("click", async function () {
  var d = await RT.getAll();
  var rows = [["week", "date", "title", "url", "difficulty", "pattern", "result", "minutes", "why_slow", "next_redo"]];
  Object.values(d.problems).forEach(function (p) {
    p.attempts.forEach(function (a) {
      rows.push([RT.weekStart(a.date), a.date, p.title, p.url, p.difficulty, p.pattern, RT.RESULTS[a.result], a.minutes, a.note, p.done ? "done" : (p.nextDue || "")]);
    });
  });
  download("redolog-" + RT.ymd() + ".csv", rows.map(function (r) { return r.map(csvCell).join(","); }).join("\n"), "text/csv");
});

document.getElementById("export-json").addEventListener("click", async function () {
  var d = await RT.getAll();
  download("redolog-backup-" + RT.ymd() + ".json", JSON.stringify({ version: 1, problems: d.problems }, null, 2), "application/json");
});

document.getElementById("import-json").addEventListener("change", function (e) {
  var file = e.target.files[0];
  if (!file) return;
  file.text().then(function (text) {
    var parsed = JSON.parse(text);
    if (!parsed || typeof parsed.problems !== "object") throw new Error("Not a RedoLog backup");
    return RT.getAll().then(function (d) {
      Object.assign(d.problems, parsed.problems);
      return RT.setProblems(d.problems);
    });
  }).then(render).catch(function (err) {
    document.getElementById("summary").textContent = "Restore failed: " + err.message;
  });
});

document.querySelectorAll(".tab").forEach(function (t) {
  t.addEventListener("click", function () {
    document.querySelectorAll(".tab").forEach(function (x) { x.classList.remove("active"); });
    t.classList.add("active");
    currentTab = t.dataset.tab;
    render();
  });
});

render();
