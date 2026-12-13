# FlyerSnap technical handover and development log

This is the working record for the [implementation plan](FlyerSnap-Implementation-Plan.md) and proposal (local PDF). Start here before editing the project. Update the milestone and append a dated log entry when work starts, changes direction, fails or finishes. Keep original measurements in the log.

**Submission priority, 13 December 2026.** The FA26 final specification (local PDF) sets a deadline of **Sunday 13 December at 11:59 p.m. with no late days**. Follow the [revised plan](FlyerSnap-Implementation-Plan.md) for sequencing, templates and submission checks. The assignment accepts a minimal interface. Focus on label verification, the report and a student-made 5–6 minute video. AI generation of slides and video is prohibited.

## Milestones

| ID | Status | Deliverable and exit condition |
| --- | --- | --- |
| M1 | Complete | Decode images, record content hashes and capture dates, and inspect duplicates. |
| M2 | Provisional | Label five fields, identify out-of-scope images and assign event groups to fixed splits. |
| M3 | Complete | Cache OCR and implement scoring with tests for missing values and wrong rooms. |
| M4 | Complete | Fit a supervised extractor, compare settings on validation and freeze a model. |
| M5 | Pilot complete | Measure the frozen model on held-out flyers and save reproducible evidence. |
| M6 | Split locked | Split locked before fitting. Independent source and label review remains open. |
| M7 | Evaluated | Evaluate five frozen pipelines on the same new events, quantify uncertainty and analyse errors. |
| M8 | In progress | Complete the report, student-made slides and video, verify access and submit. |

## Current state

**Batch 02 evaluated on 13 December.** The combined pipeline is the selected model for review. On 20 new events it matched 16 dates, 18 starts, four venues and one complete date/start/venue combination. Two missing starts and venues were correctly left blank. Among the 18 complete flyers it recovered 13 date and time pairs and only two exact venues. Keep the command-line output editable and verify against the original. See [Batch 02 results](Batch02-Results.md) for the paired comparison and error analysis.

**Batch 02 paths.** In `Data/batch02/`, `team_photos` contains nine HEICs and `internet` 81 PNGs. All originals were retained. [batch02.csv](../batch02.csv) is a separate, provisional manifest. It records the 51/12/23 train, validation and test split and four exclusions. Source categories were inferred from metadata and appearance. The loader combines the first two pilot partitions with these rows, excluding the 16 pilot test images and the four rejected images. Never append Batch 02 to `annotations.csv`. The 94 training rows include 63 single events, 16 recurring notices, seven multiple-session flyers and eight other notices. Validation has 16 single events among 25 images. The 23 test rows represent distinct groups.

FlyerSnap turns a photo of a single campus event flyer into a five-field record. A student should be able to check that record against the photo and export it. The current comparison varies OCR backend, logistic regression regularisation, field parsing and venue selection. The proposed vision-language comparison is deferred. The proposal aims for about 90% exact match for each of date, time and location and at least 80% all-five accuracy. It gives no numerical target for calendar readiness.

**Batch 01 paths.** The 50 camera photos are in team_photos and 22 digital flyers in internet. The [source register](../batch01-sources.csv) links the historical pilot filenames to the current paths. The 50 HEICs have iPhone 16e metadata. The PNGs have a consistent 1170-pixel width, no camera model and match the digital artwork and screenshots from inspection. Ownership and specific URLs require confirmation. Fill the last two register columns after review. Folder names track provenance only. The live CSV preserves the original labels, groups and 43/13/16 split.

Frozen runs use historical paths. Match older rows by SHA-256 through the source register. To replay a snapshot exactly, use a separate workspace and restore the original layout using the register’s before column. For normal development, use the new paths below. Never edit frozen manifests or move the working images back.

**Start here on the existing machine.** Run all commands in PowerShell from the directory containing `Data` and `Doc`. No activation or GPU is needed.

```powershell
$py = ".\.venv\Scripts\python.exe"
& $py -m unittest -v
& $py predict.py Data/batch02/team_photos/IMG_2734.HEIC --run runs/batch02
Get-Content runs/batch02/test.json
```

Pass `--run runs/batch02` explicitly. Omitting the option selects the historical pilot. A fresh clone requires a new run directory with fitted models. Output contains `fields`, the capture date, an uncalibrated `event_probability` and `review_required`. The probability concerns the flyer category only. Never interpret it as the probability that a room is correct. The HEIC is an already scored test example. Use it only to replay the output.

## Pilot evidence

