# 02 · Models, Data & Training (deep dive)

> **What this file is:** everything about our two YOLOv8 detectors, written so any teammate can answer the examiner's deepest questions. Read it in order; each section builds on the last.
>
> **Words used in this file, defined once here:** *Epoch* = one full pass over all training images. *Batch* = a small group of images shown per step-update (we used 16). *Iteration* = one batch update. *Threshold / confidence cutoff* = predictions weaker than this are discarded. *mAP@0.5* = accuracy score when a predicted box must overlap the real object by at least 50%.
>
> **How to defend a model choice:** explain the project constraint, give the evidence we actually measured or cited, and name the limitation. Do not turn a published comparison into our own experiment.

---

### Q1. ⭐ What problem does each model solve? Why two models?

**In plain words:** The tree model answers *"where are the palms?"* from above. The ripeness model answers *"which fruits are ready?"* up close. Different viewpoints need different training data, so one model cannot do both jobs well.

<details><summary><b>Say this:</b></summary>

"We use two detectors because the plantation has two different vision jobs. From the drone at altitude, the tree model finds and locates palms top-down: one class, conf 0.40, and its job ends at positions. Near the canopy, the climbing robot needs close-up ripeness: mature, potential or premature, at an effective 0.25 filter, because husk colour changes are subtle. Keeping the two apart means each can be retrained or replaced without touching the other's stage, the same separation the whole platform is built on. "

</details>

---

### Q2. ⭐⭐ Why did the project select YOLOv8n?

**In plain words:** YOLO sees the whole image in one pass (fast). The nano size is tiny (about 3 million parameters, 6.2 MB) so it runs on CPU and on small edge boards. A published benchmark on drone imagery compared v8 against v11 head-to-head.

<details><summary><b>Say this:</b></summary>

"We selected YOLOv8n because the nano model provides a practical size and inference-time fit for the project pipeline. It is a single-stage detector: one forward pass predicts boxes, classes and confidence values. The measured checkpoint is about 3.01 million parameters and 6.2 MB, with roughly 56 to 66 milliseconds per image on CPU in the report's evaluation. Sengun et al. [12] reported a YOLOv8 advantage over YOLOv11 for their UAV tree-detection benchmark at 640-pixel input. That is relevant external evidence, not a comparison we ran on our coconut datasets. We did not train YOLOv11 or RT-DETR on the same splits, so we cannot claim our checkpoint beats those alternatives. A same-data benchmark is future work.

If they dig deeper:
- We have not run a controlled YOLOv5, YOLOv11, RT-DETR or two-stage comparison on our dataset. Discuss their trade-offs as possible alternatives, not as measured project results."

![metrics](images/metrics-ap.png)

</details>

---

### Q3. ⭐ Where did the training images come from? Exactly?

**In plain words:** Public datasets, downloaded in ready-made YOLO format. We did not label 17,000 images ourselves, and we say so up front.

<details><summary><b>Say this:</b></summary>

"Both datasets are public Roboflow collections under CC BY 4.0, downloaded in YOLO format with train, validation and test splits already defined. The tree set has 10,343 images (9,048 train, 865 validation, 430 test), one class: coconut_tree. The ripeness set has 7,297 images (6,384 train, 618 validation, 295 test), three classes. Together that is 17,640 images. Our team also collected roughly 500 of our own Mysuru field photos; those are prepared local data for future fine-tuning, and we present them as such, never as the shipped model's training set."

If they dig deeper:
- One source note advertises 7,327 ripeness images; the local splits sum to 7,297. Quote the split sum.
- The validation splits are what every accuracy number comes from: held out, never trained on.

![funnel](images/dataset-funnel.png)
![Representative annotated training images from the college report](images/report-dataset-samples.png)

</details>

---

### Q4. ⭐⭐ Walk me through the documented training recipe.

