# 01 · Story & Timeline

> **How to read this file:** the "tell me about your project" spine. Every version change answers *why*, because examiners love "why did you change it?"
>
> **Words defined once:** *Frozen* = architecture locked; later work may polish, never redesign that layer. *Twin* = the persistent digital plantation model.

---

### Q1. ⭐ Tell us about your project. What is Veraxis?

**In plain words:** A digital twin platform that turns drone photos into a permanent, queryable model of a coconut plantation, then drives a simulated climbing robot to harvest by maturity.

<details><summary><b>Say this:</b></summary>

"Veraxis is a digital twin platform for autonomous coconut harvesting. Coconut harvesting today depends on human climbers working 15 to 25 metres up a trunk, and growers keep no per-tree digital record of what is ready. Our system closes that gap in ten stages: a drone survey feeds YOLO tree detection, GPS matching creates permanent records, and the twin shows them. A close-up model classifies ripeness, inventory snapshots track maturity, a planner builds a harvest mission, and a simulated robot executes it under a state machine with WebSocket telemetry. Runs are scored and stored for audit; the simulation step can be replayed with fixed inputs, while live runs use wall-clock timing."

</details>

---

### Q2. ⭐ Why coconut harvesting? What is the real-world problem?

**In plain words:** Danger, labour shortage, and no records. Three problems, one system.

<details><summary><b>Say this:</b></summary>

"Three problems meet here. Safety and labour: climbing palms is dangerous and young workers avoid it, so farms cannot staff harvests. Information: a palm carries bunches at different maturity stages on the same crown, and farmers keep no per-tree record, so harvest decisions rest on memory, which cuts yield both ways, wrongly felling unripe fruit and missing ripe fruit. Integration: detection papers stop at classification, climbing prototypes assume a human decided what to cut, and nobody maintained a persistent plantation record. Veraxis is the connecting layer between those three lines of work."

</details>

---

### Q3. ⭐⭐ Why two actors, a drone *and* a robot? Why not one drone?

**In plain words:** Finding trees is a wide job from above; judging ripeness is a close job at the canopy. Different jobs, different models.

<details><summary><b>Say this:</b></summary>

"Because the two jobs need different viewpoints. Finding and locating every tree is wide-area and top-down, which a drone does cheaply in one flight. Judging ripeness is close-up: from altitude you cannot reliably tell a mature bunch from a potential one, so a climbing robot inspects each crown at centimetre distance. Splitting the senses lets us specialise each detector (tree finding at conf 0.40, ripeness at effective 0.25) and retrain either without touching the other. It also matches how a real farm works: survey wide, verify close. That separation is the core design decision of the whole project."

![pipeline](images/pipeline.png)

</details>

---

### Q4. ⭐ What is a digital twin here? How is it different from a map?

**In plain words:** A map shows where things are. Our twin remembers every tree's identity, position and ripeness over time, and updates from each new survey without duplicating trees.

<details><summary><b>Say this:</b></summary>

"A map shows where things are. Our twin is a persistent, queryable object: every surveyed tree has a permanent identity, a position, an observation history and a ripeness inventory that survives across surveys. The view is a mosaic of the actual survey tiles with detection boxes overlaid, built from persisted grid coordinates, not a stitched orthomosaic. GPS is backend metadata; the primary spatial truth is farm-pixel coordinates shared between mosaic, overlay and robot layer, so everything always agrees. V1 used Leaflet with OpenStreetMap; V2 froze the twin and removed the map, because OSM has no trees, needs network, and adds noise."

If they dig deeper:
- The twin accepts re-surveys without duplicating trees; identity is decided by matching, not by the viewer.
- Selected-tree details load from data the viewer already holds, so the drawer never refetches the farm."

![versions](images/versions.png)

</details>

---

### Q5. ⭐ Walk me through the ten stages end to end.

<details><summary><b>Say this:</b></summary>

"One, a drone flies a fixed grid and images upload as a survey mission. Two, the planner tiles them onto planned positions, eight in the demo, and validates the count. Three, the YOLOv8 tree detector finds palms in every tile. Four, each detection gets a synthesised GPS position and is matched against existing trees, dock-nearest codes first. Five, the twin renders the mosaic with boxes. Six, close-up inspection images go to the ripeness model. Seven, counts become an immutable inventory snapshot. Eight, the planner selects eligible trees and orders them nearest-neighbour into an immutable mission. Nine, the simulated robot executes it: move, climb, scan, harvest, under a state machine with live telemetry. Ten, the finished run is scored and kept in history for analytics. The eight-tile demo produced 243 detections that became exactly 243 permanent trees."

