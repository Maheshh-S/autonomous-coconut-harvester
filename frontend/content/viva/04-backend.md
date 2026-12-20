# 04 · Backend, Routes & Data Flow

> **How to read this file:** follow one photo's journey from upload to robot, then the rules that guard it. Every number here is from the running code.
>
> **Words defined once:** *Route* = one endpoint URL. *Router* = a file grouping related routes. *Snapshot* = an immutable inventory record. *Dock* = the robot's home point (mission base GPS).

---

### Q1. ⭐ What does the backend do, in one paragraph?

**In plain words:** Uploads become tiles, tiles become detections, detections become permanent trees, inspections become snapshots, snapshots become missions, missions become robot motion, motion becomes scored history. Every rule lives here.

<details><summary><b>Say this:</b></summary>

"The FastAPI backend owns all business decisions. It validates and tiles survey uploads, runs the two YOLO models, synthesises GPS and matches detections into permanent trees, aggregates ripeness scans into immutable snapshots, plans harvest missions, simulates the robot under a frozen state machine, persists telemetry, and computes mission scores. The frontend renders; it never decides. Sixteen routers plus one WebSocket endpoint carry the whole surface, all writing to PostgreSQL through SQLAlchemy."

![routes](images/routes-map.png)

</details>

---

### Q2. ⭐⭐ Name the routes. How are they organised?

**In plain words:** One router file per concern. Survey and trees first, then inspection and inventory, harvest missions, robot control, telemetry, history, and a read-only dashboard. The client uses one generated module, so contracts live in exactly one place.

<details><summary><b>Say this:</b></summary>

"Sixteen REST routers plus one WebSocket, grouped by concern. Survey: create mission, upload images, complete, tiles, tile generation, permanent trees. Detection: two stateless demo endpoints. Trees: summary and detail. Inspection: create, start, upload images, process, complete, fail, plus per-tree lists. Inventory: current and history per tree. Harvest: create, list, items, start, pause, resume, cancel, advance, status. Robot: domain state, navigation plan, simulation start, pause, resume, stop, return-to-dock, recharge, reset, simulation status and config. Telemetry: runs, timeline, tree activity, robot log. Dashboard: one read-only overview aggregate. Health and seed round it out. The frontend consumes all of it through one typed client module, so a contract change fails the build instead of corrupting a screen."

If they dig deeper:
- Commands travel HTTP; live robot frames travel WebSocket /ws/robot, observe-only.
- There are 68 REST endpoints in total (demo-lab reuses two of them)."

</details>

---

### Q3. ⭐⭐ Walk one photo through the whole system. Where does the data go?

**In plain words:** Photo → tile row → detection rows → tree + observation → snapshot → mission item → robot ticks → scored run record. Each step writes append-only history.

<details><summary><b>Say this:</b></summary>

"Upload: images land as survey_images with natural filename order. Tiling: each image becomes a survey_tile with persisted grid row, column, capture order and dimensions. Detection: the tree model writes per-box rows. Matching: each box centre becomes a synthesised GPS point; within 4 metres it reuses a permanent tree, otherwise it creates one with the next write-once code, dock-nearest first. A mission-scoped observation is stored either way. Inspection: close-up detections aggregate into an immutable snapshot and the tree pointer moves. Planning: eligible trees (ACTIVE, has inventory, positive count for the type, not in a live mission) are ordered nearest-neighbour from the depot into an immutable mission. Execution: the pure step function advances the robot; telemetry persists one row per tick plus one per event. Scoring: the run record stores inputs and the deterministic score."

If they dig deeper:
- Observations are rebuilt per mission and never overwritten across surveys.
- Mission creation is intentionally not idempotent; execution steps are."

![pipeline](images/pipeline.png)
![Mission execution state machine from the college report](images/report-robot-state-machine.png)

</details>

---

### Q4. ⭐ How does a tile get a GPS position? Show the math simply.

**In plain words:** One spacing constant (0.001 degrees ≈ 111 metres) times row/column gives the tile centre. A detection's pixel offset converts at about 0.054 m per pixel.

