# 07 · The 22 Research Papers

> **How to use this file:** the examiner will ask "which papers did you study and what did you take from them?" Answer in this order per paper: **what it does → its result → what we took**. Papers [1]-[12] are the report's literature survey (verified against publisher records). Papers [13]-[22] are the IRJMETS paper's technical references.
>
> **The one-sentence story:** detection papers stop at classification, climber papers assume a human decided, and nobody kept a persistent plantation record. Our system is the connecting layer between those three lines.

---

### [1] Cabaluna, Bahinting & Alindayo (2024), computer-vision coconut monitoring

**What it does:** A YOLOv8 detector watches mature coconut fruits and presents results on a web dashboard for growers.
**Outcome:** Proves YOLOv8 grading plus a dashboard is practical and useful for farmers.
**What we took:** It is the closest published system to our monitoring layer, and our ripeness stage builds past it: where theirs stops at display, ours writes immutable inventory and composes harvest missions.

---

### [2] Amitha et al. (2025), PickPerfect maturity detector and harvester

**What it does:** Pairs a CNN-based maturity grader with a mechanical harvester.
**Outcome:** The closest published combination of perception plus harvesting hardware.
**What we took:** The pairing pattern validates our architecture. Its limits define our gap: it needs controlled capture and manual support, and keeps no plantation record between runs, which is exactly the layer we added.

---

### [3] Shiju, George & Jemima (2025), YOLOv8 maturity detection with timeline

**What it does:** Detects coconut maturity with YOLOv8n and predicts the harvest timeline window.
**Outcome:** mAP@0.5 of 76.1% on 155 test images and 1,952 instances, with Mature the hardest class, the same pattern we measured independently.
**What we took:** Independent confirmation that Mature is the bottleneck class, and that timeline thinking belongs in inventory records, which our snapshots preserve per tree.

---

### [4] Luthfie & Alamsyah (2025), CNN vs YOLOv8 maturity classification

**What it does:** Classifies coconut maturity levels with a CNN and with YOLOv8.
**Outcome:** YOLOv8 reached 90.5% mAP with 99.3% precision on their dataset, ahead of the plain CNN.
**What we took:** Direct evidence for choosing a modern single-stage detector over a specialised classifier for grading, on their data and on ours.

---

### [5] Fu, Zheng, Wang, Huang & Fu (2025), multi-class coconut clusters under occlusion

**What it does:** Detects multi-class coconut clusters partly hidden by fronds, aimed at robotic picking.
**Outcome:** Cluster-level detection works under occlusion, which whole-tree grading misses.
**What we took:** Our named research direction: occlusion-aware bunch targeting is where detection improves harvest yield per visit, since a robot should aim at bunches, not crowns.

---

### [6] Megalingam et al. (2021), Amaran climber-harvester

**What it does:** A field-tested unmanned robotic coconut tree climber and harvester.
**Outcome:** Tested to 15.2 m trees, trunk circumference 0.66 to 0.92 m, inclination to 30 degrees (IEEE/ASME Transactions on Mechatronics).
**What we took:** The mechanical envelope our hardware plan targets, and proof that autonomous climbing is buildable, our contribution is the software around such a machine.

---

### [7] Zheng et al. (2024), coconut picking robot with climbing

**What it does:** An STM32-controlled picking robot that climbs and picks.
**Outcome:** Demonstrates the full climb-pick cycle on a coconut palm.
**What we took:** Independent confirmation of the climber-plus-picker decomposition, and of embedding control at the machine level, which our HTTP/WebSocket contract deliberately mirrors.

---

### [8] Megalingam, Thirutheri & Manoharan (2024), robotic tree climbers survey

**What it does:** Surveys tree-climbing robots and strategies across designs.
**Outcome:** Maps why field deployment still lags: trunk variability, reach geometry, cost of failure.
**What we took:** The deployment-barrier list we answer in our hardware plan (compliant grip, distance-aware return, honest limits).

---

### [9] Megalingam et al. (2017), survey on robotic coconut climbers

**What it does:** An earlier survey of existing coconut-climbing methods and techniques.
**Outcome:** Establishes the method families (wheeled, gripper, inchworm) before the modern prototypes.
**What we took:** Historical grounding for choosing a wheeled climber body with a grip belt in our hardware plan.

---

### [10] Kumar, Bej & Pandey (2023), status and scope in India

**What it does:** Reviews automated coconut harvesting in the Indian context.
**Outcome:** Records labour scarcity, farm fragmentation and cost sensitivity as the binding constraints.
**What we took:** Our budget-first hardware pricing and smallholder framing come straight from this constraint analysis.