</details>

---

### Q6. ⭐⭐ V2 is "frozen", V5 is deployed. What changed each version, and why?

**In plain words:** Each freeze locked one layer. V1 proved detection. V2 froze the twin. V3 froze the robot. V4 polished. V5 localised. V5.2 hardened and shipped.

<details><summary><b>Say this:</b></summary>

"V1 was a detection demo with polling and a Leaflet map. V2.0 froze the digital twin: instead of an OSM map we built the viewer from the survey tiles themselves, because the map had no trees, needed network, and knew nothing about the plantation. V3.0 froze the robot side: one simulated robot, backend-owned execution, WebSocket telemetry replacing polling, and a pure step function so runs are replayable. V3.8 redesigned navigation and the home page. V4 polished the registry and hero experience. V5.0 added seven-language support. V5.2 hardened everything (dock-ordered tree creation, battery recalibration, batched database work) and is the live deployed system at project version 5.2, git HEAD 8ee6e57.

If they dig deeper:
- Frozen means that layer's architecture is locked; later work extends presentation or parameters, never contracts.
- The V2 freeze had five locks: no stitching, tile geometry in observations, a fixed representative rule, persisted grid coordinates, and a single viewer."

</details>

---

### Q7. ⭐⭐ Why did we *remove* Leaflet instead of keeping a real map?

**In plain words:** We tried it. It showed streets, not trees, needed internet, and knew nothing about our plantation. The tiles themselves are the better map.

<details><summary><b>Say this:</b></summary>

"We did try it, in V1. Three measured problems ended it. OpenStreetMap has no coconut trees, so the map showed roads where the plantation should be. It needs network access, which farms often lack. And it knows nothing about our detections, so boxes would need a second alignment system we would have to fight forever. The survey tiles already are the freshest possible map of the farm, with detections aligned by construction. Decision 1 of the V2 freeze records this, with its exit condition: revisit only if a mapping library ever beats our own tiles on evidence."

</details>

---

### Q8. ⭐ Why immutable snapshots and missions? What does that buy?

**In plain words:** History can never be silently rewritten. Scores recompute to the same number. Bugs in later code cannot change what already happened.

<details><summary><b>Say this:</b></summary>

"Immutability is our integrity model. An inventory snapshot is written once per inspection and never edited; a new scan appends and moves the pointer. A harvest mission cannot change its route after planning. Telemetry and events are append-only. That buys three things: history is always reconstructable, the deterministic score can be recomputed from stored inputs and must agree with itself, and later code cannot quietly rewrite the past. The cost is storage growth, bounded by mission scale and becoming a retention question only at multi-season deployment."

</details>

---

### Q9. 🔥 trap: "You simulated the robot. So you built nothing real, right?"

<details><summary><b>Say this:</b></summary>

"The robot is simulated, yes, and we say so plainly in our limitations. What is real is the software contract around it: the same HTTP command set and WebSocket frame a physical robot would obey, the same pure step function deciding every tick, and the same state machine guarding every transition. Swapping in hardware means replacing one component, the engine, behind the contract, not rewriting the platform. What we do not claim is mechanical: climbing, grasping and cutting are unevaluated. Our claims are software claims, and every one is measured: 100 of 100 deterministic replays, 17 of 64 legal transitions proven exhaustively, routing within 5.6 to 9.2 percent of optimal.

If they dig deeper:
- The scheduler is the only component that reads the wall clock; that seam is exactly what hardware replaces.
- File 03 covers the full hardware plan and prices."

</details>

---

### Q10. ⭐⭐ What are the honest limits of this system today?

**In plain words:** Simulated robot, daylight-only datasets, synthetic GPS, one farm, one robot, no auth, DOM rendering ceiling. Every limit has a named remedy.

<details><summary><b>Say this:</b></summary>

"Five limits, all stated in our limitations section. One: the robot is simulated, so mechanics are unevaluated. Two: detector accuracy comes from public datasets captured in daylight only, so field accuracy may drop. Three: GPS positions are synthesised from the tile grid, not real geotags, so absolute positions are synthetic while relative geometry is consistent. Four: one farm, one robot, no authentication. Five: the twin renders tree boxes as DOM elements, which performs well at about 300 trees but needs canvas rendering for several thousand. The ripeness validation split is also small at 618 images, so per-class numbers carry wider uncertainty than the tree detector's."

</details>

### Q11. ⭐⭐ What exactly is implemented, and what is still simulated or proposed?

**In plain words:** The software workflow is implemented; the physical farm actors are not connected.

<details><summary><b>Say this:</b></summary>