The 72 images have distinct file hashes. Five pairs are alternate views or designs of the same subject, giving 67 groups. The split was assigned manually before fitting to cover both formats, missing details and different flyer types. The two photographs of the documentary count as two images and one test group. All annotations were drafted by the AI assistant from visual inspection. No independent human labels were supplied. Treat measured accuracy as preliminary. The developer saw the images while labelling them, so this is not a blind external evaluation.

| Split | Event | Recurring | Multiple | Other | Total | Groups |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Training | 18 | 15 | 3 | 7 | 43 | 40 |
| Validation | 6 | 3 | 2 | 2 | 13 | 13 |
| Pilot test | 8 | 3 | 2 | 3 | 16 | 14 |
| Total | 32 | 21 | 8 | 12 | 72 | 67 |

The pilot test contains four event photos and four event PNGs from seven events. Six event images supply all three critical fields. One image changes an eight-image rate by 12.5 percentage points. Plan an independent assessment on new events. Prioritise photographs for the intended use case and report online sources separately.

| Measure | RapidOCR + logistic regression | Tesseract + logistic regression |
| --- | ---: | ---: |
| Validation calendar-ready | 4/6 | 1/6 |
| Test single-event classification, all images | 15/16 | 13/16 |
| Test title exact | 4/8 | 4/8 |
| Test date exact | 8/8 | 6/8 |
| Test start exact | 7/8 | 6/8 |
| Test location exact | 0/8 | 1/8 |
| Test admission exact | 8/8 unknown | 8/8 unknown |
| Test mean title token F1 | 0.767 | 0.682 |
| Test mean location token F1 | 0.182 | 0.488 |
| Test calendar-ready | 0/8 | 1/8 |
| Test ready among complete sources | 0/6 | 1/6 |
| Test all five exact | 0/8 | 0/8 |

Validation selected RapidOCR before test scoring. A five-fold training-only check produced **2/18** calendar-ready event images with that setting. The validation result was optimistic. Keep both models for comparison. Neither meets the proposal targets. Do not switch models based on test scores. Admission is always unknown in this batch, so the apparent perfect score says nothing about recognising a price. No model learned to predict admission.

**Inspect the errors.** Compare [per-image RapidOCR results](../runs/pilot/rapid-test.json) with [Tesseract results](../runs/pilot/tess-test.json). On 2661 and 2676 the selected model chose a sponsor instead of the hybrid venue. On 2695 it joined words into one token. On 2707 it confused zero and the letter O. On 2690 it inferred a start from museum opening hours. On 2711 it treated a social handle as a venue. These illustrate different failure modes. Keep them as regression examples once development resumes, and use the locked comparison below for the subsequent assessment.

## Rebuild on a clean machine

Tested on Windows with CPython 3.12.7 x64. The current `.venv` inherits existing Python packages. For a fresh setup use a clean virtual environment. The requirements pin the main libraries. Python wheels must be available for the platform. Keep the original folder names and file contents. Only dependency installation and fetching the English OCR model require network access.

```powershell
python -m venv .venv
$py = ".\.venv\Scripts\python.exe"
& $py -m pip install -r requirements.txt
& $py -m pip check
New-Item -ItemType Directory -Path work -Force | Out-Null
Invoke-WebRequest -UseBasicParsing -Uri https://raw.githubusercontent.com/tesseract-ocr/tessdata_fast/main/eng.traineddata -OutFile work/eng.traineddata
Get-FileHash work/eng.traineddata
& $py prepare.py --ocr
& $py tess.py
& $py dataset.py
& $py -m unittest -v
```

The expected English model SHA-256 is `7D4322BD2A7749724879683FC3912CB542F19906C83BCC1A52132556427170B2`. The binding includes Tesseract 5.5.4 on this machine. The script checks the model hash. A mismatch means the downloaded file differs from the pilot. Use the known file from this workspace or document a new backend version. RapidOCR uses the packaged ONNX models. The images remain local.

### Reproduce Batch 02

Restore the originals at the paths in both CSV files before running the setup commands above. Work from the source revision matching the [Batch 02 manifest](../runs/batch02/manifest.json). Use a fresh directory for each replay. The committed reports contain no model binaries.

```powershell
& $py batch02.py fit runs/replay02
& $py batch02.py cv runs/replay02
& $py batch02.py test runs/replay02
& $py predict.py Data/batch02/team_photos/IMG_2734.HEIC --run runs/replay02
Get-Content runs/replay02/test.json
```