**In plain words:** Training used Google Colab with a GPU runtime. The recipe starts from pretrained weights, trains on labelled photos for 50 epochs, and keeps the best validation checkpoint. The college report describes the training hardware as the authors' local machine; use the Colab clarification for the viva and be ready to point out that wording difference. The original training notebook is not in this repository; the available notebook is an inference demo.

<details><summary><b>Say this:</b></summary>

"We trained in Google Colab using a GPU runtime. The recipe loads the Roboflow YOLO-format dataset and COCO-pretrained YOLOv8n weights, then fine-tunes for 50 epochs at 640-pixel image size and batch 16. The validation split is scored during training, and the best checkpoint is retained. The resulting weights are hosted and used by the backend. One report wording difference to know: the college report says the authors' local machine; our clarification is that the training environment was Google Colab. The original training notebook is not in this repository; the available notebook demonstrates inference."

If they dig deeper:
- The college report says “authors' local machine”; the project team's clarification is Google Colab with GPU. The original training notebook is not checked into this repository.
- Hyperparameters are read back from the checkpoint's recorded config, never transcribed by hand."

![loop](images/training-loop.png)

</details>

---

### Q5. ⭐ What is an epoch? A batch? An iteration? Give me our numbers.

**In plain words:** One epoch = looking at every training photo once. A batch = 16 photos per learning step. An iteration = one such step. 9,048 photos ÷ 16 ≈ 566 iterations per epoch; 50 epochs ≈ 28,300 updates.

<details><summary><b>Say this:</b></summary>

"An epoch is one full pass over the training split. We show images in batches of 16, and each batch produces one weight update, called an iteration. For the tree model that is about 566 iterations per epoch, about 28,300 across 50 epochs. For ripeness, 6,384 images give about 399 iterations per epoch. We ran the 50-epoch, 640-pixel recipe on a Google Colab GPU; validation scoring helps monitor generalisation, but it does not by itself prove that a model has not overfit."

If they dig deeper:
- Warm-up is 3 epochs with a ramping learning rate, which stabilises early training.
- Keeping the *best* epoch by validation mAP, not the last, is what protects against late-training overfit."

</details>

---

### Q6. ⭐⭐ What hyperparameters did you set, and why those values?

<details><summary><b>Say this:</b></summary>

"One shared recipe for both models: COCO-pretrained YOLOv8n, 50 epochs, 640-pixel images, batch 16, learning rate 0.01 initial and final, momentum 0.937, weight decay 0.0005, 3 warm-up epochs. Loss gains: 7.5 box, 0.5 class, 1.5 distribution focal loss. Augmentation uses Ultralytics defaults: HSV colour jitter, scale and translate jitter, horizontal flip and mosaic. The reasoning is deliberate conservatism: the library defaults are battle-tested, identical schedules make the two detectors comparable, and 50 epochs at 640px converges these datasets on free GPU time. At inference, tree confidence is 0.40 passed to the model; ripeness predictions below 0.25 are filtered in the inspection API."

If they dig deeper:
- Metric IoU is reported at 0.5 and averaged 0.5 to 0.95.
- Loss gains weight localisation (box 7.5) above classification (0.5) because centre accuracy feeds GPS matching."

</details>

---

### Q7. ⭐ How does the model actually *learn*? In one minute.

**In plain words:** Guess boxes → measure error → nudge weights → repeat 28,000 times. The loss numbers tell it which direction is downhill.

<details><summary><b>Say this:</b></summary>

"The model starts from COCO-pretrained weights, so it already encodes edges, textures and object parts. For each batch it predicts boxes, classes and confidences, compares them with the ground-truth labels, and computes three losses: box loss for localisation error, class loss for wrong labels, and distribution focal loss for box-edge uncertainty. Backpropagation turns those errors into gradients, and the optimiser nudges every weight a learning-rate-sized step downhill. Repeat that about 28,300 times over 50 epochs and the weights settle into configurations that localise palms and grade husk colour. Validation mAP after each epoch is our independent witness that the nudges generalise instead of memorising."

