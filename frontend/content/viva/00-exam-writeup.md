# Exam write-up: Veraxis coconut harvesting digital twin

> Use this as the four-part written answer required in the examination. Keep the words in your own voice. The key scope distinction is simple: the perception and digital-twin software is implemented; the survey drone flight and coconut-climbing robot are represented by software simulation and remain proposed hardware integration.

## 1. Aim

To design and implement a digital-twin platform that helps organise coconut harvesting by recording plantation trees, estimating coconut maturity from images, planning harvest missions, and demonstrating robot execution in simulation.

## 2. Objectives

1. Accept plantation survey images and arrange them in a planned grid.
2. Detect coconut palms and match detections across surveys to persistent tree records.
3. Present the surveyed farm and tree information in an interactive digital twin.
4. Classify coconuts in close-up images as mature, potential, or premature, then store each inspection as an inventory snapshot.
5. Plan a harvest mission from the latest inventory and order eligible trees using a nearest-neighbour route.
6. Demonstrate mission execution with a simulated coconut-climbing robot, a guarded state machine, and live telemetry.
7. Preserve mission and inspection history so the workflow can be reviewed and evaluated.

## 3. Methodology and block diagram

The workflow starts with plantation survey images. The software tiles images to planned grid positions, detects trees with a YOLOv8 model, and matches each detection to a permanent tree using GPS proximity and bounding-box geometry. Close-up inspection images go through a second YOLOv8 model. Its maturity counts are saved as an immutable inventory snapshot. The planner builds a mission from the latest snapshot, and the robot simulator executes that mission while the backend records state, telemetry, and history.

![Hand-drawn exam block diagram of the Veraxis methodology](images/exam-methodology-block-diagram.png)

### How to redraw it in the exam

Draw five boxes across the top from left to right: **Drone survey (simulated)** → **Survey images and grid tiling** → **YOLOv8 tree detection** → **GPS and geometry matching** → **Digital twin and permanent tree records**. From the last box, draw one arrow down to **Close-up inspection images**. Continue across the second row toward the left: **YOLOv8 ripeness classification** → **Inventory snapshot** → **Nearest-neighbour harvest mission** → **Robot mission simulation**. Under the last row, add **Backend stores state and telemetry → mission history**. Label the drone and robot as simulated so the diagram does not imply that physical machines were built.

### Spoken explanation

“First, survey images are uploaded and placed into a planned grid. The tree detector finds palms in those images. The backend uses each detection’s position and shape to match it with a permanent tree record, and the digital twin presents the resulting farm. Next, close-up images are classified by a ripeness model. The inspection counts become an inventory snapshot. The harvest planner selects eligible trees and orders them by a nearest-neighbour route. Finally, a simulated coconut-climbing robot runs the mission. The backend records its state and telemetry for later review. The perception and software workflow is implemented; physical drone and robot integration is still future work.”

## 4. Result and outcome

The project demonstrates a connected software workflow from survey images to a simulated harvest mission. In the reported demonstration, eight survey images produced eight tiles and 243 tree detections, which were matched into 243 permanent tree records. The two YOLOv8 models were evaluated on their validation splits: the tree detector reported precision 0.841, recall 0.843, and mAP@0.5 0.877; the ripeness detector reported precision 0.760, recall 0.747, and mAP@0.5 0.783. Fixed-step simulation experiments also checked repeatability, state-transition legality, route quality, and matching sensitivity.

These results show software integration and measured model/simulation behaviour. They are not a physical field trial: GPS is synthesised from the survey grid, the drone and climber are simulated, and field accuracy still needs validation with representative farm data.

### Sources to cite in the write-up

- *College Project Report*: methodology and architecture (Chapters 3–4), implementation and model evaluation (Chapter 5, especially §§5.2 and 5.10), and limitations/conclusion.
- *IRJMETS research paper*: system architecture and model evaluation sections. Use it for the stated experiment setup and results; do not describe its validation split as a test set.
- *Research Papers and Related Work* in this guide: cite numbered references such as **[12]** only as published external work. It is not a benchmark run by our team.

## Common questions after the write-up

### What part is actually implemented?

The survey image workflow, YOLO inference, tree matching, digital-twin viewer, close-up inspection workflow, inventory records, mission planning, robot simulation, telemetry, and mission history are implemented in software.

### Did the team build the coconut-climbing robot?

No. Mission movement and harvesting are simulated. The mechanical climber, grasping and cutting system, farm sensors, and field operation remain proposed integration and validation work.

### Why is the project useful if the robot is simulated?

The software workflow can be exercised and measured before risking hardware. It establishes the data model, planning rules, state transitions, and telemetry contracts that a future device adapter would need. Simulation does not prove that a physical robot can climb or harvest safely; that requires prototype and field tests.

### What is the main contribution?

The contribution is the integration of tree detection and persistent matching, a plantation digital twin, per-tree maturity inventory, harvest planning, and observable robot-mission simulation in one software platform. The project does not claim a new YOLO architecture or a completed physical harvesting robot.
