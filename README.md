# Restored application

Run `./.venv/Scripts/python.exe run.py` and open http://127.0.0.1:8765. The default is the previous Archive, Individuals, Atlas, Journey and Space interface. The later spatial archive redesign was backed up and is no longer the default. See PROJECT_STATUS.md for rollback verification and current limitations. Earlier notes below are historical.

---

# The City Between Us

Run `./.venv/Scripts/python.exe run.py` and open http://127.0.0.1:8765. Choose **What If** to configure a group and speaking order. In **Explore**, click an image capsule to travel to it, or use WASD/arrow keys; drag to orbit and scroll to zoom. At a capsule, write a memory or choose a route. **Compare** reads saved runs and **Evolve** shows accumulated activity. User-written memories and session outcomes are stored locally in the existing archive database. Companion preferences and route consequences are simulations; optional Ollama responses may contain unsupported claims.

The scene selects one real experience per archive category. It is an abstract construction, not a geographical map. The earlier prototype remains available at `/legacy.html`. See PROJECT_STATUS.md for verification and limitations; automated browser launch has not succeeded in this environment.

---

# Phase 3 development note

The local app is in active development. Run `./.venv/Scripts/python.exe run.py` and open http://127.0.0.1:8765. The atlas uses coarse category districts and CLIP-derived score bins, not real geography. Travel and architecture are simulations. The Three.js scene and full browser workflow still need visual validation. Ollama uses `qwen2.5:3b` by default; model output may contain invented details and is labelled separately from rule fallback. See PROJECT_STATUS.md for processing progress and outstanding work.

---

# The Distance Between Us — local prototype

Launch from this directory with the project Python environment:

```powershell
.\.venv\Scripts\python.exe run.py
```

Open `http://127.0.0.1:8765` if a browser does not open automatically. The server listens only on the local computer. Keep its terminal open; press Ctrl+C to stop it. Python must be able to read the existing `Metadata/archive.sqlite3` database.

The archive collage, model-scored PCA atlas, four travellers, journey negotiation, conceptual architecture, and audio settings use local media. The experience groups filename-matched image/video candidates into one destination while retaining the separate database records. These are not confirmed Apple Live Photos. The video player depends on the browser's support for the source video's codec.

Scores for the four interests and four spatial dimensions are derived by CLIP from contrastive text prompts. They are estimates, not measurements or observations of people's behaviour. PCA coordinates are model-space positions, not geographic distances. An agent uses explicitly labelled preference rules unless an available Ollama model is enabled. Experience mode adds a human participant; research mode uses up to four configured agents. Completed and in-progress journey records are saved in `Metadata/experiments`.

To resume CLIP processing of additional distinct experiences using the existing cached model:

```powershell
.\.venv\Scripts\python.exe phase1\perception.py --all
```

The command stores each successful embedding and estimate as it runs; rerunning skips completed work. Refresh the archive in Settings to see newly processed items. The 3D scene currently uses the existing Canvas renderer, with orbit, top, first-person walk and automated replay. It does not use Three.js.

The local environment currently lacks `pillow-heif` and `rawpy`, so affected HEIC and CR3 originals are preserved in the index but cannot be previewed or analysed. After the packages are available in the project environment, rerun `.\.venv\Scripts\python.exe phase1\run_index.py`, then rerun the perception command. The [Phase 1 notes](phase1/README.md) describe the database and media handling. Portfolio charts and validation records are in `Metadata/portfolio` and `Metadata/experiments`.