<details><summary><b>Say this:</b></summary>

"SPACING_DEG is 0.001, about 111.32 metres per grid step. Tile centre equals the mission base plus row and column times that spacing. A detection centre converts pixels to metres with metres-per-pixel equal to 111.32 over image width, width only, one scale for both axes, then latitude offset is metres over 111,320 and longitude divides additionally by cos(latitude). At 2048-pixel tiles that is roughly 0.054 metres per pixel. GPS is matching metadata; navigation and display use farm-pixel coordinates, so display accuracy never depends on GPS noise."

If they dig deeper:
- The planner validates the grid before ingest: more images than positions returns HTTP 422.
- Default grid is 2 rows by 4 columns, SERIAL reading order from TOP_LEFT."

![grid](images/survey-grid.png)

</details>

---

### Q5. ⭐⭐ Explain tree matching simply. Then the formula.

**In plain words:** A detection within 4 metres of an existing tree probably is that tree. Closer and box-size-similar wins. Farther than 4 metres, it is a new tree.

<details><summary><b>Say this:</b></summary>

"For each detection we project its GPS point and collect existing trees within 4.0 metres by Haversine distance, boundary inclusive. Each candidate scores 0.7 times proximity, where proximity is one minus distance over 4 clamped at zero, plus 0.3 times a shape term: the product of width ratio and height ratio against the tree's last box, or 1.0 with no prior box. Highest score reuses the tree with a fresh mission-scoped observation; no candidate creates a new write-once code. New trees are created nearest-the-dock first so codes radiate outward. The representative observation shown in the twin follows a fixed rule: highest confidence, then closest to tile centre, then newest mission."

If they dig deeper:
- It is a ratio product, not IoU: min over max on each axis.
- Within one survey the loop is batched: one pass, deferred updates in a single round-trip."

![matching](images/matching.png)

</details>

---

### Q6. 🔥 trap, "Your survey sorted by distance, doesn't that change matching?"

<details><summary><b>Say this:</b></summary>

"No. Sorting changes only *creation order* of new trees, so write-once codes come out dock-first. Match decisions are still highest-score-wins per detection, independent of order. Existing trees keep their codes forever; only brand-new trees benefit from the ordering. On a re-survey nothing is created in the common case, so nothing renumbers."

</details>

---

### Q7. ⭐ How do inventory snapshots work? Why immutable?

**In plain words:** Each inspection writes one frozen count record. A new scan adds a new record and moves the pointer. History is never edited.

<details><summary><b>Say this:</b></summary>

"An inspection session groups close-up images for one tree. On completion, labels aggregate by a single group-by query into a snapshot with total, mature, potential and premature counts, unique per inspection by database constraint. The tree's current pointer moves to it; old snapshots stay frozen forever. Inventory therefore always *replaces*, never accumulates, because harvest removes fruit and deltas would be unverifiable. After a harvest item completes, execution writes a new snapshot with decremented counts and no inspection id, which is how the schema distinguishes scan inventory from harvest decrements."

If they dig deeper:
- Snapshot codes are INV-#### write-once, derived from row id.
- Total counts every detection row; class columns count only normalised known classes."

</details>

---

### Q8. ⭐⭐ How does the planner pick and order trees?

**In plain words:** Eligibility first (active, inspected, has the requested fruit, not already in a live mission). Then nearest-neighbour from the dock, ties to the lower tree id.

<details><summary><b>Say this:</b></summary>

"Eligibility has four gates: availability ACTIVE, a current inventory snapshot exists, the requested type count is positive (mature, potential, premature, or total for all), and the tree is not already in a CREATED, RUNNING or PAUSED mission. Ordering is nearest-neighbour from the depot, which is the active survey's base GPS, using squared Euclidean distance on latitude-longitude. Candidates are id-sorted and the comparison is strict, so ties and the whole order are deterministic. The mission is immutable once created, one item per tree, with expected counts copied from snapshots. Zero eligible trees returns HTTP 400, never an empty mission."

If they dig deeper:
- Fallback if no depot exists: start from the lowest-id eligible tree, still deterministic.
- Manual advance and the simulation loop share one execution service, so records match either path."

