# Dev Tycoon Idle

A tiny pixel-art idle game: you own a software company. Developers spend tokens to finish tasks, tasks pay money,
money pays daily salaries and buys more tokens. Everything is automatic. The only thing you can do is click the coin to inject cash.

## Run
- Quick: open `index.html` in a browser (everything works except PWA install).
- As PWA: serve the folder over http, e.g. `python -m http.server 8080`, open http://localhost:8080 and use Chrome "Install app".

## Rules
- 1 in-game day = 60 s. Salary ($10/dev) is paid at day end.
- Unpaid devs lose mood (green -> yellow -> orange -> red). At 0 they die and become ghosts.
- The company auto-buys tokens, hires devs, buys desks and reputation levels (clients pay +10% per level; a plaque on the wall shows one gold pip per level).
- Owner buttons: inject (+$10), luxury button (buys the next item of the owner's list with company cash; see below) and fire a random dev (they become a named ghost; same market value penalty as a natural death).
- Randomness: each hire gets a random daily salary (6-16, see `SALARY_MIN/MAX`). The token price does a bounded random walk (0.70-1.50, updated every 10 game seconds).
- Random elements (all tunable in `CONFIG`, none before day 3), all written to the log:
  - Daily global events: token price spike, provider outage (devs idle), tax audit, client default (next tasks unpaid), lucky bonus, bull/bear market (task pay x1.25 / x0.75).
  - Tasks: 6% fail (no pay), 8% hit a bug mid-way (+40% tokens), payouts vary +-30%, 3% are big contracts (4x tokens, 1.8x pay).
  - Devs: hidden trait (fast/steady/slow, shown as green/white/orange name), sick days, quitting, raise demands (they quit if the company can't afford it), burnout after nonstop work.
  - Ghosts haunt living devs (mood loss), and desk prices drift.
- Difficulty (Easy / Normal / Hard) is chosen when a run starts and cannot change until the save is reset. It scales every event chance: Easy = bad x0.5 and good x1.5, Normal = x1 / x1 (good and bad equally likely), Hard = bad x1.6 and good x0.5. The full per-event table is built in `game.js` (`DIFF_BASE`, `DIFF_MULT`, `CONFIG.DIFF`). Old saves continue as Normal.
- Events roll independently every day. Regular ones start on day 3: token spike / sale, outage, tax audit / refund, client default, lucky break, bull / bear market. Rare BIG events start on day 10 and use the large banner (red = bad, green = good): company hacked (7 days no work), market crash, owner family holidays (lose cash), pandemic (mood down), product fails (layoffs -> ghosts), boss is happy (cash), value surge, very big contract (pay x3 for 3 days), office party (mood up).
- Simulated unattended 8h runs (no cash injected): Easy ~100% still working, ~11 devs; Normal ~100%, ~11 devs; Hard ~93%, ~8 devs. Early collapse (no devs and no cash to hire, by day 60): Easy ~3%, Normal ~8%, Hard ~26%.
- Early-game safety: starting cash depends on difficulty (Easy $300, Normal $250, Hard $200); the founder is never a slow dev and earns at most $10/day; the company keeps 6 days of payroll + $200 in reserve before hiring or buying upgrades.
- Monthly review (every 30 game days): each dev's score = revenue their tasks earned / salary paid that month. A low score gets them fired (they become a ghost). A high score makes them ask for a raise, with a random result: granted / refused and they quit / fired (ghost). Everyone else passes. Devs employed under 10 days are skipped. Harder runs are stricter (`DIFF_REVIEW` in `game.js`): fired below 7 / 8 / 9, raise request at 17 / 17 / 19 (Easy / Normal / Hard), raise granted 60% / 50% / 35%, raise size +10-20% / +15-30% / +20-40%. Hard devs also fail more tasks, so in practice about 0.3% / 3% / 13% of reviewed devs are fired for low performance. The old random daily raise demand is switched off (`RAISE_CHANCE: 0`).
- Company health (the tag next to the market value): the market value compared with its own average over the last ~10 game days. Strong / Stable / Weak / Crisis change payday morale (+4 / 0 / -4 / -8), quit chance (x0.5 / 1 / 1.5 / 2), hire cost (x0.85 / 1 / 1.15 / 1.3), the chance a new hire is fast or slow, a credit line for payroll (3 / 1 / 0 / 0 days of payroll can go into debt), and the size of bad event damage (x0.75 / 1 / 1.2 / 1.4) and good event rewards (x1.2 / 1 / 0.9 / 0.8). Table: `CONFIG.HEALTH`.
- Records: the highest market value (peak) of each run is saved per difficulty (top 5) when you reset the save, outside the run save so it is never erased. The top bar shows this run's peak and the best; click it for the records panel.
- Reputation (was "Brand level" / "Prompts level"; the wall plaque says REPUTATION): an automatic cash sink, 10 levels, each +10% task pay, cost $800 x 1.9 per level. Each level also lifts the market value: +2.5% when bought, +0.01% per day, and bad value hits shrink by 3% per level (up to 30% at level 10).
- On screen: a small banner at the top for each event, badges in the top-right corner for lasting effects (red ! = outage with seconds left, orange $ = price spike days, green + / red - = bull / bear market days), a dimmed office during outages, and short labels over the affected desk (FAIL, BUG, SICK, BYE...).
- The log shows each hire's salary and, at the end of every day, the total employee cost and total token cost of that day.
- Market value (was "stock"; starts at $100K, shown as K/M/B) goes up with finished tasks, hires, desks, upgrades and cash growth, and down with missed salaries, deaths and falling cash. It is informational only. The arrow shows the change over about one game day.
- Speed x1 / x2 / x10 multiplies simulation ticks per real second (rendering stays the same). Offline catch-up always uses real time.
- Offline progress is simulated on reopen, capped at 8 h.
- All balance numbers are in the `CONFIG` block at the top of `game.js`.

## Files
- `game.js` pure logic (no DOM), `render.js` canvas art, `main.js` HUD/timers/save, `sw.js` + `manifest.json` PWA.

## Resource notes
- Logic ticks at 1 Hz using real-time deltas, rendering at ~10 fps and paused while the tab is hidden.
- Event log and ghost count are capped so memory stays flat.

## What was learned
_(fill in after testing)_

- Luxury items: the take-cash button now buys the next item in order: Watch $500, Suit $1K, Motorcycle $5K, Jet ski $10K, Diamond ring $15K, Car $50K, Boat $150K, House $300K, Plane $500K, Private island $1M. The button shows the next item and its price. Items appear on a shelf under the office windows (dark outline = not owned yet) and the HUD shows Luxury n/10. A purchase only happens if the company keeps 6 days of payroll afterwards (the button is dimmed otherwise), so the owner can't sink the company. Cash only goes negative through unpaid costs now, not through the owner.
- Party: once all 10 items are owned the button shows 🎉 and each click throws an office party for $20K (same payroll reserve rule). It is cosmetic: a big banner, a log line, color-changing light beams and confetti for 12 seconds. The showcase is hidden behind big banners while they show.
