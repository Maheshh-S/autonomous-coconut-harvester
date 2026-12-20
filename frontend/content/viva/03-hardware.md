# 03 · Hardware Plan (defendable, budget-friendly)

> **How to read this:** The current platform is software with a simulated robot. This file describes a possible hardware integration, including rough India 2026 planning prices. The climber has not been built. The existing software interfaces can guide a prototype, but they do not prove mechanical readiness or field safety.
>
> **Words used here:** *Edge computer* = the small board at the farm that runs processing locally. *BOM* = bill of materials (price list). *Contract* = the agreed message format between parts.

---

### Q1. 🔥 trap, "Your robot is fake. Where is the hardware?"

**In plain words:** Yes, the robot is simulated today. The software around it is built so real hardware plugs in behind the same interfaces without rewriting the platform.

<details><summary><b>Say this:</b></summary>

"Yes, the robot is simulated, and we state that in our limitations. What is real is everything the hardware would plug into: the flight planner's grid contract, the detection endpoints, the mission planner, the state machine, and the WebSocket frame a real robot would publish. When hardware arrives, we replace exactly three actors behind unchanged interfaces: the survey drone feeds the same folder upload, the edge board runs the same detectors, and the climber consumes the same mission commands and emits the same frames. The platform, the twin, the inventory and the history do not change. We built hardware-ready software and we are honest that mechanics still need building and testing."

If they dig deeper:
- What is NOT claimed: climbing, grasping and cutting are unevaluated mechanics.
- Simulation lets us exercise mission and telemetry software before a prototype exists; it does not validate climbing, gripping, or cutting."

![contract](images/hardware-contract.png)

</details>

---

### Q2. ⭐ How would the drone capture work in a real deployment?

**In plain words:** The drone flies a fixed grid path at a set height, takes one photo per grid cell, and names them in order. The software only needs that order.

<details><summary><b>Say this:</b></summary>

"A survey drone flies an autonomous lawnmower pattern over the plantation at a set altitude, roughly 30 to 40 metres, so each frame overlaps its neighbours by 10 to 15 percent. It captures one photo per planned grid position and names them in flight order: photo 01, 02, 03. That filename order is the only metadata the software needs to place tiles, which is why the same pipeline works with phone photos today. The planner configuration fixes rows, columns, origin corner and traversal before flight, so the farm map the twin renders is decided on the ground, not guessed from file counts later."

If they dig deeper:
- More images than planned positions is a hard validation error (HTTP 422), never silent grid invention.
- Real geotags and RTK positioning are drop-in replacements for our synthesised GPS; relative geometry stays identical."

![drone](images/drone-grid.png)

</details>

---

### Q3. ⭐⭐ Why a Raspberry Pi 5? Why not a bigger computer?

**In plain words:** The nano model is tiny, so a cheap single-board computer can run survey processing at the farm. A Jetson adds a real GPU when live canopy inspection needs speed.

<details><summary><b>Say this:</b></summary>

"Because the model is nano-sized, the edge computer can be small. Our detectors are about 3 million parameters and 6.2 MB each, so a Raspberry Pi 5 (about Rs 8,500 in India) batch-processes a survey folder comfortably, a few seconds per tile is fine when it is not live video. For the robot's canopy inspection, where frames must return quickly, we step up to a Jetson Orin Nano (about Rs 28,000) whose GPU runs the same weights in real time. Choosing the small model first is what makes either board viable; a large variant would force an expensive computer onto a smallholder's farm. That is a deliberate trade: a little theoretical accuracy for a system that can actually be deployed and afforded."

If they dig deeper:
- INT8 quantisation is the named next step if Pi latency ever matters.
- Nothing in the software changes between Pi and Jetson: same weights, same endpoints."

</details>

---

### Q4. ⭐ What would the climber robot actually consist of?

**In plain words:** A wheeled climber body, an arm with a soft gripper, a cutter, cameras, and a battery. Each part has one job, and the software already assigns those jobs.

<details><summary><b>Say this:</b></summary>

"The climber is four assemblies. First, the climbing body: two driven wheel pairs with a compliant grip belt that hugs trunks of varying curvature, because coconut trunks are not uniform cylinders. Second, the arm: two or three joints ending in a soft gripper that cups a bunch without bruising it; rigid grippers damage fruit and fail on oval bunches. Third, perception: a downward camera for navigation and a close-up camera for ripeness inspection, which is the same second model we already run. Fourth, power and cutting: a swappable battery sized for a work session and a compact cutter at the gripper. The robot publishes the exact WebSocket frame our twin already renders, so operators watch the same status card on day one of hardware trials."

If they dig deeper:
- Safety is a state-machine property, not a hope: every operational state can fault to ERROR, and ERROR recovers only to RETURNING or IDLE.
- The Amaran climber [6] reached 15.2 m trees with 0.66 to 0.92 m trunk circumference; our envelope targets the same range."

