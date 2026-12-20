# Exam write-up: AI Powered Autonomous Coconut Harvesting System

> **Use in the examination:** Write these four sections in your own handwriting. Keep the system scope clear: the software workflow is implemented, while drone flight and coconut-climbing robot operation are simulated for this project. Physical hardware integration and field validation are future work.

## 1. Aim

The aim of this project is to develop an AI-powered autonomous coconut harvesting system that can observe a coconut plantation, identify trees and assess coconut maturity, plan which trees should be harvested, and guide a coconut-climbing robot through the planned work. The system is designed to reduce the need for a person to climb trees and to support safer, more organised harvesting. Its software is prepared to connect with physical equipment; in the present project, the drone survey and robot operation are demonstrated through software simulation.

## 2. Objectives

1. **Survey and identify coconut trees:** Use plantation survey images and a YOLOv8 model to detect coconut palms and create persistent, GPS-tagged tree records that can be matched across repeat surveys.
2. **Assess coconut maturity:** Analyse close-up inspection images with a second YOLOv8 model and classify coconuts as mature, potential, or premature.
3. **Maintain plantation inventory:** Save the results of each tree inspection as an inventory snapshot so the latest coconut counts can be used for planning and review.
4. **Plan harvest work:** Select trees from the latest inventory according to the harvest preferences and arrange them into an ordered mission route.
5. **Demonstrate robot operation:** Run the mission with a simulated coconut-climbing robot and record its state and telemetry throughout the mission.
6. **Support monitoring and review:** Provide a web platform for viewing plantation trees, inspection information, mission progress, and mission history.

## 3. Methodology with block diagram

The system begins with plantation survey images. The survey workflow arranges the images into a grid and uses a YOLOv8 tree model to find coconut palms. The backend matches detections with existing trees using location and image geometry, then stores permanent tree records for the plantation viewer. During inspection, close-up images are processed by a second YOLOv8 model to estimate coconut maturity. The resulting counts are saved as an inventory snapshot. The harvest planner uses the latest inventory and the selected preferences to create an ordered mission. A simulated coconut-climbing robot then steps through the mission, while the backend records mission state, telemetry, and history.

![Methodology block diagram for the AI Powered Autonomous Coconut Harvesting System](images/exam-methodology-block-diagram.png)

### How to draw the block diagram in the exam

Draw the main flow from left to right:

**Plantation survey images** → **Image grid and tiling** → **YOLOv8 coconut-tree detection** → **GPS and geometry tree matching** → **Plantation tree records and viewer**

From **Plantation tree records and viewer**, draw a downward arrow to **Close-up inspection images**, then continue left to right:

**Close-up inspection images** → **YOLOv8 maturity classification** → **Inventory snapshot** → **Harvest mission planning and route** → **Simulated coconut-climbing robot**

Draw a final box below the backend-related stages: **Backend stores mission state, telemetry, and history**. Mark the survey drone and climbing robot as **simulated in this project**. This shows the complete software workflow without claiming that physical machines were built.

### Short explanation to write below the diagram

Survey images are arranged into a grid, and the tree detection model identifies coconut palms. The backend matches each detection with a permanent tree record. Close-up inspection images are then classified by coconut maturity, and the counts are saved as an inventory snapshot. The planner uses this inventory to prepare an ordered harvest mission. A simulated coconut-climbing robot executes the mission while the backend records its state and telemetry.

## 4. Result and outcome

The project produced an integrated software platform covering plantation survey processing, coconut-tree detection and matching, maturity inspection, tree inventory, harvest planning, and simulated robot mission execution. In the reported demonstration, eight survey images produced eight tiles and 243 tree detections, which were matched to 243 permanent tree records. On their validation splits, the tree model reported precision **0.841**, recall **0.843**, and mAP@0.5 **0.877**. The maturity model reported precision **0.760**, recall **0.747**, and mAP@0.5 **0.783**. Simulation experiments also examined repeatability, legal robot-state transitions, route quality, and tree-matching sensitivity.

These outcomes demonstrate the connected software workflow and measured model and simulation behaviour. They do not establish field performance: the survey drone and climbing robot are simulated, GPS positions are generated from the survey grid, and the system still requires testing with representative plantation data and physical equipment.

### Sources for the write-up

- **College Project Report:** Chapters 3–5 for the methodology, system implementation, and evaluation; use the limitations and conclusion for project scope.
- **IRJMETS research paper:** Use its architecture and model-evaluation sections for the reported experiment setup and metrics. Describe the results as validation results, not test-set results.

## Common follow-up questions

### What has the team implemented?

The team implemented the software for survey image processing, tree detection and matching, plantation viewing, coconut inspection, inventory records, harvest planning, robot mission simulation, telemetry, and mission history.

### Did the team build a physical coconut-climbing robot?

No. The robot mission is simulated in software. Building and testing the climbing mechanism and harvesting equipment are future work.

### Why is the system useful if the robot is simulated?

The software lets the team exercise the full data and mission workflow before connecting physical equipment. It also defines how mission commands, robot states, and telemetry fit into the platform. Simulation helps test software behaviour, but a physical prototype and field trials are still needed to establish climbing and harvesting safety.

### What is the main contribution of the project?

The project connects plantation tree detection and records, coconut maturity inspection, inventory, harvest planning, and robot mission monitoring in one platform. It applies existing YOLOv8 models as part of this workflow; it does not claim to have invented a new YOLO architecture or completed a physical harvesting robot.