</details>

---

### Q9. ⭐ What is the mission score? Derive Run 23.

**In plain words:** 100 × completion × battery factor × status factor. Run 23: completion 100%, battery economy 0.704, status 1.0 → 85.2.

<details><summary><b>Say this:</b></summary>

"Score equals 100 times completion times 0.5 plus 0.5 times battery economy, times a status factor: 1.0 completed, 0.5 aborted, 0.2 failed, clamped to 0 to 100 and rounded to one decimal. Completion is harvested over total trees, minimum one. Battery economy is one minus battery used over 100, clamped. Run 23 harvested 4 of 4 with 29.58 percent battery used, so 100 times 1 times 0.852 times 1.0 gives 85.2. The breakdown JSON stores every input on the run record, so the number is recomputable and auditable. Recharges count as battery jumps of at least 25 percent; efficiency is harvested trees per 100 distance units."

</details>

---

### Q10. ⭐⭐ Explain step(dt) in order. What happens in one tick?

**In plain words:** Advance time, drain battery if active, check low-battery, then act on state. Pure function: same context + same dt, same result.

<details><summary><b>Say this:</b></summary>

"The engine is a pure function of context and dt: no clock, no database, no randomness. Each step advances simulated time, drains battery only in active states clamped at zero, checks the low-battery diversion, then dispatches on state. MOVING interpolates linearly toward the waypoint and snaps exactly on arrival, heading updated. CLIMBING, SCANNING and HARVESTING are timed states of 2, 2 and 3 simulated seconds; overshoot is discarded. Arrival at a tree climbs; harvest end completes the item through the shared execution service and decrements inventory; dock arrival completes the mission. Finished or non-positive dt is a no-op. The scheduler is the only wall-clock reader, ticking every 0.1 real seconds at a speed factor, default 60 times, with dt capped at 0.1 times speed times 4."

If they dig deeper:
- Battery drain in code is 0.1/60 percent per simulated second, about 1 percent per 10 real seconds at 60 times.
- Events per tick: Moving, WaypointReached, TreeReached, HarvestStarted, HarvestFinished, BatteryLow, ReturnedToDock, MissionCompleted."

![battery](images/battery.png)

</details>

---

### Q11. ⭐ The state machine: states, edges, and who may change status.

**In plain words:** Eight states, 17 legal moves out of 64 possible pairs, zero self-moves. Only one component may change the robot's persisted status.

<details><summary><b>Say this:</b></summary>

"The states are DOCKED, IDLE, MOVING, CLIMBING, SCANNING, HARVESTING, RETURNING and ERROR. The operational chain runs DOCKED to IDLE to MOVING, then CLIMBING, SCANNING, HARVESTING and back to MOVING; MOVING may divert to RETURNING, which ends DOCKED. Every state may fault to ERROR, and ERROR recovers only to RETURNING or IDLE. That is 17 legal edges of 64 ordered pairs with zero self-transitions, proven exhaustively in experiment E3. The state machine is the only component allowed to mutate persisted robot status; illegal requests return HTTP 400 with no mutation. The scheduler's run phase is separate and never written into robot status."

![sm](images/statemachine.png)

</details>

---

### Q12. 🔥 trap, "Low battery diverts from any state, right?" (the honest defect)

<details><summary><b>Say this:</b></summary>

"Half right, and this is our known defect, stated openly. The intent is diversion from any active state, and the engine comments say so. But the frozen table only allows RETURNING from MOVING and ERROR, there is no CLIMBING, SCANNING or HARVESTING to RETURNING edge. So a low-battery crossing during a timed task raises an illegal transition and the run records FAILED. The stress test also showed the fixed 20 percent threshold ending runs DOCKED at 0.0 percent. Fix path, in order: add the three edges or defer diversion to task end, then make the threshold distance-aware. We keep the table frozen until that change is reviewed as one unit."

</details>

---

### Q13. ⭐⭐ Telemetry: what is stored and broadcast per tick?

**In plain words:** One telemetry row per tick, one event row per event, one WebSocket frame per tick. Append-only; browsers watch, never drive.

