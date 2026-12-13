# RedoLog

A Chrome extension for timed LeetCode practice. It keeps you honest on the clock, logs why you were slow, and reminds you to redo the problems you missed.

## Features

- **Practice timer on every problem page.** Turns amber at 15 minutes ("one hint allowed") and red at your limit (Easy 15, Medium 25, Hard 40).
- **Log each attempt** with the pattern, the result (solved in time, over time, used a hint, read the solution) and one line on why you were slow.
- **Spaced-repetition redos.** A miss comes back after 3 days; a clean redo moves it to 7 days; a second clean redo marks it done.
- **Due-today badge** on the toolbar icon.
- **Popup views:** Due today, By week, All.
- **Export to CSV** and back up or restore your log as JSON.
- **Private by design.** Everything is stored locally in `chrome.storage`; nothing is sent anywhere.

## Install (developer mode)

1. Clone or download this repository.
2. Open `chrome://extensions` and turn on **Developer mode**.
3. Click **Load unpacked** and select the repository folder.
4. Open any problem on leetcode.com; the timer appears in the bottom-right corner.

## Practice rules it's built around

1. Start the timer.
2. No solution before 15 minutes.
3. At 15 minutes, one hint only.
4. Say the approach out loud before coding.
5. Don't press Run until you're done.
6. Time's up? Read it, close it, write it yourself, then redo it in 3 days.

## Permissions

- `storage`: saves your practice log in your browser.
- `alarms`: refreshes the due-today badge.
- `https://leetcode.com/*`: shows the timer on problem pages.

## License

MIT