![anatomy](images/robot-anatomy.png)

</details>

---

### Q5. ⭐⭐ What sensors does the robot need, and what signals do they send?

**In plain words:** Cameras for seeing, an IMU for tilt, current sensing for grip force, and battery telemetry. Signals become JSON frames the backend already understands.

<details><summary><b>Say this:</b></summary>

"Five sensor groups. Camera for navigation context and a second close camera for ripeness grading, the same JSON detection shape our endpoints already return. An inertial measurement unit reports tilt and heading on a leaning trunk. Motor current sensing proxies grip force, so the belt tightens without crushing bark. A battery monitor reports percentage and current draw, feeding the same field the twin draws. Optional but planned: a ranging sensor for trunk distance during approach. Every signal leaves the robot as JSON over HTTP commands inward and WebSocket frames outward, identical formats to the simulation today, which is why the Robot Ops screen needs no redesign to show real telemetry."

If they dig deeper:
- No ROS is required: our contract is deliberately plain HTTP plus WebSocket, which any embedded stack can speak.
- Sensor failure modes map to the ERROR state, never to silent wrong behaviour."

</details>

---

### Q6. ⭐ Give me the price list. What does the whole hardware set cost?

**In plain words:** Roughly Rs 1.4 lakh for one drone, one edge computer set, one climber and a charging dock, at 2026 Indian online prices. Estimates, not a quotation.

<details><summary><b>Say this:</b></summary>

"Budget-friendly Indian estimates for 2026: survey drone of the Mini class about Rs 45,000; Raspberry Pi 5 about Rs 8,500 for survey processing; Jetson Orin Nano about Rs 28,000 at the robot for live inspection; motors and drivers about Rs 12,000; two-joint arm with soft gripper about Rs 18,000; camera modules about Rs 6,000; battery pack and charging dock about Rs 15,000; sensor kit (IMU, current sensing, ranging) about Rs 8,000. That totals roughly Rs 1,40,500 for one complete station, excluding the drone if the farm already owns one. These are market estimates to prove affordability for a smallholder-scale deployment, not a vendor quote; each line moves with exchange rates and stock."

If they dig deeper:
- The Jetson is optional on day one: the Pi alone runs the whole pipeline, slower.
- Software cost is zero: the platform is ours, cloud hosting is free-tier at demo scale."

![bom](images/bom.png)

</details>

---

### Q7. ⭐⭐ How does data flow from the farm devices into the database?

**In plain words:** Photos become files in a folder; the edge board (or cloud backend today) detects; results are written to PostgreSQL over a connection string; live robot state streams back as WebSocket frames.

<details><summary><b>Say this:</b></summary>

"Three hops. Hop one: the drone's ordered photo folder uploads to the backend, exactly as today's survey page does, filenames carry the order, and the planner validates the count against the planned grid. Hop two: detection and matching write permanent trees, observations and snapshots to PostgreSQL through SQLAlchemy using the DATABASE_URL connection string from the provider; today that is Neon in the cloud, and the identical string works against a local server at the farm. Hop three: the robot's commands travel as HTTP requests, and its state streams out as WebSocket JSON frames that the twin renders live. Same formats in simulation and in the field, which is the entire integration strategy."

If they dig deeper:
- Offline tolerance: survey batches can wait for connectivity; only live robot control truly needs a link.
- No proprietary protocol anywhere: REST, JSON, WebSocket."

![contract](images/hardware-contract.png)

</details>

---

### Q8. 🔥 trap, "Why not just use ROS, SLAM and a bigger robot? Isn't yours toy-grade?"

<details><summary><b>Say this:</b></summary>

"ROS and SLAM solve autonomous navigation in unknown spaces. Our robot navigates a known, mapped plantation along a published route between known trees, so full SLAM is engineering we would pay for and never use. GPS plus grid geometry gives centimetre-adequate positioning for approach, and the close camera verifies the target tree before climbing. As for toy-grade: the mechanics are unbuilt and we say so. The software layer, perception, matching, inventory, planning, execution safety, telemetry, scoring, is production-shaped and measured. A bigger robot does not fix missing inventory logic, and a smaller one with our backend already demonstrates the complete workflow end to end. We chose depth of system over spectacle of hardware."

If they dig deeper:
- The door is open: ROS bridges can sit behind our HTTP/WebSocket contract if a future chassis needs it.
- Safety research would come before scale: fault-to-ERROR is already exhaustive in software."

</details>

---

### Q9. ⭐⭐ What are the risks in the hardware plan, honestly?

**In plain words:** Trunk variability, gripper fruit damage, battery runtime, and connectivity. Each has a named mitigation or a named research step.

<details><summary><b>Say this:</b></summary>