---

### [11] Dubey & Rathod (2016), Arduino climbing and harvesting robot

**What it does:** An Arduino-based autonomous climber and harvester prototype.
**Outcome:** Early low-cost proof that automated climbing control is feasible.
**What we took:** The low-cost control lineage; our design generalises it from a single-task prototype to a fleet-ready software platform.

---

### [12] Sengun, Aksoy, Sertel & Fransson (2025), YOLOv8 vs YOLOv11 on UAV tree detection

**What it does:** Controlled benchmark of YOLOv8 and YOLOv11 for tree detection on UAV RGB and laser data.
**Outcome:** YOLOv8 beats YOLOv11 at every scale at 640-pixel input.
**What we took:** The decisive evidence for our detector choice in exactly our deployment regime (drone tiles at 640px). We cite it in the viva whenever v11 comes up.

---

### [13] Redmon et al. (2016), YOLO: real-time object detection

**What it does:** Introduces single-pass detection: one regression predicts boxes, classes and confidences.
**Outcome:** Real-time detection became practical on modest hardware.
**What we took:** The foundational bet of our perception layer: one fast pass per image, twice (trees from above, fruit up close).

---

### [14] Jocher, Chaurasia & Qiu (2023), Ultralytics YOLOv8

**What it does:** The reference YOLOv8 implementation: anchor-free decoupled head, C2f backbone blocks, mature training pipeline.
**Outcome:** The de facto production detector framework.
**What we took:** Our exact training and inference stack, including defaults we deliberately kept identical across both models for comparability.

---

### [15] Koirala et al. (2019), MangoYOLO fruit detection and load estimation

**What it does:** Benchmarks deep fruit detection and orchard load estimation for mango.
**Outcome:** Shows detectors can count and estimate yield from imagery at orchard scale.
**What we took:** Precedent that agricultural detection generalises beyond lab demos, support for choosing a YOLO-family detector for plantation work.

---

### [16] Bargoti & Underwood (2017), deep fruit detection in orchards

**What it does:** Deep networks for fruit detection in orchard imagery.
**Outcome:** Early proof that learned detectors beat hand-crafted pipelines in orchards.
**What we took:** The same conclusion from the other direction: our ripeness counts as inventory rest on this family of methods being field-proven.

---

### [17] Grieves & Vickers (2017), digital twin concept

**What it does:** Defines the digital twin: a persistent virtual counterpart kept in step with its physical asset.
**Outcome:** The concept that justifies treating a plantation as a long-lived digital object rather than a one-off detection result.
**What we took:** The architectural thesis of the whole project: append-only twin state updated by survey and inspection events.

---

### [18] Rosenkrantz, Stearns & Lewis (1977), heuristics for the travelling salesman problem

**What it does:** Analyses worst-case behaviour of TSP heuristics including nearest-neighbour.
**Outcome:** NN is fast and decent, with analysable worst cases that grow with problem size.
**What we took:** The theoretical frame for our routing result: 5.6 to 9.2 percent excess at plantation scale, worst case 30.3 percent, exactly the predicted pattern.

---

### [19] Croes (1958), solving travelling-salesman problems

**What it does:** Introduces 2-exchange (2-opt) local search for tour improvement.
**Outcome:** The standard way to strengthen a greedy route.
**What we took:** Our named upgrade path: a 2-opt pass removes a further 10 to 17 percent of travel for little code, and our planner's deterministic NN order is the clean starting point for it.

---

### [20] Harel (1987), statecharts

**What it does:** Formalises hierarchical finite state machines for reactive systems.
**Outcome:** The reference formalism for modelling control behaviour as explicit states and transitions.
**What we took:** The spirit of our frozen transition table: 8 states, 17 legal edges, one component allowed to change status, fault recovery defined for every state.

---

### [21] Fette & Melnikov (2011), the WebSocket protocol (RFC 6455)

**What it does:** Standardises full-duplex browser-server communication over one connection.
**Outcome:** Live push without polling became a web primitive.
**What we took:** Our telemetry channel: one frame per tick, observe-only clients, replacing the V1 polling design entirely.

---

### [22] Nair (1989), coconut cultivation practices (ICAR-CPCRI)

**What it does:** The Indian reference for coconut agronomy, including planting spacing.
**Outcome:** Palms are typically planted 7.5 to 9 metres apart.
**What we took:** The spacing assumption behind our 4-metre matching radius, and the maturity class meanings our inventory records.

---

## How to use this file in the room

