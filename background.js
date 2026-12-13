/* Keeps the toolbar badge showing how many redos are due today. */
importScripts("shared.js");

function refreshBadge() {
  chrome.storage.local.get({ problems: {} }, function (data) {
    var n = RT.dueList(data.problems).length;
    chrome.action.setBadgeText({ text: n ? String(n) : "" });
    chrome.action.setBadgeBackgroundColor({ color: "#c2410c" });
  });
}

chrome.runtime.onInstalled.addListener(function () {
  chrome.alarms.create("redolog-refresh", { periodInMinutes: 60 });
  refreshBadge();
});

chrome.runtime.onStartup.addListener(refreshBadge);

chrome.alarms.onAlarm.addListener(function (alarm) {
  if (alarm.name === "redolog-refresh") refreshBadge();
});

chrome.storage.onChanged.addListener(function (changes, area) {
  if (area === "local" && changes.problems) refreshBadge();
});