"Four honest risks. Trunk variability: lean and taper vary, which is why the grip uses a compliant belt and slip is handled by the fault state rather than force. Fruit damage: soft grippers and bunch-level targets, informed by Fu et al.'s occlusion cluster work [5], reduce bruising versus rigid claws. Battery: our fixed 20 percent return threshold is a known software weakness the stress test exposed, the hardware plan pairs it with a distance-aware rule before field trials. Connectivity: plantations have patchy coverage, so survey processing queues offline and only live robot control needs the link. Naming these risks with mitigations is the plan, not an admission against it."

</details>

### Q10. ⭐ What hardware is present and what is a design proposal?

**In plain words:** The software is running; the physical drone and coconut climber are researched future actors.

<details><summary><b>Say this:</b></summary>

"The deployed project is a software platform. We have not built or tested the proposed climbing robot, and the survey workflow currently starts with image uploads rather than a live drone connection. The component list and prices are an integration concept, not an assembled bill of materials or a safety-certified machine. What we implemented is the platform’s data, mission, and telemetry behaviour that those devices would need to connect to."

</details>

### Q11. ⭐⭐ Why would a real design use both a Raspberry Pi and a Jetson?

<details><summary><b>Say this:</b></summary>

"They are candidate roles, not hardware already installed in this project. A Raspberry Pi 5 could handle device coordination, camera capture, networking, and low-rate control. A Jetson Orin Nano class board is a stronger candidate for onboard neural-network inference if the robot needs to classify coconuts without a reliable cloud link. The actual split must be selected after measuring model latency, power draw, heat, camera throughput, and payload mass on the prototype."

</details>

### Q12. ⭐⭐ What signals would connect the sensors to the robot controller?

<details><summary><b>Say this:</b></summary>

"A prototype would combine camera frames for visual inspection with encoder readings for wheel or belt movement, motor-driver status, battery voltage/current, and safety inputs such as emergency stop or limit switches. The low-level controller should turn those sensor readings into bounded status and fault events. The application can then receive timestamped JSON messages and report them through the same mission and telemetry concepts. The exact pin map and message schema depend on the selected controller and are not implemented yet."

</details>

### Q13. ⭐ What is the difference between the drone survey and the climbing robot’s inspection?

<details><summary><b>Say this:</b></summary>

"The survey is a wide-area pass that captures an ordered grid of plantation images for tree detection. The climber is intended to move to a selected palm and capture close-up canopy images for coconut-level maturity detection. Those are different cameras, distances, and datasets. The software already has separate model paths for those tasks, but the physical flight and climb are still simulated or supplied by uploads."

</details>

### Q14. ⭐⭐ How would a drone image reach the backend?

<details><summary><b>Say this:</b></summary>

"In the current demonstration, a user selects a folder and the browser sends image files to the survey API. A future drone could provide the same ordered image collection through a companion device or upload client. File names and capture order map images to explicitly planned grid positions; image order is not a substitute for real latitude, longitude, or camera pose. Real geotags would be added as a separate, validated source of location."

</details>

### Q15. 🔥 Can you guarantee the robot is safe to climb and cut a palm?

<details><summary><b>Say this:</b></summary>

"No. We have not built or safety-tested the physical climber, gripper, cutter, or fall-arrest mechanism. Those are major mechanical and field-validation risks. A real robot would need load and slip testing on varied coconut trunks, redundant braking and attachment, obstacle and limit sensing, emergency-stop behaviour, weather protection, and a controlled test programme before any farm operation. Our current evidence is about software execution and contracts, not mechanical safety."

</details>

### Q16. ⭐⭐ How could intermittent internet affect the system?

<details><summary><b>Say this:</b></summary>

"The deployed application uses a cloud backend and database, so the current workflow depends on connectivity for uploads and remote operations. A real field system could buffer images and telemetry locally, continue bounded low-level safety functions without the cloud, and synchronize records when connectivity returns. That offline behaviour is a proposed capability; it is not part of the current implementation."

</details>

### Q17. ⭐ How should we present the hardware price total?

<details><summary><b>Say this:</b></summary>

"The report’s approximately ₹1,40,500 total is a planning estimate for the listed parts, not a vendor quotation or a final robot build cost. It depends on component choices, accessories, tax, shipping, fabrication, spares, and safety equipment. We should present each number as indicative and recheck local authorized suppliers before procurement. The current platform does not contain that hardware."

</details>

---

## Numbers to quote from this file

| Item | Estimate (India 2026) |
|---|---|
| Total station | about Rs 1,40,500 |
| Drone (Mini class) | about Rs 45,000 |
| Raspberry Pi 5 | about Rs 8,500 |
| Jetson Orin Nano | about Rs 28,000 |
| Survey altitude | roughly 30-40 m, 10-15% overlap |

## 🔥 Traps in this file

- **Never claim the climber is built.** Claim contracts ready, mechanics planned, budgets estimated.
- **Prices are estimates**: say "roughly", name the total basis, and note vendor variance.
- **ROS/SLAM**: explain why the mapped-plantation problem does not need it (Q8).