1. Examiner: *"Name two papers you built on."* → Cabaluna [1] for monitoring scope, Grieves [17] for the twin thesis; then the gap sentence.
2. Examiner: *"Why YOLOv8 over v11?"* → Sengun [12] benchmark, every scale, 640px.
3. Examiner: *"Is NN routing good enough?"* → Rosenkrantz [18] bound behaviour, measured 5.6-9.2% at our scale, Croes [19] as the named upgrade.
4. Examiner: *"Any hardware evidence?"* → Amaran [6] field envelope, Dubey [11] low-cost lineage, Kumar [10] Indian constraints.

## Synthesis: how the 22 papers shape the project

The review is strongest when grouped by the gap each group leaves:

| Research strand | Papers | What it contributes | Gap Veraxis addresses |
|---|---|---|---|
| Coconut maturity and vision | [1]–[5], [12]–[16] | Coconut maturity labels, aerial tree detection, detector design, occlusion handling, and benchmark evidence | Many systems stop at a detector or dashboard; Veraxis connects detections to persistent tree inventory and harvest missions. |
| Coconut-climbing mechanisms | [6]–[11] | Climber designs, harvesting mechanisms, India-specific constraints, and surveys of the mechanical field | Mechanism papers do not provide the complete persistent plantation, inventory, and mission-history platform. |
| Digital twins and system communication | [17], [20], [21] | Persistent digital counterparts, explicit state models, and browser-server streaming | These foundations support our twin and simulator architecture, but do not validate a physical coconut robot. |
| Route planning and agronomy | [18], [19], [22] | Fast routing heuristics, stronger route refinements, and coconut spacing/maturity context | Our Nearest-Neighbour route is deliberately modest and measured; field geometry and yield economics remain future work. |

### Q23. ⭐⭐ What research gap does the project claim?

<details><summary><b>Say this:</b></summary>

"The gap is integration. The literature has work on coconut maturity detection, UAV tree detection, climbing mechanisms, digital twins, and routing, but these usually address separate layers. Veraxis brings a persistent farm model, two viewpoint-specific detectors, inventory snapshots, mission planning, and a simulated execution history into one platform. We do not claim that no related system exists anywhere or that our algorithms are novel."

</details>

### Q24. 🔥 Do the 22 papers prove that our system is better than existing systems?

<details><summary><b>Say this:</b></summary>

"No. The literature review establishes context, relevant methods, and the integration gap we chose to address. It is not a controlled benchmark of complete competing platforms. Our experimental claims are about our own implementation: detector metrics on the stated held-out splits, software replay and transition tests, route comparisons, and matching sensitivity. A head-to-head end-to-end farm trial would be a separate study."

</details>

### Q25. ⭐ How did you decide which literature findings to take into the design?

<details><summary><b>Say this:</b></summary>

"We mapped each paper to a project decision rather than copying a whole system. Coconut maturity studies informed the three labels and close-up inspection task. Climber studies informed the future mechanical concept and its constraints. UAV detection comparison informed why YOLOv8n was a defensible family choice. Digital-twin, state-machine, routing, and WebSocket references informed the software structure. The paper-to-decision link is documented per reference above."

</details>

### Q26. ⭐⭐ Why include mango and general orchard-detection papers in a coconut project?

<details><summary><b>Say this:</b></summary>

"They provide transferable computer-vision methods and evaluation ideas, not coconut-specific accuracy evidence. We use coconut papers for the domain’s maturity labels, canopy occlusion, and climbing constraints. General fruit-detection studies help explain detection, counting, and dataset challenges, but they cannot prove our coconut model’s performance."

</details>

### Q27. ⭐⭐ What is the difference between a literature result and our experiment result?

<details><summary><b>Say this:</b></summary>

"A literature result comes from another research team, data, hardware, and evaluation protocol; we cite it as external context. Our experiment result comes from our checkpoints, code, dataset split, and test procedure. Similar names or metrics do not make those results directly comparable unless the dataset and protocol are controlled."

</details>

### Q28. ⭐ Which references support the system, and which support the model choice?

<details><summary><b>Say this:</b></summary>

"Cabaluna and the coconut maturity papers support the perception and monitoring context. The climber papers support the hardware research direction. Grieves supports the digital-twin idea; Harel supports explicit state modelling; Fette and Melnikov define WebSocket communication. Rosenkrantz and Croes support the routing discussion. Sengun et al. provide the cited YOLOv8-versus-YOLOv11 UAV tree-detection comparison, while our own model evaluation remains a separate experiment."

</details>
