# 06 · Deployment, Docker & Packages

> **How to read this file:** where the system runs, why Docker, what the pipeline checks, and every package defended in one line.
>
> **Words defined once:** *Image* = the packaged backend app. *Health probe* = an automatic "are you alive" check. *CI* = automated checks on every push.

---

### Q1. ⭐ Where does everything run in production?

**In plain words:** Frontend on Vercel, backend as a Docker container on Render, database on Neon, backend and database in the same US region so calls stay fast.

<details><summary><b>Say this:</b></summary>

"Three cloud services, one contract each. The Next.js frontend on Vercel. The backend as a Docker image on Render: FastAPI plus PyTorch, CPU-only, started with Uvicorn behind a health probe that checks the database and the loaded model files. Neon Postgres, co-located in the US East region with Render so there is no cross-continent penalty. Model weights are fetched from Hugging Face at Docker build time, about 6.2 MB each, so every deploy pins identical artefacts. The demo-lab route rides the same services with zero extra infrastructure."

![deploy](images/deployment.png)

</details>

---

### Q2. ⭐⭐ Why Docker? What is in the image? Why did it shrink from 10.4 GB?

**In plain words:** Docker freezes the exact Python environment so "works on my machine" cannot happen. CPU-only PyTorch replaced the giant GPU build, cutting the image fourfold.

<details><summary><b>Say this:</b></summary>

"Docker because the backend has native dependencies, OpenCV, PyTorch, Ultralytics, whose versions must match everywhere. The image carries Python, the CPU-only PyTorch wheel, the ultralytics runtime, our backend code, and the two model checkpoints fetched at build. It started at 10.4 GB with the default CUDA-capable PyTorch and lots of cache layers; switching to the CPU-only wheel and trimming layers brought it to 2.7 GB, with cold builds dropping from about 30 minutes to single-digit minutes. That matters operationally: the free tier cannot run GPU images at all, and a 512 MB instance cannot hold the old image. We traded GPU-anywhere for deployable-anywhere, deliberately, because inference is CPU-sized by design."

If they dig deeper:
- A boot-time healing routine restores demo upload bytes from the baked image layer, because free-tier hosts are ephemeral.
- Railway is not used; the deployment target has been Render since the Docker shape was fixed."

</details>

---

### Q3. ⭐ What does CI check on every push?

**In plain words:** Python compiles, TypeScript types pass, translations match, the production build succeeds. UI changes also pass Playwright with zero console errors locally.

<details><summary><b>Say this:</b></summary>

"Four gates. Backend: Python compile and syntax checks. Frontend: TypeScript with zero errors, the i18n key-parity script, and a full Next.js production build. Plus a docker-shape check that the backend image has the expected form. For UI changes the acceptance bar is Playwright end-to-end suites over the twin, survey and robot flows with zero console errors required, that bar is why the twin was verified at 15 of 15 checks even at 302 trees. A restyle that changes a test hook or breaks a flow cannot pass silently."

If they dig deeper:
- One known hosted-demo console error is the gitignored landing videos returning 404; acknowledged, not hidden.
- The i18n gate fails builds on purpose: missing translations should break CI, not reach a farmer."

</details>

---

### Q4. ⭐⭐ Free tier sleeps. How does the system survive that?

**In plain words:** Render sleeps after about 15 idle minutes; wake takes one to two minutes. The health probe detects and warms it; users see a brief loading state, never wrong data.

<details><summary><b>Say this:</b></summary>

"Honestly: by designing around it. Render's free tier sleeps after roughly 15 idle minutes and takes one to two minutes to wake; a 17-minute sleep was measured recovering in 62 seconds with all PRK tiles returning 200. The health probe checks database and model files, so monitoring distinguishes sleeping from broken. The frontend degrades to loading states, never inventing results, cached pages, not fabricated numbers. Data survives because PostgreSQL is managed outside the container, and demo uploads are restored at boot from the image layer. The trade is explicit: zero hosting cost at the price of cold-start latency, which is the right trade for a demo-grade deployment and the wrong one for a commercial launch, where we would pay for always-on instances."

</details>

---

### Q5. ⭐⭐ Packages: defend each dependency in your stack.

**In plain words:** Every package earns its place. If an examiner names a heavier alternative, answer with the measurement that rejected it.

<details><summary><b>Say this:</b></summary>

"Backend, Python: FastAPI for async endpoints with automatic OpenAPI docs; Uvicorn as the ASGI server; SQLAlchemy as one ORM across local SQLite experiments and Neon Postgres in production; Ultralytics plus PyTorch on CPU for YOLOv8 inference; websockets for the telemetry gateway; psycopg as the Postgres driver; python-dotenv for env files. Frontend: Next.js 16 and React 19 for server components and routing, Tailwind 4 utilities on the app's own token system, next-intl for ICU-correct Indic pluralisation, GSAP with ScrollTrigger and Lenis only for the landing motion design, Phosphor for icons. What we rejected matters as much: no Leaflet, because OSM has no trees and needs network; no canvas library, because DOM measured fine at 302 trees; no ROS, because the robot contract is plain HTTP plus WebSocket; no migration framework, because init_db is reviewable in one file; no GPU PyTorch, because it quadrupled the image for zero serving benefit. Each rejection is backed by a measurement, not taste."

If they dig deeper:
- Versions are pinned by lockfiles; CI installs from lock so deploys match tested builds exactly.
- The database driver and ORM are the only data-access path: no raw SQL strings outside migrations and two batched writer statements."