1. The loader verifies file hashes, exact Batch 02 inventory membership, exclusion types, disjoint groups and one test row per group. Both OCR caches are keyed by image hash. Reading the caches for fingerprinting does not fit the classifiers.
2. Fit the two single-engine models using the pilot procedure below with the combined training split. Select C on validation. The combined model retains RapidOCR event detection, uses Tesseract as fallback and ranks one to three adjacent OCR lines from either engine with a balanced logistic regression at C = 1. Its vocabulary for splitting joined words comes from training data. It keeps a plausible first-pass venue and checks explicit venue markers before accepting a ranked alternative at score 0.70 or above. Parsing handles additional date, time and admission formats.
3. Freeze the validation winner before testing. The five-fold diagnostic groups by event and stratifies single-event status with seed 441. It refits the classifiers and vocabulary within each training fold. The validation-selected settings remain fixed.
4. The test command verifies input and model hashes and refuses a previously scored run. If local pilot binaries are absent, it rebuilds those classifiers from the archived train labels and settings after checking OCR fingerprints. Compare the resulting counts with [test.json](../runs/batch02/test.json). Its source summaries use mean F1 and raw match counts. Keep validation prediction files local as OCR may capture contact details. The [full results](Batch02-Results.md) explain missing values and paired tests.

### Reproduce the pilot

Use a new folder for every fit. Run commands sequentially and inspect failures before proceeding. Retain the dated development log when reproducing a run.

```powershell
& $py experiment.py fit runs/replay01
& $py crosscheck.py runs/replay01
Get-Content runs/replay01/manifest.json
& $py experiment.py test runs/replay01
Get-Content runs/replay01/test.json
```

The test command here reproduces pilot measurements. For a new model, wait until the model and evaluation rules are fixed before testing. Replaying this pilot cannot provide fresh evidence after studying its errors. Do not overwrite `runs/pilot`. The [manifest](../runs/pilot/manifest.json) records training support, all validation trials, selected settings, model hashes and input fingerprints. Every fit snapshots source files and the annotation table. Run snapshots are for audit. To reconstruct old behaviour, restore the files to the root of a separate workspace with the same inputs. Use trusted local joblib files only.

### Component map and data flow

| File | Responsibility and contract |
| --- | --- |
| [prepare.py](../prepare.py) | Recursively discover HEIC, HEIF, PNG, JPG, JPEG and WebP. Orient, convert to RGB and shrink to fit 1800 × 1800. Cache JPEG quality 92 and capture metadata by SHA-256. Write inventory, nine-up review sheets and optional RapidOCR results. |
| [tess.py](../tess.py) | Run English sparse-text Tesseract on the same previews. Both OCR engines yield lists of text, confidence, x, y, width and height normalised to the image dimensions. |
| [annotations.csv](../annotations.csv) and [dataset.py](../dataset.py) | Store labels, enforce unique hashes and group isolation, check dates, times and classes, create a queue of unknown files and score predictions. |
| [extractor.py](../extractor.py) | Parse structured fields, align labels to lines, build features, train classifiers, select and join text lines. The entry point is `predict(model, raw_boxes, capture)`. |
| [experiment.py](../experiment.py) and [crosscheck.py](../crosscheck.py) | Select settings on validation, persist both fitted models, check grouped training folds, compare frozen models and export JSON evidence. |
| [predict.py](../predict.py) | Load the chosen model, reproduce preview preprocessing and OCR, and return a reviewable prediction. |
| [batch02.py](../batch02.py), [refine.py](../refine.py), [test_batch02.py](../test_batch02.py) | Combine partitions, rank OCR candidates, check grouped folds, compare models on paired examples and test the safeguards. |
| [extend.py](../extend.py) | Validate and optionally append a new batch with backup. |
| [progress.py](../progress.py), [test_pipeline.py](../test_pipeline.py), [test_extend.py](../test_extend.py) | Maintain this record and test scoring, parsing, duplicate handling and import safeguards. |

### Pilot learning and shared scoring rules