If they dig deeper:
- Augmentation (mosaic, flip, colour jitter) effectively multiplies the data, which is a guard against memorizing the 9k images.
- Transfer learning is why 50 epochs suffice: COCO pretraining already learned generic vision."

</details>

---

### Q8. ⭐ Decode precision, recall, mAP, IoU. With our numbers.

**In plain words:** A box counts as correct if it overlaps the real object by at least half (IoU 0.5). Precision = of all boxes drawn, how many were right. Recall = of all real objects, how many we found. mAP averages precision across recall levels.

<details><summary><b>Say this:</b></summary>

"On the held-out validation split, the tree detector scores precision 0.841, recall 0.843 and mAP@0.5 0.877, read it as: about 84 of every 100 boxes are real trees, and we find about 84 percent of all trees. The ripeness detector averages 0.760 precision and 0.783 mAP@0.5. Per class: Potential 0.860, Premature 0.858, Mature 0.631. Strict mAP averaged over IoU 0.5 to 0.95 is lower (0.539 tree) because pixel-perfect boxes are harder; matching cares more about recall and centre accuracy than exact edges. Confusion matrices are normalised per ground-truth class so class size does not distort the picture."

If they dig deeper:
- Tree confusion: 90 percent diagonal mass, no background region reported as a tree.
- Ripeness confusion: most errors are missed detections (30 to 35 percent of ground-truth fruits predicted as background), not cross-class swaps."

![metrics](images/metrics-ap.png)
![Tree detector confusion matrix reported in the project evaluation](images/report-tree-confusion.png)

</details>

---

### Q9. 🔥 trap, "Mature accuracy is poor. Your model is weak, isn't it?"

<details><summary><b>Say this:</b></summary>

"It is the honest weak spot, and we measured its cause instead of hiding it. Mature is the minority class: 346 of 1,949 validation instances, against 971 Premature. It is also genuinely ambiguous at 640 pixels: a partly turned coconut closely resembles a Potential one. So Mature precision is 0.637 and recall 0.607 while Potential reaches 0.860 mAP. The dominant error overall is missed detections rather than confused classes, so the fix is more inspection images per tree at higher resolution, not a different decision boundary. We report per-class numbers precisely so nobody has to guess where the model is strong."

</details>

---

### Q10. 🔥 trap, "Show me conf 0.25 in the ripeness code."

<details><summary><b>Say this:</b></summary>

"Careful answer: the model is called with no confidence argument in both ripeness paths. In the inspection path, the one the platform uses, predictions below 0.25 are filtered out in code and labels are lowercased into mature, potential, premature. So 0.25 is the effective operating threshold of the inspection funnel. The tree path is the opposite: conf 0.40 is passed at the model call and every emitted box is accepted. That mapping between the paper's table and the code is exact, and we state it before you find it."

</details>

---

### Q11. ⭐ Classes: what exactly does each model output?

**In plain words:** Tree model: one word, "tree". Ripeness model: three words, "Mature", "Potential", "Premature", normalised lowercase in storage. Every box also carries a confidence between 0 and 1.

<details><summary><b>Say this:</b></summary>

"The tree model has a single class, coconut_tree. The ripeness model has three: Mature, Potential and Premature, stored lowercase. Agronomically, Premature fruit is still filling with green husk, Potential has begun to turn and will be harvest-ready soon, and Mature has reached the harvest stage. Recording all three counts per tree, rather than a single ready flag, is what lets the planner compose a harvest-now mission for mature fruit or a forward-looking plan for potential bunches. Thresholds: tree boxes arrive at conf 0.40 from the model call; ripeness predictions are post-filtered below 0.25 in inspection."

If they dig deeper:
- The legacy single-image coconut endpoint applies no filter and returns label case as-is; the inspection path is the canonical one."

</details>

---

### Q12. ⭐⭐ How fast is inference, and why do we care?

