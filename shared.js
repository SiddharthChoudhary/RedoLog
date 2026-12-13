/* Shared helpers for RedoLog: dates, scheduling and storage. Loaded by the
   content script, the popup and the background service worker. */
var RT = (function () {
  var INTERVALS = [3, 7]; // days until a redo after a miss, then after the first clean redo

  var RESULTS = {
    in_time: "Solved in time",
    over_time: "Solved, over time",
    hint: "Used a hint",
    solution: "Read the solution"
  };

  var PATTERNS = [
    "Arrays / hashing", "Two pointers", "Sliding window", "Prefix sum", "Stack",
    "Monotonic stack", "Binary search", "Linked list", "Trees", "Tries", "Heap",
    "Intervals", "Greedy", "Backtracking", "Graphs (BFS/DFS)", "Union-find",
    "Topological sort", "Shortest path", "1D DP", "2D DP", "Bit manipulation",
    "Math", "Design", "Simulation"
  ];

  var LIMITS = { Easy: 15, Medium: 25, Hard: 40 };

  function pad(n) { return String(n).padStart(2, "0"); }

  function ymd(d) {
    var x = d ? new Date(d) : new Date();
    return x.getFullYear() + "-" + pad(x.getMonth() + 1) + "-" + pad(x.getDate());
  }

  function parseYmd(s) {
    var p = s.split("-").map(Number);
    return new Date(p[0], p[1] - 1, p[2]);
  }

  function addDays(s, n) {
    var d = parseYmd(s);
    d.setDate(d.getDate() + n);
    return ymd(d);
  }

  // Monday of the week that contains the date, as YYYY-MM-DD.
  function weekStart(s) {
    var d = parseYmd(s);
    d.setDate(d.getDate() - ((d.getDay() + 6) % 7));
    return ymd(d);
  }

  function prettyDate(s) {
    if (!s) return "";
    return parseYmd(s).toLocaleDateString(undefined, { month: "short", day: "numeric" });
  }

  // Record an attempt and work out the next redo date. Mutates and returns p.
  // Rules: any miss -> redo in 3 days. A first attempt solved in time needs no
  // redo. A clean redo moves to the next interval; after the last one it's done.
  function applyAttempt(p, attempt) {
    p.attempts = p.attempts || [];
    p.attempts.push(attempt);
    var miss = attempt.result !== "in_time";
    var isRedo = p.attempts.length > 1;
    if (miss) {
      p.stage = 0;
      p.nextDue = addDays(attempt.date, INTERVALS[0]);
      p.done = false;
    } else if (!isRedo) {
      p.stage = 0;
      p.nextDue = null;
      p.done = true;
    } else {
      p.stage = (p.stage || 0) + 1;
      if (p.stage >= INTERVALS.length) {
        p.nextDue = null;
        p.done = true;
      } else {
        p.nextDue = addDays(attempt.date, INTERVALS[p.stage]);
        p.done = false;
      }
    }
    p.lastAttempt = attempt.date;
    return p;
  }

  function isDue(p, todayStr) {
    return !!(p && !p.done && p.nextDue && p.nextDue <= (todayStr || ymd()));
  }

  function dueList(problems, todayStr) {
    return Object.values(problems || {})
      .filter(function (p) { return isDue(p, todayStr); })
      .sort(function (a, b) { return a.nextDue < b.nextDue ? -1 : 1; });
  }

  function getAll() {
    return new Promise(function (resolve) {
      chrome.storage.local.get({ problems: {}, timers: {} }, resolve);
    });
  }

  function setProblems(problems) {
    return new Promise(function (resolve) {
      chrome.storage.local.set({ problems: problems }, resolve);
    });
  }

  function setTimers(timers) {
    return new Promise(function (resolve) {
      chrome.storage.local.set({ timers: timers }, resolve);
    });
  }

  return {
    INTERVALS: INTERVALS, RESULTS: RESULTS, PATTERNS: PATTERNS, LIMITS: LIMITS,
    ymd: ymd, addDays: addDays, weekStart: weekStart, prettyDate: prettyDate,
    applyAttempt: applyAttempt, isDue: isDue, dueList: dueList,
    getAll: getAll, setProblems: setProblems, setTimers: setTimers
  };
})();

if (typeof module !== "undefined") module.exports = RT;
