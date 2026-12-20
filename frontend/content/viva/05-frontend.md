# 05 · Frontend

> **How to read this file:** the frontend's one job is to make backend truth visible and operable. If a claim here sounds like business logic, it is wrong by design, and we say where the boundary sits.
>
> **Words defined once:** *Transform* = the single pan/zoom mapping every layer shares. *LOD* = level of detail by zoom. *Culling* = skipping off-screen boxes.

---

### Q1. ⭐ Why Next.js/React, and what are the nine routes?

**In plain words:** Nine data-heavy screens behind one shell. The map is for watching, the robot page is for driving, the dashboard is for status. That split is deliberate.

<details><summary><b>Say this:</b></summary>

"Next.js 16 with React 19, App Router, because the product is nine data-heavy screens behind one shell: landing, dashboard, survey pipeline, the twin map, the robot control centre, mission history list and detail, tree registry and tree detail. Server components fetch initial data; client components own the interactive twin and robot surfaces. The shell is a desktop rail plus a mobile bottom nav with a More sheet. Navigation splits by purpose: the map page is visualisation only, the robot page is the control centre, the dashboard is status only. You can watch a run from three places and drive it from one, which prevents accidental commands."

If they dig deeper:
- The survey page carries the whole pipeline on one screen with a step rail: mission, imagery, upload, harvest.
- A legacy V1 task panel still lives on the robot page for reference; the product path is the simulation controller."

</details>

---

### Q2. ⭐⭐ How does the twin viewer work? One transform, four layers.

**In plain words:** Tiles are placed 1:1 at their persisted sizes. One function turns tile-local pixels into farm pixels for the mosaic, the boxes, the robot and the path, so layers can never drift apart.

<details><summary><b>Say this:</b></summary>

"Everything hangs off computeMosaicLayout. Tiles draw 1:1 at persisted image sizes; column width is the widest tile in the column, row height the tallest in the row, with a configurable seam gap, default 2 pixels, slider to 24. The farm rectangle derives from actual min and max grid indices, so there are no artificial empty rows. A tile's farm position plus a local pixel offset gives every tree box, the robot marker, the path polyline and the dock: one transform, no drift. Pan and pinch use Pointer Events on one CSS-transformed stage; the mosaic never re-renders during gestures, and React state commits only when a gesture settles. Wheel zoom engages after clicking into the map, click-to-activate, so plain page scroll never hijacks. Viewport culling skips off-screen boxes, and level of detail shows dots below 20 percent zoom, boxes to 40, labels above; selected trees are never culled.

![twin](images/twin-transform.png)
![Digital twin viewer screenshot from the college report](images/report-twin-viewer.jpeg)

If they dig deeper:
- Trackpad deltas scale proportionally; discrete notches step by exactly 1.12; double-click fits.
- The robot path is one SVG layer sliced from the backend plan, never recomputed client-side."

</details>

---

### Q3. 🔥 trap, "DOM rendering dies at scale. Why not canvas?"

<details><summary><b>Say this:</b></summary>

"Because at measured scale DOM wins: about 302 trees at 60 frames per second with zero console errors, roughly 900 DOM nodes, culling to about 70 visible when zoomed. The single CSS-transform stage gives pan, zoom and fit for free, and DOM gives free hit-testing for tree selection. Canvas would buy us thousands of trees we do not yet have, at the cost of hand-rolled hit-testing and a second coordinate system. The decision record names its exit condition: switch when measured DOM rendering becomes the bottleneck, targeted at several thousand trees, not before. We defend the measured present, not a hypothetical future."

</details>

---

### Q4. ⭐ How does the robot UI stay smooth between 10 Hz frames?

**In plain words:** The marker glides between snapshots with a display-only spring. State, battery and completed items always snap instantly from the authoritative frame. At high speed factors the marker snaps on large jumps instead of lagging behind.

<details><summary><b>Say this:</b></summary>

"The backend is authoritative at roughly 10 frames per second. Between frames a critically damped spring eases only the rendered marker, with shortest-path heading handling, purely presentational. State, battery, waypoint and completed items copy immediately and unsmoothed. Crucially, when one tick moves the robot more than about 120 farm pixels, which high speed factors do every tick, the marker snaps instead of gliding, because a spring chasing hundreds of pixels reads as 'robot at the wrong tree'. The hook also polls simulation status every 4 seconds as a safety net, and the socket is observe-only with capped exponential-backoff reconnect."

If they dig deeper:
- Commands are HTTP: start, pause, resume, stop, return-to-dock, recharge, reset; speed changes re-issue as start.
- Destination and next-tree ids are lookups into the backend plan by waypoint index, never replanning."

</details>

---

### Q5. ⭐⭐ Prove the frontend computes no business results.

**In plain words:** Eligibility, route order, counts, state, battery and score all arrive as backend fields. The client derives only presentation: chart widths, search filters, sort order, a display label.

<details><summary><b>Say this:</b></summary>

"Detection, matching, snapshot counts, eligibility, visit order, navigation waypoints, robot state and battery, and the mission score are all backend payload fields rendered as received. The code states the contract explicitly: the UI never computes movement, navigation, state or battery; it only sends commands and renders the latest snapshot. Client-side derivations are presentation only, bar widths, search filtering, history sorting, and plan lookups by waypoint index. Even the drawer's eligibility label is display text over backend counts; the planner decides eligibility in the backend. If two clients ever disagreed, that would be a bug report against this rule."