**In plain words:** About 56 ms (tree) and 66 ms (ripeness) per image on CPU. A 243-detection survey costs roughly 14 seconds of model time, small next to database round-trips.

<details><summary><b>Say this:</b></summary>

"On the same machine with models on CPU: median 56 milliseconds per 640-pixel image for the tree detector and 66 for ripeness, over 20 timed runs after 10 warm-ups, preprocessing included. It matters twice over. Operationally, a full eight-tile survey detects in about a second when the database is warm, so model time is never the bottleneck. Strategically, it proves the nano choice: a larger variant would multiply latency on CPU and on edge boards for accuracy the survey stage does not need."

</details>

---

### Q13. ⭐⭐ How do the weights reach production? Why Hugging Face?

**In plain words:** Trained checkpoints were uploaded to Hugging Face (about 6.2 MB each). The Docker build downloads them once, so every deploy carries identical weights and the repo stays light.

<details><summary><b>Say this:</b></summary>

"The best checkpoints are hosted publicly on Hugging Face as maheshhs/tree_detector and maheshhs/coconut_detector, about 6.2 MB each. The Docker build fetches them at build time, and at runtime the backend loads both as import-time singletons, so a missing weight fails loudly at startup instead of degrading silently. Hosting beats committing binaries: the repo stays clonable, every deploy pins identical artefacts, and anyone can audit the exact files by size and hash."

If they dig deeper:
- Survey reuses the tree singleton; inspection reuses the coconut singleton. One load, shared everywhere.
- CPU-only PyTorch in the image is what cut it from 10.4 GB to 2.7 GB."

![training](images/training-loop.png)

</details>

---

### Q14. 🔥 trap, "Your report and paper disagree on parameter counts."

<details><summary><b>Say this:</b></summary>

"They do, and we quote the checkpoint-read numbers: 3,011,000 parameters for the tree model and 3,011,400 for ripeness, 6.2 MB each, under the maheshhs namespace. The report appendix says 3,011,800 under an older insenix namespace, a different counting across exports. The deployed files are the ground truth, and the 400-parameter difference is the three-class head. Source-tag every number you quote in the viva and you will never be caught by this."

</details>

---

### Q15. ⭐⭐ Could this run on a Raspberry Pi 5 or Jetson at the farm?

**In plain words:** Yes, that is why we chose nano. Pi 5 runs the models slowly but fine for batch survey processing; Jetson Orin Nano has a real GPU and runs them comfortably near the canopy.

<details><summary><b>Say this:</b></summary>

"That is precisely why we chose the nano variant. On a Raspberry Pi 5 the tree model runs at a few frames per second class speed: slow for video, entirely fine for batch-processing a survey folder of eight tiles. On a Jetson Orin Nano the GPU runs inference comfortably in real time for canopy inspection. The models are about 3 million parameters and 6.2 MB, so memory is a non-issue on either board. Larger variants would gain little mAP here and would break the CPU and edge budget, which is a trade we made consciously."

If they dig deeper:
- Quantisation (INT8) is the named next optimisation if Pi latency ever matters.
- File 03 covers the full hardware plan and prices."

</details>

### Q16. ⭐ Is YOLO a classifier or an object detector in our project?

**In plain words:** It predicts boxes as well as labels, so the backend knows where each palm or coconut appears.

<details><summary><b>Say this:</b></summary>

"Both checkpoints are object detectors. For each prediction the model returns a class, confidence, and bounding-box coordinates. The tree model has one class, coconut_tree; the ripeness model has three classes, Mature, Potential, and Premature. Inference therefore gives both the category and location, which the platform needs for overlay, matching, and per-tree inventory."

</details>

### Q17. ⭐⭐ Why is the drone model one class when the system is about coconuts?

<details><summary><b>Say this:</b></summary>

"The aerial model is responsible for locating coconut palms, not grading individual coconuts. At survey altitude, the useful output is the palm candidate and its image position. Maturity is a separate close-up task on a coconut bunch, so the second detector has three classes. This keeps each label set aligned with what its camera viewpoint can actually support."