<details><summary><b>Say this:</b></summary>

"Per tick the telemetry service appends exactly one RobotTelemetry row, status, battery, farm-pixel position, heading, speed, waypoint index, completed count, plus one RobotEvent row per engine event with JSON detail. The WebSocket gateway sends one frame per tick carrying simulated time, scheduler phase, mission id, the robot snapshot, the tick's events and run status. Clients are observe-only; commands travel HTTP the other way. A late joiner receives an immediate snapshot frame. Row counts match frame counts one-to-one in the functional audit, which is how the persistence path was verified."

![telemetry](images/telemetry.png)

If they dig deeper:
- A disconnecting client never stops the run; sockets are pruned.
- The first late-joiner snapshot is a placeholder; the next real tick corrects it."

</details>

---

### Q14. 🔥 trap, "Deterministic? Prove it. Where does it break?"

<details><summary><b>Say this:</b></summary>

"Two halves, stated precisely. The engine is pure and there is no random or seed anywhere in the backend, so given the same context and dt sequence traces are byte-identical: experiment E1 ran 100 randomised missions twice and SHA-256 trace hashes matched 100 of 100. Live runs are not bit-deterministic, because the scheduler derives dt from wall-clock monotonic time and timestamps use utcnow throughout. So determinism is a property of the engine and of scripted replays; wall-clock execution is reproducible in behaviour, not bit-for-bit. Anyone claiming bit-identical live runs is overselling."

</details>

---

### Q15. ⭐⭐ Name experiments E1 to E7 with headline numbers.

<details><summary><b>Say this:</b></summary>

"E1 determinism: 100 of 100 SHA-256 trace matches over two runs. E2 routing: nearest-neighbour excess over the exact optimum is 5.6 to 9.2 percent for 5 to 8 trees, worst case 30.3 percent; versus 2-opt it grows from 10.1 percent at 10 trees to 16.7 percent at 100; random order is 1.7 to 5.3 times longer. E3 legality: 17 legal, 47 illegal of 64 pairs, zero self-transitions, 7 of 7 states fault to Error. E4 invariants: zero illegal transitions attempted in 100 missions, 100 of 100 finished Docked, 88 of 100 harvested everything, mean 4.4 transitions per tree. E5 checks visiting order over 16 grid and origin configurations. E6 matching: zero duplicates up to 1.1 metres of re-survey error, then 11 at 2.2 metres and 19 at 4.3. E7 throughput: 114,575 to 119,599 one-second steps per second on one core, over 800 times the 60 per second real-time needs at 60 times speed. All simulation experiments with fixed seeds, stated as such."

![route](images/route-excess.png)

![dupes](images/matching-error.png)

</details>

---

### Q16. ⭐⭐ Database: why manual init_db instead of Alembic? What tables matter?

**In plain words:** 22 tables, schema created plus idempotent column additions at startup. Small schema, tiny team, boring and re-runnable beats migration history here.

<details><summary><b>Say this:</b></summary>

"The schema has 22 tables: survey missions, images, tiles and tile detections; trees and observations; inspections, images and coconut detections; inventory snapshots; harvest missions and items; the robot singletons (robot, dock, battery, configuration); state transitions, telemetry, events and runs; plus two legacy tables retained live. We deliberately skipped Alembic: init_db runs create_all plus idempotent ALTER statements at import, backfills write-once codes like TREE-0001, and seeds the robot singleton. For a small schema owned by a four-person team that is reviewable in one file and safe to re-run on every deploy. The honest trade-off: schema history lives in code review, not migration files."

If they dig deeper:
- Pointers (current_inventory_id, current_observation_id) are plain integers by design to avoid circular foreign keys.
- Uniqueness is enforced where it matters: one tile per image, one snapshot per inspection, one item per tree per mission."

</details>

### Q17. ⭐⭐ Why does the system use HTTP commands and a WebSocket stream?

**In plain words:** Commands are occasional requests; robot position and status change continuously.

<details><summary><b>Say this:</b></summary>