1. Discard OCR lines below confidence 0.35 or without tokens. Resolve month names, dates, date ranges, explicit times, time ranges, noon and some relative wording. Ignore lines identified as deadlines or doors-open notices. The first parseable date and time win independently. Multiple sessions, missing AM/PM and hours of business need review.
2. Fit a balanced binary logistic regression on all 43 training images to estimate whether the flyer describes a single event. Features include date/time presence, line count, venue terms and course or event language. At 0.5 or above classify as an event. The classifier is advisory. Always return proposed fields so missed events can be corrected.
3. For 18 training events and 15 recurring notices, align normalised title and venue strings to OCR lines by containment or approximate substring overlap. This weak supervision can mislabel fragments. For RapidOCR it produced 68 title, 43 location and 625 other lines. Course notices supply extra examples of venue and title layouts. Their recurring schedule is never scored as a single event.
4. Fit a second class-balanced logistic regression on these line labels. Inputs include geometry, text height, relative position, confidence, digits, venue clues, nearby dates/times and token features. Select a line above the 0.5 boundary for each text field and merge up to four related lines using proximity, size and content. Unresolved fields become `"none"`. Use explicit admission phrases only. The installed OCR engines are pretrained and frozen.
5. Fit both backends at C values 0.1, 1 and 10. Rank by validation calendar-ready count, all-five count, sum of three critical field counts, sum of title and location F1, then scope accuracy. Both finalists used C=10. The initial development run underperformed on split text lines. Changes were made on validation before the pilot freeze.
6. Evaluate on unedited predictions. Title and venue exact match compare case-folded alphanumeric tokens in order with ampersands mapped to “and”. There is no building alias dictionary. Date, time and admission use literal equality. F1 uses multiset token overlap. A correct missing value counts for field accuracy and all-five accuracy. Readiness requires date, start and location to be present and correct together. `gated_ready` additionally requires a positive scope prediction. In [test.json](../runs/pilot/test.json) numeric field values are counts and F1 values are sums. Divide by `events` for rates and means. Scope confusion counts cover every image.

## Adding images and verifying labels

### 1. Protect the final test

Both test partitions have now been scored. Preserve their identities and keep them out of development. The existing dataset is closed. The optional steps below describe the legacy importer only. It appends development rows to the first manifest and trains a single-engine baseline. To continue with the combined model, version the input manifests and update the loader and fingerprint checks together in a separate experiment.

### 2. Ingest a development batch

Copy additional originals into a **new subfolder** such as `Data/future01/team_photos` or `Data/future01/internet`. Preserve old filenames. Avoid replacing bytes in place. Use a new name for each annotation batch.

```powershell
$py = ".\.venv\Scripts\python.exe"
& $py prepare.py --ocr
& $py tess.py
& $py dataset.py
Copy-Item work/pending.csv work/future01.csv
```

The inventory contains every supported image and flags identical bytes in `duplicate_of`. OCR skips existing cache files. The pending CSV contains one entry per new hash and no old labels. Copy it before editing because `dataset.py` regenerates it. Review `work/sheet1.jpg` onward, then zoom in on the original to resolve uncertainties. Hash checks cannot detect two different photographs of the same event. Compare title, event date, speaker, room and artwork to existing rows before assigning a group.

### 3. Fill the CSV

Preserve the header. Use UTF-8 CSV with quotes around fields containing commas. A blank is acceptable for unavailable capture metadata or notes. The five target fields always need a value.

| Column | Rule |
| --- | --- |
| file, sha256 | Keep the generated path relative to the project root and the original file digest. |
| capture | Local date YYYY-MM-DD. Prefer EXIF DateTimeOriginal. Tag 306 is a fallback that can reflect editing. Confirm screenshot dates manually. Never substitute the file modification date. |
| group | A stable ID for all views of the event. Existing pairs are 2661/2676, 2667/2677, 2679/2721, 2683/2717 and 2685/2693. Reuse the established ID and split for related images. Quarantine any new copy of a pilot-test event outside development. |
| split | Use `train` or `val` for new rows. Aim for roughly 80/20 by event group, stratified across source, quality and venue type. The importer intentionally leaves the pilot test unchanged. |
| kind | `event` for one identifiable event, including one continuous multi-day event or a missing field. `recurring` for recurring classes or clubs. `multiple` for several sessions requiring a choice. `other` for recruitment, services and unrelated notices. |
| title | Main event name, omitting presenter logos and taglines. Preserve a recurring course title for line training. Use `none` if unavailable. |
| date | Use the event's first date in YYYY-MM-DD. A yearless date can use the nearest occurrence to capture if consistent with the printed weekday. Mark conflicts or unresolved dates `none`. Recurring notices have no single date. |
| start_time | Local 24-hour HH:MM. Take the start of the event, excluding doors, closing hours and deadlines. Use `none` for ambiguous times. |
| location | Include venue, room and meaningful suffixes. Record virtual attendance if explicit. Keep both modalities for a hybrid event. Ignore sponsor contact addresses and social handles. |
| free | `yes` for explicit free admission, `no` for a clear charge, `none` if missing or conditional. Free food alone is insufficient. |
| review, note | Use `verified` after checking the flyer itself. Record ambiguity and the original phrasing in note. Use `none` for all five fields on `multiple` and `other` rows, with the reason in note. |

**Verify the pilot separately.** Reviewers should transcribe without looking at predictions. Start with the 32 event images, especially the conflicting weekday on 2674, the ambiguous time on 2696, the possible host on 2698 and conditional admission on 2704. Resolve differences, preserve the original snapshot in `runs/pilot`, update the working CSV and record changes here. Do not edit a label simply to agree with OCR.