</details>

### Q18. ⭐⭐ Why divide the dataset into train, validation, and test?

<details><summary><b>Say this:</b></summary>

"Training images update model weights. Validation images help compare checkpoints and tune decisions without being used for those gradient updates. Test images are reserved for a final evaluation after choices are made. Our documented dataset counts are 10,343 tree images split 9,048/865/430 and 7,297 ripeness images split 6,384/618/295. The paper’s headline accuracy table is explicitly from the held-out validation splits, so I name that split when giving the metrics."

</details>

### Q19. ⭐ What does YOLO annotation data contain?

<details><summary><b>Say this:</b></summary>

"For each image, YOLO-format labels identify the class and bounding box. The box uses normalized centre-x, centre-y, width, and height values relative to the image dimensions. Normalization lets the same label format work across image sizes. A bad label teaches the model the wrong object location or class, so dataset inspection is part of model quality, not just file preparation."

</details>

### Q20. ⭐⭐ What does transfer learning do for these coconut models?

<details><summary><b>Say this:</b></summary>

"We start from COCO-pretrained YOLOv8n weights rather than random values. The pretrained model already has useful generic visual features such as edges and shapes. Fine-tuning adapts those weights to coconut-tree or maturity labels. That makes training more practical for a domain dataset than learning every visual feature from scratch, while still requiring held-out evaluation to check generalization."

</details>

### Q21. ⭐⭐ What do the different loss terms try to improve?

<details><summary><b>Say this:</b></summary>

"The box loss penalizes localization error, the class loss penalizes the wrong label, and distribution focal loss helps represent box-edge position. Their weighted sum gives the optimizer a training signal. Lower training loss alone does not prove useful detection: the held-out validation metrics tell us whether improvements carry to images not used for weight updates."

</details>

### Q22. ⭐ Why use data augmentation?

<details><summary><b>Say this:</b></summary>

"Augmentation presents reasonable variations of training examples, such as colour, scale, translation, flips, and mosaic combinations. It can reduce dependence on the exact appearance of one training image and improve robustness. Augmentation is not extra independently collected evidence, and it cannot replace local field photos or a representative test set. We used the Ultralytics defaults recorded in the training configuration."

</details>

### Q23. 🔥 Does 0.877 mAP mean 87.7% of all trees are detected correctly?

<details><summary><b>Say this:</b></summary>

"No. mAP@0.5 is the area under the precision–recall curve at an IoU matching threshold of 0.5, averaged across classes. It is not the percentage of all objects correctly detected at one fixed confidence. For the one-class tree model, validation precision is 0.841, recall is 0.843, and mAP@0.5 is 0.877. I report those as separate measures because they answer different questions."

</details>

### Q24. ⭐⭐ Why is mAP@0.5:0.95 lower than mAP@0.5?

<details><summary><b>Say this:</b></summary>

"mAP@0.5 accepts a predicted box when overlap reaches 50 percent. mAP@0.5:0.95 averages results over stricter IoU thresholds up to 0.95. A box can identify the correct coconut but miss the tighter localization demanded by a high IoU threshold. That stricter metric is expected to be lower and gives a more demanding view of box quality."

</details>

### Q25. ⭐⭐ Why is the Mature class weaker?

<details><summary><b>Say this:</b></summary>

"Mature has fewer validation instances than Potential and Premature, and its visual boundary from Potential is subtle. The validation split contains 346 Mature, 632 Potential, and 971 Premature instances. Mature precision and recall are 0.637 and 0.607 in the paper’s table, while its mAP@0.5 is 0.631. That is a real limitation. More locally representative close-up data and more inspection views are better next steps than hiding the per-class result behind the average."

</details>

### Q26. ⭐⭐ Does the confidence threshold change mAP?

<details><summary><b>Say this:</b></summary>