"HTTP is a natural fit for explicit actions such as creating a mission, starting or pausing a run, or requesting history. The WebSocket keeps one connection open so the backend can push changing robot state and telemetry frames without the browser polling repeatedly. The browser is an observer of those frames; it does not run the simulation or decide whether a command is legal."

</details>

### Q18. ⭐ What does a route return when an input is invalid?

<details><summary><b>Say this:</b></summary>

"The API validates requests at the boundary and returns an HTTP error with a reason rather than silently creating partial domain state. For example, the fixed survey plan has eight positions by default, so an upload with more images is rejected with 422. A missing or ineligible tree or mission is also rejected according to the endpoint contract. The frontend can display that response, but the backend owns the decision."

</details>

### Q19. ⭐⭐ How does a re-survey avoid making a new tree every time?

<details><summary><b>Say this:</b></summary>

"The backend derives a candidate position for each detection and looks for existing trees within an inclusive 4 m Haversine radius. It scores nearby candidates with GPS proximity and bounding-box geometry, reuses the best match, and creates a permanent tree only if no candidate qualifies. It also appends a new observation for the survey instead of overwriting the old observation."

</details>

### Q20. ⭐⭐ What is stored in a TreeObservation that is not stored on Tree?

<details><summary><b>Say this:</b></summary>

"Tree is the long-lived identity and current pointers. TreeObservation is the survey-specific evidence: mission and tile, pixel position, bounding box, confidence, and the observation’s GPS estimate. Keeping observations mission-scoped lets the system preserve what each survey saw while the permanent tree record remains stable. The representative-observation pointer selects which observation the viewer currently displays."

</details>

### Q21. ⭐ Why store both raw detections and permanent trees?

<details><summary><b>Say this:</b></summary>

"A raw detection is what the model returned for one image. It can be duplicated across surveys or fail to match a known tree. A permanent tree is the deduplicated domain identity used by inventory and mission planning. Keeping both preserves model evidence and makes the business-level matching decision auditable."

</details>

### Q22. ⭐⭐ Why PostgreSQL and SQLAlchemy for the project?

<details><summary><b>Say this:</b></summary>

"PostgreSQL gives us relational constraints and transactions for linked missions, trees, observations, inventories, and telemetry history. SQLAlchemy provides the Python model/query layer used by the FastAPI backend. The database is the durable source of truth while the browser and simulator hold transient working state. Neon supplies managed PostgreSQL for the deployed environment; it does not change the relational model."

</details>

### Q23. ⭐⭐ Why is tree inventory not added together across inspections?

<details><summary><b>Say this:</b></summary>

"Each inspection describes one observation at one time, so a new snapshot replaces the current pointer rather than adding its coconut counts to earlier scans. If we accumulated counts, the same coconut could be counted repeatedly. Older immutable snapshots remain available for history, while the current pointer gives planning a clear latest view."

</details>

### Q24. ⭐⭐ What does the harvest planner optimize, and what does it not optimize?

<details><summary><b>Say this:</b></summary>

"The planner filters trees using the requested harvest class and each tree’s latest inventory, then creates an immutable queue ordered by nearest neighbour from the dock. It does not solve the full travelling-salesperson problem exactly, model terrain, or include a field robot’s physical climb time and obstacles. We compared the route with exact references at small sizes to quantify the distance trade-off."

</details>

### Q25. ⭐ What belongs in the simulation engine, and what belongs in its scheduler?

<details><summary><b>Say this:</b></summary>

"The engine’s `step(dt)` advances a supplied amount of simulation time and returns the next state and events. It does not read the wall clock. The scheduler is the wall-clock driver: it chooses each real elapsed interval, advances the engine, persists outcomes, and publishes events. This separation makes the engine repeatable with fixed `dt` and keeps real-time scheduling outside the domain transition logic."

</details>

### Q26. ⭐⭐ How does the state machine prevent impossible robot states?

<details><summary><b>Say this:</b></summary>

"One frozen transition table is the allow-list for every status change. The state machine rejects a transition that is not in that table, and other components must use it instead of directly assigning robot status. We exhaustively checked all 64 ordered state pairs: 17 are legal and none is a self-transition. That is a software invariant, not a safety certification for physical hardware."

