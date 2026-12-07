# Phase 1: local archive pipeline

Run from the project root in PowerShell using the project environment:

```powershell
$env:PYTHONUTF8 = '1'
.\.venv\Scripts\python.exe phase1\run_index.py
.\.venv\Scripts\python.exe phase1\embed_sample.py
.\.venv\Scripts\python.exe phase1\create_notebook.py
```

The virtual environment uses the installed Python's packages through `--system-site-packages`; it does not install dependencies. The index stores paths relative to `Photography` and `bgm` and writes only under `Metadata`. Image thumbnails and video frames are JPEG previews. Video metadata comes from OpenCV; EXIF and GPS are taken from readable images when present. Files with missing codec support are retained in the inventory with their actual error. No date or location is inferred from a filename. `modified_utc` is the filesystem modification time, not the capture time.

Duplicate detection compares SHA-256 for all files sharing a byte size; files of unique size cannot be exact byte duplicates and are not hashed. Live Photo groups are candidates inferred solely from a shared folder and filename stem between an image and a video. This heuristic is not proof of an Apple Live Photo. Incomplete `.downloading` files are excluded.

`archive.sqlite3` has distinct tables for measured pixel data (`media.measured_json`), model embeddings, semantic predictions, and subjective spatial interpretations. The latter two remain empty unless explicitly populated. `tracks` lists MP3 files and `agent_tracks` holds four initially unassigned slots; assign a track by setting `track_id` to an existing `tracks.id`. The notebook reads this database and uses an SVD/PCA projection of the sampled CLIP vectors. These model vectors are not factual captions or spatial judgments.

The CLIP script selects the first readable photograph in sorted path order per category, or a video frame if a category has no readable still image, and uses only a locally cached OpenAI ViT-B-32 checkpoint. It does not download weights. The sample is balanced by category, but is not a random or statistically representative sample of its contents. Categories represented by video frames are identified in `embedding_sample.json`. Image features are extracted from generated previews.

The original v0.1 web application does not yet use this database. Its server indexes only still images into a separate cache, while its interface can fall back to generated demo nodes. Connecting the new inventory to that interface is a later step.