"A confidence threshold controls which detections are kept in the application at inference time. mAP is computed by sweeping confidence thresholds to build a precision–recall curve, so it is not simply the score at the production threshold. The tree path passes 0.40 to inference. The inspection path calls the ripeness model without a confidence argument, then removes detections below 0.25 in backend code."

</details>

### Q27. ⭐ Where do the team’s field photographs fit?

<details><summary><b>Say this:</b></summary>

"The report documents roughly 500 locally collected coconut-farm photos as field-validation material. They are not included in the training or validation counts behind the published model metrics. We should use them in a future local evaluation and, after checking licenses, labels, and split isolation, in a later fine-tuning cycle. That prevents us from implying that the current scores already measure performance on our local farm."

</details>

### Q28. ⭐⭐ What is overfitting, and how do you watch for it?

<details><summary><b>Say this:</b></summary>

"Overfitting is when training performance improves because the model memorizes training examples but performance on new images stops improving or gets worse. We monitor validation metrics across epochs and retain the best checkpoint rather than assuming the final epoch is best. Stronger evidence would also include the reserved test split and a truly local field evaluation; our viva should identify which split each reported result uses."

</details>

### Q29. ⭐⭐ Why compare YOLOv8 with YOLOv11 using a published benchmark?

<details><summary><b>Say this:</b></summary>

"The cited UAV tree-detection comparison gives relevant external evidence for the family choice at the 640-pixel operating scale. It is not a same-data experiment on our coconut datasets. Our own evaluation measures the YOLOv8n checkpoints we trained; it does not prove they beat every alternative on our data. A fair same-split YOLOv11n or RT-DETR experiment remains future comparative work."

</details>

### Q30. 🔥 Does COCO pretraining mean the coconut classes came from COCO?

<details><summary><b>Say this:</b></summary>

"No. COCO provides the starting weights, not our final label set. We fine-tune those weights on the Roboflow coconut datasets. The final detector names and categories come from the coconut training data: one coconut-tree class for the aerial model and three maturity classes for the close-up model."

</details>

### Q31. ⭐ How are model outputs connected to the farm twin?

<details><summary><b>Say this:</b></summary>

"The survey detector returns tile-local boxes and confidence values. The backend stores detections, converts each box centre into a candidate position using tile geometry, then matches it to a permanent tree and stores a mission-scoped observation. For inspection, the second detector returns coconut boxes and labels; backend code stores them and aggregates an immutable inventory snapshot. The frontend renders these results but does not decide them."

</details>

### Q32. ⭐ What should we improve in the next model experiment?

<details><summary><b>Say this:</b></summary>

"First, collect and label representative local close-up images across palms, lighting, camera distance, and occlusion. Keep a farm-level holdout so nearly identical views do not leak across train and test. Then evaluate the current checkpoint and a small set of alternatives under the same splits, image size, and hardware. Report per-class precision, recall, mAP, and latency, especially the Mature class and missed detections."

</details>

---

## Numbers to quote from this file

| Thing | Number |
|---|---|
| Datasets | 10,343 tree (9,048/865/430) · 7,297 ripe (6,384/618/295) |
| Training | YOLOv8n COCO · 50 epochs · 640 px · batch 16 · lr 0.01 · momentum 0.937 · wd 0.0005 |
| Tree model | P .841 · R .843 · mAP@0.5 .877 · ~56 ms · conf 0.40 call |
| Ripeness avg | P .760 · R .747 · mAP@0.5 .783 · ~66 ms · 0.25 post-filter |
| Per-class mAP@0.5 | Mature .631 · Potential .860 · Premature .858 |
| Size | ~3.01M params · 6.2 MB · HF `maheshhs/*` |

## 🔥 Traps in this file

- **0.25 is a post-filter**, not a model-call arg (Q10).
- **Param counts**: 3,011,800 (report) vs checkpoint numbers (paper), source-tag every quote.
- **Validation only**: never quote test-split numbers we did not compute.
- **Team photos**: collected for future fine-tuning, not the shipped training set (Q3).