### 4. Validate, commit the batch and retrain

```powershell
& $py extend.py work/future01.csv
# Continue only after successful validation.
& $py extend.py work/future01.csv --apply
& $py dataset.py
& $py -m unittest -v
& $py experiment.py fit runs/future01
& $py crosscheck.py runs/future01
& $py predict.py Data/batch01/internet/IMG_2702.PNG --run runs/future01
```

The dry run verifies paths, hashes, review status, label syntax and group isolation. Applying writes a backup under `work/labels-<hash>.csv`, then replaces the working CSV. It never trains implicitly. If only part of a batch is labelled, import just those rows. The rest remain pending. Compare old and new candidates on a common validation subset and record any changed denominator. Never use the pilot test as the selection criterion.

## Submission milestones in implementation order

1. **M6 · Review.** Use the [blank worksheet](Final-Evaluation-Template.csv) for independent review. Preserve the original labels and record any disagreements, capture locations or URLs in a separate private copy under `FinalEvaluation`.
2. **M7 · Evaluation complete.** Use the [paired evaluation](Batch02-Results.md) and [protocol](FlyerSnap-Implementation-Plan.md#final-evaluation-protocol). The original 0/7 versus 1/7 pilot check remains separate.
3. **M7 · Interpretation.** Present the complete-flyer and all-event denominators separately. Report the false positives, missed venues and explicit admission failures alongside the date and time matches.
4. **M8 · Submission.** Use the official report template, verify code and data access, document contributions and acknowledgements, and consult the separate grading tab. Team members create the slides and video without AI. Verify the 5–6 minute duration. Submit once per group to Gradescope with all members and page assignments. Save the receipt.

## Future development after submission

The following engineering work is optional for the current course deadline. Measure changes on development folds and preserve the reported test scores.

| Step | Implementation | Evidence required to close |
| --- | --- | --- |
| F1 · Review labels | Verify existing field labels independently, especially room suffixes, conflicting dates, multi-session notices and explicit admission. | Versioned corrections with reasons, unchanged group assignments and a separate record of equivalent venue spellings. |
| F2 · Improve venue extraction | Add a train-only annotation file keyed by image hash, OCR backend and line index. Mark venue, room, address, sponsor and unrelated lines. Preserve coordinates and the raw text. Train a line classifier on these labels. Build adjacent venue-room candidates by distance and reading order. Penalise sponsor logos, handles and unrelated addresses. Compare the same training folds before and after each change. | On unchanged validation images report exact location, missing-room errors, invented venues and calendar-ready counts. Require improved readiness without reducing date or time accuracy before adopting a change. |
| F3 · Compare vision and language | Implement a new predictor accepting image, optional OCR lines and capture date. Request only the five keys and `none` for unknowns. Start with a local model such as Qwen2-VL, compare image-only and image-plus-OCR variants, then consider adapter tuning on training groups only. Record checkpoint, prompt, seed, resource use and latency. If graphics memory is insufficient, defer tuning and document zero-shot results. | Score invalid JSON as failures. Use the same validation records and evaluator. Save original predictions and choose a model before final testing. |
| F4 · Optional augmentation | Generate varied templates with known field spans, skew, blur, low contrast and distracting dates. Keep derived samples in training only. | Compare against the same real validation images with and without augmentation. |
| F5 · Review interface | Wrap the predictor in a local upload page. Show image and fields side by side, mark uncertainties, offer retake and manual selection for multiple events. Keep corrections separate from model predictions. | An unfamiliar user can review a PNG and HEIC, edit a room and cancel. No event is created automatically. |
| F6 · Calendar export | Require confirmation of title, date, time, venue and time zone. Default to America/Chicago for campus events. Generate a downloadable iCalendar VEVENT with UID, DTSTAMP, DTSTART, SUMMARY and LOCATION. Use a timezone-aware conversion to UTC. Omit an unknown end time. | Import the file into a calendar. Check daylight saving transitions, punctuation escaping, the corrected room and blocked export with missing time. |

## Operations and progress reporting

The [project repository](https://github.com/richardnidhog/CS441-FinalProject) tracks code, annotations, experiment evidence and this log. Use the [README](../README.md) for a fresh clone. The local commands that assume trained pilot files require the original workspace. Review the diff, run the tests, commit the relevant files and push each completed development update. Check the remote branch after pushing.

- **Keep this document current.** Preparation, OCR completion, fitting, cross-checks, testing and applied imports append entries as they run. Use the helper below for decisions, manual work, failures and status changes. Edit the instructions and results above whenever behaviour changes. There is no background watcher for arbitrary edits. Work on one run at a time to avoid simultaneous document writes.
- **Cache invalidation.** Inputs are keyed by original bytes. Changing resize, OCR weights, language or threshold settings requires a new cache version. Update the writers and readers in `prepare.py`, `tess.py`, `dataset.py` and `experiment.py` together. Keep old evidence until the new version is validated.
- **Recovery.** If a stage stops, record the failure, correct the inputs, then rerun preparation. A missing file or digest mismatch means the inventory is stale or the source changed. Restore the original bytes or explicitly version the replacement. A training run already on disk requires a fresh name. Do not disable the fingerprint checks.
- **Privacy and portability.** Keep images, EXIF, cached OCR, previews and model binaries local. Some flyers include contact details. Transfer `Data`, `work/eng.traineddata` and the trusted model files separately. Exclusions in `.git/info/exclude` apply only to the current checkout. Configure them on each new clone before adding local data. Keep the CSV, code, requirements, model manifests and scoring evidence with the project.

```powershell
& $py progress.py M6 "In progress" "Started venue annotation review for batch 02."
# Example only. Replace this message and state with actual evidence.
& $py progress.py M6 "Review pending" "Record counts, test results, changes and remaining work here."
```

## Development log

- 2026-12-12 · M1 started. Data contains 50 HEIC and 22 PNG files without labels. Created a Python 3.12 environment and installed local HEIC and RapidOCR support. Original images stay in Data.

- 2026-12-12T21:59:57-06:00 · M1 inventory complete. 72 images decoded, 72 unique hashes. See work/inventory.csv.

- 2026-12-12T22:00:19-06:00 · M1 Complete. Reviewed all 8 sheets. Paired photos and artwork identified for 2661/2676, 2667/2677, 2679/2721, 2683/2717 and 2685/2693.

- 2026-12-12T22:00:19-06:00 · M2 In progress. Separate one-event flyers from recurring courses, adverts and multi-event lists. Use the latter for scope detection.

- 2026-12-12T22:00:19-06:00 · M3 In progress. Local OCR extraction running. Prepare independent scoring and regression tests.

- 2026-12-12T22:02:04-06:00 · M3 Tesseract OCR cache ready in work/tess-v1.

- 2026-12-12T22:02:30-06:00 · M2 Provisional. Labelled all 72 images by visual inspection. Locked event groups in annotations.csv before fitting. No unequivocal free or paid examples. Use explicit admission rules only.

- 2026-12-12T22:02:44-06:00 · M3 OCR cache ready for 72 images in work/rapid-v1.

- 2026-12-12T22:04:07-06:00 · M4 In progress. Implemented logistic regression for scope and OCR line roles, with date, time and admission parsers. Comparing Tesseract and RapidOCR on validation only.

- 2026-12-12T22:05:11-06:00 · M3 Complete. Both OCR caches populated. Initial regression suite passed.

- 2026-12-12T22:05:13-06:00 · M4 fitting runs/dev01. {'train': 43, 'test': 16, 'val': 13}.

- 2026-12-12T22:05:15-06:00 · M4 runs/dev01 frozen. Validation selected tess C=0.1. 1/6 ready, 1/6 all five, date 5/6, start 6/6, location 1/6, title F1 0.489, location F1 0.449. Scope TP 6, TN 5, FP 2, FN 0.

- 2026-12-12T22:05:34-06:00 · M4 In progress. dev01 validation identified split venue lines, time fragments attached to venues and OCR character confusion. Improve shared parsing before opening test results.

- 2026-12-12T22:06:11-06:00 · M4 fitting runs/dev02. {'train': 43, 'test': 16, 'val': 13}.

- 2026-12-12T22:06:12-06:00 · M4 runs/dev02 frozen. Validation selected rapid C=10.0. 4/6 ready, 1/6 all five, date 6/6, start 6/6, location 5/6, title F1 0.722, location F1 0.833. Scope TP 6, TN 7, FP 0, FN 0.

- 2026-12-12T22:06:47-06:00 · M4 fitting runs/pilot. {'train': 43, 'test': 16, 'val': 13}.

- 2026-12-12T22:06:48-06:00 · M4 runs/pilot frozen. Validation selected rapid C=10.0. 4/6 ready, 1/6 all five, date 6/6, start 6/6, location 5/6, title F1 0.722, location F1 0.833. Scope TP 6, TN 7, FP 0, FN 0.

- 2026-12-12T22:06:51-06:00 · M4 runs/pilot training-only five-fold group check. 2/18 event images calendar-ready. Settings fixed from validation.

- 2026-12-12T22:06:57-06:00 · M4 Complete. 11 unit tests passed. Frozen pilot uses RapidOCR C=10. Five-fold results show high validation optimism. Treat this pilot as exploratory.

- 2026-12-12T22:06:57-06:00 · M5 In progress. Scoring both frozen candidates on the same 16 held-out images.

- 2026-12-12T22:06:59-06:00 · M5 runs/pilot held-out tess. 1/8 ready, 0/8 all five, date 6/8, start 6/8, location 1/8, title F1 0.682, location F1 0.488. Scope TP 7, TN 6, FP 2, FN 1.

- 2026-12-12T22:06:59-06:00 · M5 runs/pilot held-out rapid. 0/8 ready, 0/8 all five, date 8/8, start 7/8, location 0/8, title F1 0.767, location F1 0.182. Scope TP 8, TN 7, FP 1, FN 0.

- 2026-12-12T22:07:34-06:00 · M5 Pilot complete. Test used 8 single-event images from 7 groups plus 8 other images. RapidOCR exact venue 0/8, Tesseract 1/8. HEIC and PNG command-line predictions verified. Review required for every result.

- 2026-12-12T22:07:34-06:00 · M6 In progress. Building controlled annotation imports and recording the expansion and independent review procedure.

- 2026-12-12T22:08:09-06:00 · M6 Review pending. Checked incremental label importer and expansion safeguard tests. 13 unit tests passed. 72 inventoried, no unlabelled backlog. Next step is independent verification and more venue coverage.

- 2026-12-12T22:09:28-06:00 · M4 fitting runs/replayCheck. {'train': 43, 'test': 16, 'val': 13}.

- 2026-12-12T22:09:30-06:00 · M4 runs/replayCheck frozen. Validation selected rapid C=10.0. 4/6 ready, 1/6 all five, date 6/6, start 6/6, location 5/6, title F1 0.722, location F1 0.833. Scope TP 6, TN 7, FP 0, FN 0.

- 2026-12-12T22:09:33-06:00 · M4 runs/replayCheck training-only five-fold group check. 2/18 event images calendar-ready. Settings fixed from validation.

- 2026-12-12T22:09:35-06:00 · M5 runs/replayCheck held-out tess. 1/8 ready, 0/8 all five, date 6/8, start 6/8, location 1/8, title F1 0.682, location F1 0.488. Scope TP 7, TN 6, FP 2, FN 1.

- 2026-12-12T22:09:35-06:00 · M5 runs/replayCheck held-out rapid. 0/8 ready, 0/8 all five, date 8/8, start 7/8, location 0/8, title F1 0.767, location F1 0.182. Scope TP 8, TN 7, FP 1, FN 0.

- 2026-12-12T22:10:55-06:00 · M5 Pilot complete. Replayed from cached OCR in runs/replayCheck. Both per-image reports, test.json and grouped-cv.json matched pilot byte for byte. All 72 original hashes and 19 handover links verified. Dependency check and 13 tests passed. No changes to pilot after scoring.

- 2026-12-12T22:22:34-06:00 · M6 In progress. Reviewing the FA26 final specification, confirming source categories and preparing a hash-preserving Batch 01 migration.

- 2026-12-12T22:23:20-06:00 · M1 inventory complete. 72 images decoded, 72 unique hashes. See work/inventory.csv.

- 2026-12-12T22:23:20-06:00 · M6 In progress. Batch 01 moved into team_photos (50) and internet (22). All hashes checked. Updated live annotation paths and inventory. Frozen runs retain the original paths, mapped in batch01-sources.csv.

- 2026-12-12T22:25:38-06:00 · M6 Review pending. Revised milestones for Dec 13 deadline. Preserved all labels and groups. Both paths tested, 144 cache entries readable, 13 tests passed. Pilot event-level readiness 0/7 RapidOCR vs 1/7 Tesseract, exact paired p = 1.00. Added final assessment template. Awaiting independent labels, source confirmation and separate grading instructions.

- 2026-12-12T22:32:39-06:00 · M8 In progress. Preparing the GitHub code handoff, excluding local images, environment files and private course materials.

- 2026-12-12T22:33:54-06:00 · M8 In progress. Connected origin to richardnidhog/CS441-FinalProject. Prepared README, reproducible pilot evidence and reviewed publication exclusions. Course submission and grader access are separate steps.

- 2026-12-12T22:34:48-06:00 · M8 In progress. GitHub publication verified on main at dd14dd1. All 13 tests passed from an export of the committed files with no local images or OCR caches. Internal document links and pilot snapshot hashes verified. Course submission remains pending.

- 2026-12-12T22:38:33-06:00 · M8 In progress. Reviewed all 39 tracked files and both published commits. Moving workspace-only instructions and exclusion settings to local Git configuration. Retaining the pilot label provenance and course requirements.

- 2026-12-12T22:39:24-06:00 · M8 In progress. Repository housekeeping complete. 37 tracked files, no pending untracked files, 13 tests passed from the staged export and local documentation links verified.

- 2026-12-13T14:19:04-06:00 · M6 In progress. Batch 02 intake. Checking 90 originals for damage, source, repeats and event eligibility before locking evaluation groups.

- 2026-12-13T14:19:19-06:00 · M6 In progress. All 90 files moved with original names and hashes. 9 camera photos and 81 digital images. Starting inventory and local OCR.

- 2026-12-13T14:19:35-06:00 · M1 inventory complete. 162 images decoded, 162 unique hashes. See work/inventory.csv.

- 2026-12-13T14:21:01-06:00 · M6 In progress. All 162 hashes distinct. Visual review identified 2735/2723, 2737/2689 and 2814/2691 as repeats. Preserve the originals and exclude the later copies.

- 2026-12-13T14:21:12-06:00 · M3 Tesseract OCR cache ready in work/tess-v1.

- 2026-12-13T14:23:06-06:00 · M6 Split locked. Batch 02, 3 repeat flyers and 1 conflicting date excluded. Reserved all 5 new single-event photos and 15 digital events for paired assessment, plus 3 non-events. 51 new training and 12 validation images. Visual labels provisional. Hold Batch 01 test images outside all fitting and scoring.

- 2026-12-13T14:24:22-06:00 · M7 In progress. Comparing frozen pilot models with retrained versions and a validation-only candidate ranking venue spans from both OCR engines. Optimise calendar readiness on validation before test inference.

- 2026-12-13T14:24:28-06:00 · M3 OCR cache ready for 162 images in work/rapid-v1.

- 2026-12-13T14:25:33-06:00 · M7 fitting work/trial02 on 94 rows with 25 validation rows.

- 2026-12-13T14:25:39-06:00 · M7 work/trial02 validation selected rapid. 5/16 ready, 2/16 all five, date 11/16, start 13/16, location 5/16, title F1 0.407, location F1 0.426. Scope TP 15, TN 7, FP 2, FN 1.

- 2026-12-13T14:25:59-06:00 · M7 In progress. Validation trial on 16 events. RapidOCR 5 ready, Tesseract 1, combined ranker 4. Improve venue selection using first-pass evidence and training-only spacing vocabulary before evaluating.

- 2026-12-13T14:26:31-06:00 · M7 fitting work/trial03 on 94 rows with 25 validation rows.

- 2026-12-13T14:26:36-06:00 · M7 work/trial03 validation selected fusion. 10/16 ready, 2/16 all five, date 15/16, start 16/16, location 12/16, title F1 0.407, location F1 0.830. Scope TP 15, TN 7, FP 2, FN 1.

- 2026-12-13T14:27:32-06:00 · M7 fitting runs/batch02 on 94 rows with 25 validation rows.

- 2026-12-13T14:27:36-06:00 · M7 runs/batch02 validation selected fusion. 10/16 ready, 2/16 all five, date 15/16, start 16/16, location 12/16, title F1 0.407, location F1 0.830. Scope TP 15, TN 7, FP 2, FN 1.

- 2026-12-13T14:27:49-06:00 · M7 training-only grouped folds. Calendar-ready counts among 63 events: {'tess': 4, 'rapid': 11, 'fusion': 14}.

- 2026-12-13T14:28:04-06:00 · M7 paired assessment runs/batch02. pilot_rapid vs new_fusion. {'first': 'pilot_rapid', 'second': 'new_fusion', 'n': 20, 'both': 0, 'only_first': 0, 'only_second': 1, 'neither': 19, 'delta_pp': 5.0, 'p': 1.0}

- 2026-12-13T14:28:34-06:00 · M7 Evaluated. Frozen combined pipeline got 16/20 dates, 18/20 starts, 4/20 locations and 1/20 calendar-ready. Of 18 events with complete critical labels, 13 have both scheduling fields correct and only 2 have a correct venue. Inspect failure types without tuning on these events.

- 2026-12-13T14:32:54-06:00 · M7 Evaluated. All 18 regression tests passed. Rebuilt both pilot models from archived settings and matched test predictions and classifications for all 23 images. Updated the run instructions, results and review priorities. Kept validation predictions local because OCR can capture contact details.