If they dig deeper:
- One known exception: the legacy V1 task panel polls two endpoints directly instead of the shared client. Endpoints stay single-sourced; the panel is retained legacy, not the product path.
- The landing page statistics are hardcoded presentation numbers, never presented as live data."

</details>

---

### Q6. ⭐ Seven languages: how wired, how do you stop drift?

**In plain words:** Cookie-based locale, no URL routing. Seven dictionaries, English fallback. A CI script fails the build if any key or placeholder drifts.

<details><summary><b>Say this:</b></summary>

"next-intl with a cookie locale and no URL routing, deliberately, so routes and test hooks never churn. Codes are region codes: en-IN plus Kannada, Hindi, Tamil, Telugu, Malayalam and Marathi. The server allowlists the cookie and loads the dictionary with English fallback on any failure. Dictionaries were produced offline with Sarvam translation and committed as static JSON, so runtime cost is zero. Drift is guarded in CI: a parity script fails the build on any missing key or ICU placeholder mismatch, currently 14 namespaces and 554 leaf keys per locale. Fonts are per-script Noto Sans with Unicode-range subsetting, so only the script in use downloads."

</details>

---

### Q7. ⭐ Time handling: naive UTC backend, IST display. How?

**In plain words:** Append Z before parsing, then format explicitly in Asia/Kolkata. Simulated time is a separate display clock and never mixed with wall time.

<details><summary><b>Say this:</b></summary>

"Backend timestamps are naive UTC with no zone suffix. One formatter is the single source of truth: append Z, parse, then format explicitly in Asia/Kolkata, UTC plus 5:30. That prevents the classic bug where a naive date on an IST browser silently shifts everything by five and a half hours. Simulated time is separate, rendered as t plus seconds with Western digits in every locale, display only. Timeline rows show both clocks side by side so wall time and simulation time are never confused."

</details>

---

### Q8. ⭐ Pagination: how do long lists stay fast?

**In plain words:** Client slicing for display lists (8 per page); server pagination only where the dataset is a registry. The server stays the source of counts.

<details><summary><b>Say this:</b></summary>

"Two mechanisms by data size. Display lists, dashboard activity, survey images, history tables, timelines, use a client hook slicing in-memory arrays at 8 per page, auto-hiding when everything fits. The permanent-tree registry on the survey page is the one server-paginated surface, returning totals and page counts, because that dataset can grow unbounded. Either way the pager never mutates source data, and totals always come from the backend."

</details>

### Q9. ⭐⭐ Why does one transform matter in the digital twin?

<details><summary><b>Say this:</b></summary>

"The mosaic, tree boxes, and robot marker share the same farm-pixel coordinate transform. `computeMosaicLayout` maps persisted tile grid positions and sizes to the mosaic stage, and each overlay uses the same geometry. If each layer calculated its own scale or offset, boxes and robot paths could drift away from the images. A shared transform makes alignment a single rule we can test."

</details>

### Q10. ⭐ How does the tree-selection flow work?

<details><summary><b>Say this:</b></summary>

"The viewer loads the selected mission’s tile and tree-overlay data, renders the overlay over the mosaic, and owns the selected tree ID. Tapping a box selects that tree and opens a read-only details drawer. The drawer displays already available tree information and inventory; it does not edit the backend record or calculate ripeness."

</details>

### Q11. ⭐⭐ How does the UI keep up with robot frames without moving the robot itself?

<details><summary><b>Say this:</b></summary>

"The WebSocket hook receives backend frames and updates view state. The robot marker interpolates between reported positions for smoother display, but that interpolation is only presentation. The backend simulation remains the authority for position, state, battery, mission progress, and completion. A visual frame can never command the robot to advance."

</details>

### Q12. ⭐ Why do we use static locale dictionaries instead of translating every screen live?

<details><summary><b>Say this:</b></summary>

"Static dictionaries give the interface predictable text and no per-view translation service call. `next-intl` resolves the selected locale from a cookie, and the seven message dictionaries are checked for matching keys. The trade-off is that translators must update the dictionaries as the interface changes; the key check catches drift but does not guarantee translation quality."

</details>

### Q13. ⭐⭐ What frontend work is intentionally kept out of the browser?

<details><summary><b>Say this:</b></summary>

"Eligibility, tree matching, inventory counts, mission ordering, robot state transitions, and score calculation remain backend-owned. The React frontend handles upload controls, interaction state, layout, and rendering API data. That split prevents a browser from becoming a second source of business rules and lets a future hardware client use the same backend contracts."

</details>

---

## Numbers to quote from this file

| Thing | Number |
|---|---|
| Routes | 9 pages, one shell |
| Locales | 7 × 554 keys, cookie, en-IN fallback |
| Twin scale | ~302 trees · ~900 DOM nodes · 60 fps measured |
| seam gap | default 2 px, slider 0-24 |
| Wheel step | 1.12 per notch |

## 🔥 Traps in this file

- **Two robot paradigms**: legacy 5-state on the survey page vs V3 8-state simulation; simulation is canonical.
- **Landing stats are hardcoded**, never present as live.
- **DOM ceiling**: fine at ~300 trees; canvas threshold is "several thousand", name the exit condition.
