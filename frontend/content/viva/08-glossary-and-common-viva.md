# 08 · Glossary & common viva quick answers

> **Use this file when:** you want a fast refresher, are unsure what a term means, or need a short answer before studying a deeper topic. Keep the three project statuses separate: **implemented** means it runs in the current platform; **simulated** means software models the hardware behaviour; **proposed** means researched future integration.

## The project in four sentences

Veraxis is a software platform for managing coconut harvesting through a digital twin of a plantation. A simulated drone survey supplies ordered photos; the tree detector and matching pipeline turn observations into persistent tree identities. Close-up inspection images feed a second model, and immutable inventory snapshots inform a planned harvest mission. A simulated coconut-climbing robot executes that mission while the backend enforces state and stores telemetry; physical drone and robot integration is proposed, not completed.

## Fast terms

| Term | Plain meaning | Viva-ready detail |
|---|---|---|
| Digital twin | A persistent digital model connected to observations about a real asset | Here, the farm mosaic, permanent tree records, inspection history, and inventories form the twin. |
| Survey tile | One uploaded image assigned to a planned grid position | Grid row/column and image dimensions are persisted; the frontend does not guess placement. |
| Detection | One model prediction: class, confidence, and bounding box | A detection is not automatically a permanent tree. Matching creates or reuses that record. |
| Bounding box | Rectangle around a detected object | Stored as image-pixel coordinates and used by the twin overlay. |
| Confidence | Model score for one predicted box/class | It is not the same as overall model accuracy or probability calibration. |
| Epoch | One pass through the training split | The recorded training recipe used 50 epochs. |
| Batch | Images processed together for one training update | The recipe used 16 images per batch. |
| Iteration / step | One batch update during training | Approximately 566 tree or 399 ripeness updates per epoch before loader edge effects. |
| Loss | Training error signal used to update weights | Box, class, and distribution-focal terms guide different parts of detection. |
| Precision | Share of predicted detections that are correct | High precision means fewer false alarms. |
| Recall | Share of real objects that the model detects | High recall means fewer missed objects. |
| IoU | Overlap between predicted and labelled boxes | IoU 0.5 means at least half overlap under the standard intersection-over-union ratio. |
| AP / mAP | Area under precision–recall curve; mean across classes for mAP | Always state the IoU threshold and the evaluation split with the number. |
| Transfer learning | Starting from weights trained on a broad dataset | COCO-pretrained YOLOv8n weights provide general visual features before coconut fine-tuning. |
| Fine-tuning | Further training a pretrained model on a target dataset | The team’s local field photos are reserved for future local evaluation/fine-tuning; current metrics use the listed held-out public splits. |
| Immutable snapshot | A historical record written once | A later inspection creates a new snapshot and changes the tree’s current pointer. |
| Haversine distance | Great-circle distance between two latitude/longitude points | Used for the 4 m tree candidate radius; positions are synthetic from grid geometry in this project. |
| Nearest neighbour | Repeatedly visit the closest unvisited candidate | Fast and deterministic for our mission sizes; it is a heuristic, not an exact TSP solver. |
| State machine | Named states with an explicit legal-transition table | The robot has 8 states and 17 legal directed transitions out of 64 possible pairs. |
| Telemetry | Time-stamped observations about a running robot | Persisted by the backend and streamed to browsers over WebSocket. |
| WebSocket | Long-lived, two-way network connection | The backend pushes live telemetry; connected browsers observe rather than drive the engine. |
| REST | Resource-oriented HTTP API | The frontend sends user intents to the backend through HTTP endpoints. |
| ORM | Object-relational mapper | SQLAlchemy maps Python domain objects to PostgreSQL rows and queries. |
| CI | Automated checks on code changes | Typecheck/build and backend static gates catch integration errors before deployment. |
| Docker image | Packaged backend runtime and dependencies | It contains the CPU runtime and downloads the model weights at build time. |
| Synthetic GPS | Coordinates calculated from a configured origin and tile geometry | They preserve relative geometry but are not measured GPS readings from a drone. |

## Common quick-fire questions

### Q1. What is the main contribution of the project?

**Short answer:** The integration. We connect survey perception, persistent tree identity, inspection inventory, harvest planning, robot simulation, and auditable history around one plantation twin.

### Q2. Is the project a physical robot?

**Short answer:** No. The application and robot execution software are implemented; the flight and climber actors are simulated. The physical mechanism has not been field-tested.

### Q3. Did you create a new AI algorithm?

**Short answer:** No. We fine-tuned standard YOLOv8n detectors for two coconut-specific tasks. Our research contribution is system integration and evaluation, not a new architecture or loss function.

### Q4. Why use two models?

**Short answer:** Aerial images are suited to locating coconut palms; close-up canopy images are needed to classify coconut maturity. The viewpoints, labels, and operating thresholds differ.

### Q5. Why do you call it a digital twin if GPS is synthetic?

**Short answer:** The twin is the persistent, queryable plantation model and its observation/inventory history. Its relative grid geometry is consistent; absolute GPS is synthetic until real geotags are integrated.

### Q6. What part makes tree identity persist between surveys?

**Short answer:** Backend matching checks new detections against existing tree records using a 4 m Haversine candidate radius and a weighted GPS/box-geometry score. The frontend only displays the chosen result.

### Q7. What does the browser do when a robot is running?

**Short answer:** It sends commands over HTTP and renders the latest backend state from WebSocket frames. The backend owns eligibility, movement, state transitions, battery, and harvest completion.

### Q8. Why immutable inventory snapshots?

**Short answer:** Each inspection stays historically true. A later scan creates another snapshot and moves the tree’s current-inventory pointer instead of overwriting the past.

### Q9. Why use a heuristic route if an exact route is better?

**Short answer:** Nearest neighbour is simple, deterministic, and fast for our current mission sizes. We measured its excess against exact solutions and state the trade-off; 2-opt is a researched next step.

### Q10. What is the strongest limitation?

**Short answer:** No physical field trial has validated the climber’s mechanics or the complete perception loop under local farm conditions. The report presents those as future integration and evaluation work.

### Q11. What does “hardware-ready” mean in this report?

**Short answer:** The software defines data and command contracts that real devices can target. It does not mean the drone or climbing mechanism has already been connected or tested.

### Q12. How should you answer when a number differs across documents?

**Short answer:** Name the experiment or artifact, use its reported split and date, and say whether the number describes the report result, a later code path, or a proposal. Never mix runs or call a planned capability implemented.

## A reliable answer pattern

For a difficult follow-up, answer in this order:

1. **Purpose:** what problem the component solves.
2. **Mechanism:** what input it receives and what output it produces.
3. **Reason:** why this design fits our current constraints.
4. **Evidence:** the project measurement or paper that supports the claim.
5. **Boundary:** what is simulated, untested, or future work.

This keeps an answer simple without hiding the engineering detail.