"The deployed software includes survey upload and tiling, YOLO inference, persistent tree matching, the twin viewer, inspection and inventory, harvest planning, robot simulation, telemetry, and history. The flight planner and the climbing robot are software simulations. A physical survey drone, climbing mechanism, and farm-side sensing package are proposed integration targets. The report calls the platform hardware-ready because the interfaces are designed for that substitution; that phrase does not mean field hardware is already operating."

</details>

### Q12. ⭐ What would a farmer use the system for on an ordinary day?

**In plain words:** See which trees were surveyed and inspected, then plan work from the latest recorded inventory.

<details><summary><b>Say this:</b></summary>

"A farmer or operator can review the plantation survey in the twin, inspect a tree record, see its latest ripeness inventory and history, and create a harvest mission for a chosen class of coconut. The current project demonstrates this end-to-end with uploaded images and a simulated robot. A real farm deployment would still need device integration and field validation before those actions could be relied on operationally."

</details>

### Q13. ⭐⭐ Why build a platform instead of only a detector or a climbing robot?

**In plain words:** A detector finds objects and a climber moves, but the farm still needs identity, inventory, planning, and history.

<details><summary><b>Say this:</b></summary>

"A detector by itself gives boxes for one set of images; it does not tell us whether a tree was seen before or what its last inspection found. A climbing mechanism by itself does not decide which tree to visit or what to harvest. We built the connecting software layer: stable tree identity, time-stamped inventory, immutable mission order, controlled execution, and history. That integration is our contribution."

</details>

### Q14. ⭐⭐ Why call this a digital twin instead of a farm dashboard?

**In plain words:** The dashboard is a view; the twin is the persistent model and its history behind that view.

<details><summary><b>Say this:</b></summary>

"The dashboard summarizes current information. The twin combines persisted survey tiles, detections, permanent tree identities, mission-scoped observations, and linked inventory snapshots. A new survey can update observations while preserving the tree identity and earlier history. The interface visualizes that model as the tile mosaic; it is not the model itself."

</details>

### Q15. 🔥 Is the system autonomous if a person uploads images and starts the mission?

<details><summary><b>Say this:</b></summary>

"The project automates the software decisions after the operator supplies a survey and mission intent: detection, matching, eligible-tree selection, route ordering, and simulated execution. It is not a fully unattended physical farm system. The uploaded survey and mission start are user actions, and real-device autonomy has not been field-tested. We describe the scope precisely rather than calling the complete farm operation autonomous today."

</details>

### Q16. ⭐⭐ How do you know the end-to-end workflow worked?

<details><summary><b>Say this:</b></summary>

"We ran an end-to-end scenario: eight survey images produced eight tiles and 243 detections, matching created 243 permanent tree records, an inspection produced a stored inventory snapshot, and a one-tree harvest mission completed through the simulator and produced a run-history record. We separately tested deterministic fixed-step replays, legal state transitions, route quality, and matching sensitivity. Those results show integration and software behaviour; they are not a physical field trial."

</details>

### Q17. ⭐⭐ What is the difference between the demonstration workflow and a farm deployment?

<details><summary><b>Say this:</b></summary>

"The demonstration uses uploaded images, configured grid geometry, synthetic GPS derived from that geometry, and a simulated robot. A farm deployment would need real drone capture metadata, local calibration, reliable close-up imaging, a physically validated climbing and cutting mechanism, safety interlocks, and trials across farms and lighting conditions. The shared software interfaces make integration possible, but each of those field requirements still needs evidence."

</details>

### Q18. ⭐ What does “frozen architecture” mean?

<details><summary><b>Say this:</b></summary>

"Frozen means we agreed on the core contract and responsibility boundaries for that layer. Later work can improve quality or add compatible detail, but should not silently replace the architecture. For example, the twin keeps one farm-pixel transform shared by mosaic, overlay, and robot layer; changing only one of those would break alignment."

</details>

---

## Numbers to quote from this file

| Claim | Number |
|---|---|
| Pipeline stages | 10 |
| Demo survey | 8 tiles → 243 detections → 243 permanent trees |
| Versions | V2.0 twin frozen · V3.0 robot frozen · V5.2 live |
| HEAD | 8ee6e57 (project version 5.2) |

## 🔥 Traps in this file

- **"Simulation = fake"**: answer Q9 directly, contracts real and measured, mechanics explicitly not claimed.
- **Stale HEADs in old docs**: AGENTS/CURRENT lag git; quote 8ee6e57 / version 5.2.
- **Docs lag code**: spec appendix diagrams and battery numbers are stale; code governs.