</details>

---

### Q6. 🔥 trap, "Cloud database adds 2 seconds per query. Isn't local better?"

<details><summary><b>Say this:</b></summary>

"Measured and managed, yes. Neon serverless cold queries run about 0.7 to 5 seconds, warm floor around 2 seconds per request, which is why the batched pipeline matters: a per-detection loop once cost 141 seconds and now matches in about 6; the tree summary endpoint went from hanging beyond 20 seconds to about 3 after replacing roughly 600 sequential queries with two grouped aggregates. Local SQLite would be faster in the lab and is what our experiments use, but production needs a managed database reachable from the deployed backend, and co-locating Neon in Render's region removes the cross-continent penalty. We measured the cost, engineered around it, and state it openly rather than pretending it away."

</details>

---

### Q7. ⭐⭐ Database choice: why Postgres? Why Neon?

**In plain words:** Relational integrity (unique constraints guard identity rules), zero-admin cloud tiers, and one connection string that works locally and in production unchanged.

<details><summary><b>Say this:</b></summary>

"PostgreSQL because our invariants are relational: one snapshot per inspection, one item per tree per mission, one tile per image, all enforced by unique constraints, not by hope. Neon because it gives serverless Postgres with a pooled connection string behind DATABASE_URL, zero administration, and a free tier that fits the project. The same URL variable points local development at SQLite for experiments and production at Neon, so code never forks. If we outgrew the free tier, the exit is a standard Postgres upgrade, not a rewrite."

</details>

---

### Q8. ⭐ How do secrets and config work? What is the DATABASE_URL story?

**In plain words:** One env file locally, platform env vars in production. The app refuses to start without DATABASE_URL rather than falling back to something wrong.

<details><summary><b>Say this:</b></summary>

"Configuration is environment-only: DATABASE_URL, CORS origins, and the upload-heal flag. Locally it comes from a gitignored .env loaded at startup; in production Render and Vercel hold the values. The engine factory raises immediately if DATABASE_URL is unset, because silently falling back to a wrong database is worse than failing fast. Model weights are not secrets, they are public Hugging Face artefacts fetched at build, but database credentials never enter the repo or the image."

</details>

### Q9. ⭐⭐ Why split the frontend, backend, and database across services?

<details><summary><b>Say this:</b></summary>

"Vercel serves the Next.js frontend, Render runs the containerized FastAPI service, and Neon manages PostgreSQL. Each service is selected for a different workload: web delivery, a long-running Python process with model inference and WebSocket support, and managed relational storage. This separation removes server administration for the frontend and database, though it adds network latency and more than one service configuration to operate."

</details>

### Q10. ⭐⭐ Why does this backend need a container instead of only serverless functions?

<details><summary><b>Say this:</b></summary>

"The backend loads PyTorch and YOLO weights, runs a scheduler thread, and maintains long-lived WebSocket connections. Those behaviours fit a persistent container process better than short-lived serverless functions. Docker packages the Python runtime and native dependencies so local and hosted environments start from the same image definition."

</details>

### Q11. 🔥 What does a free-tier sleep or restart do to the data?

<details><summary><b>Say this:</b></summary>

"The database is managed separately and its rows persist, while the backend container’s writable upload disk is ephemeral. A sleep, crash, or redeploy can remove uploaded bytes from that disk. The deploy image contains the demo seed files, and the boot-heal path can restore the active demo mission’s expected files after restart. This is a demo recovery mechanism, not general object storage for arbitrary uploads."

</details>

### Q12. ⭐⭐ Why download model files during the Docker build?

<details><summary><b>Say this:</b></summary>

"The weight files are model artefacts rather than application source, so they are hosted on Hugging Face and fetched into the backend image during its build. This keeps large binaries out of the Git history and makes the deployed image contain the files it needs to start. We verify their repository and filenames; the weights are not a password or database secret."

</details>

### Q13. ⭐ What should you say about cold-start latency?

<details><summary><b>Say this:</b></summary>

"The free backend can sleep after an idle period, so the first request may wait while the container starts, imports PyTorch, loads both models, and initializes database structures. Later requests are faster while it stays warm. That is a hosting-tier trade-off, not a model inference measurement, and a production service with stricter response-time needs would use an always-on capacity plan."

</details>

### Q14. ⭐⭐ How is the viva password different from the main platform’s authentication?

<details><summary><b>Say this:</b></summary>

"The new shared password protects only the `/viva` study route. The deployed farm platform itself still has no user authentication, which is a documented limitation. The viva code is stored in a server-side deployment secret, never in the bundle, and a successful entry creates a one-day signed HTTP-only cookie. That small gate is not a replacement for multi-user product authentication."

</details>

---

## Numbers to quote from this file

| Thing | Number |
|---|---|
| Image size | 10.4 GB → 2.7 GB (CPU-only PyTorch) |
| Sleep / wake | ~15 min idle · 1-2 min wake (62 s measured) |
| DB latency | ~2 s warm floor per request |
| Pipeline wins | match 141 s → 6.3 s · summary >20 s → ~3 s |
| Endpoints | 68 REST + 1 WebSocket |

## 🔥 Traps in this file

- **GPU image rejected on purpose**: CPU serving is the design, not a limitation.
- **Cold start latency**: state the trade (free tier) and the production remedy (paid always-on).
- **DB latency numbers**: quote measured pipeline wins, not the raw floor alone.