</details>

### Q27. ⭐⭐ What happens if a browser disconnects from WebSocket telemetry?

<details><summary><b>Say this:</b></summary>

"The simulation and persistence belong to the backend scheduler, not to a browser connection. A disconnect stops that client receiving frames, but does not stop the run. The client can reconnect and read current status through the supported API and resume observing new frames. The end-to-end experiment checked that a disconnecting client did not terminate the mission."

</details>

### Q28. ⭐ What is the difference between telemetry and events?

<details><summary><b>Say this:</b></summary>

"Telemetry is a time-series record of robot measurements and state such as position, battery, and simulation time. Events record named occurrences such as transitions or mission actions with their details. Both are append-only evidence, but they answer different questions: telemetry shows how state evolves; events explain what happened. The gateway can include recent events alongside a current status frame."

</details>

### Q29. 🔥 Does a passing fixed-step replay prove a live deployed run is perfectly deterministic?

<details><summary><b>Say this:</b></summary>

"No. The engine is deterministic when it receives the same state and fixed `dt` sequence, and the E1 test reproduced identical traces in 100 of 100 seeded missions. A live scheduler reads real elapsed time, which can vary, and database or process timing is external. So we claim deterministic engine behaviour under controlled inputs, not bit-identical wall-clock runs in production."

</details>

### Q30. ⭐⭐ Why batch database writes during survey processing?

<details><summary><b>Say this:</b></summary>

"The managed database has network round-trip cost. Writing hundreds of detections or observations one row at a time repeats that delay. The survey pipeline batches inserts and updates into a small number of statements while preserving the same matching result and failure handling. This addresses the real bottleneck we measured: database round trips, not YOLO inference."

</details>

### Q31. ⭐ What does idempotent processing mean here?

<details><summary><b>Say this:</b></summary>

"Repeating a processing operation for the same mission should not create duplicate detections, permanent trees, or observations beyond the intended survey evidence. Matching reuses existing permanent tree IDs, and the processing path can safely reprocess pending or failed tiles. Idempotency makes retry and recovery safer when a database or worker operation fails."

</details>

### Q32. 🔥 Why does the low-battery rule not guarantee a safe return in every state?

<details><summary><b>Say this:</b></summary>

"The current legal transition table has no direct transition from CLIMBING, SCANNING, or HARVESTING to RETURNING. If battery becomes low there, the run can fail rather than divert immediately. That is a known software limitation in the present state graph. A safer next design would need a validated recovery path and a distance-aware reserve rule, followed by tests that prove every active state can reach a safe dock state."

</details>

### Q33. ⭐ What does the API boundary protect?

<details><summary><b>Say this:</b></summary>

"It keeps user input, transport formats, and validation at the edge while domain rules remain in backend services. For instance, the frontend can ask to start a mission, but the backend checks mission state, robot state, and legal transitions before doing it. That makes the same rule apply to UI actions, scripts, and a future hardware adapter."

</details>

---

## Numbers to quote from this file

| Thing | Number |
|---|---|
| Endpoints | 68 REST + 1 WebSocket |
| Matching | at most 4.0 m · 0.7 GPS + 0.3 shape (ratio) |
| Timed actions | climb 2 s · scan 2 s · harvest 3 s |
| Battery (code) | 0.1/60 %/sim-s · threshold 20% · critical 5% unused |
| Score | 100·completion·(0.5+0.5·econ)·{1.0/0.5/0.2} → Run 23 = 85.2 |
| State machine | 8 states · 17/64 legal · 0 self |
| Telemetry | 1 row/tick + 1 row/event · 1 WS frame/tick |

## 🔥 Traps in this file

- **RETURNING edges missing** (Q12), the deepest known defect; own it with the fix path.
- **Drain rate**: code `0.1/60`, paper says 1%/real-s. Answer with code + "recalibrated in V5.2".
- **Determinism scope** (Q14): engine pure, live runs not bit-identical.
- **Tie-breaks**: matching has no explicit tie-break; planner NN does (lowest id).
