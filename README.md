# FlyerSnap

FlyerSnap reads a campus event flyer and proposes four core fields — title, date, start time and venue. This CS 441 proof of concept compares Tesseract and RapidOCR with logistic regression for event detection and text classification. A combined pipeline ranks venue candidates from both engines. The optional OpenAI vision mode also extracts an admission description.

**Review every prediction.** Stylised titles and incomplete venue details still need correction. Use the local review page to compare the suggestions with the flyer.

## Stage 5 · Review a flyer

With the Stage 4 model in `runs/title01` and English OCR data in `work/eng.traineddata`, launch the [review server](review.py) from the project root.

```powershell
.\.venv\Scripts\python.exe review.py --open
```

On a fresh checkout, follow [the setup instructions](#run-the-tests) and [reproduce training](#reproduce-training-and-inference) first. Then use `& $py review.py --run runs/localTitles --open`. The server listens on [127.0.0.1:4410](http://127.0.0.1:4410/). Use `--port` to choose another local port. Press Ctrl+C in the terminal to stop it.

1. Select **Local OCR** (default) or **OpenAI vision**. Online mode sends the flyer to OpenAI, incurs API charges and requires VLM_API_KEY in the server environment. Only send images you have permission to share. Choose **Try the sample flyer** or drop one JPEG, PNG, HEIC or WebP image up to 20 MB and 50 megapixels. The sample goes through the same OCR and prediction pipeline.
2. Compare the four core fields with the preview. In **Detected text**, switch between RapidOCR and Tesseract. Select a line to highlight it on the flyer. Check the year, room number and any competing sessions.
3. Edit or clear fields. **Reset** restores the original suggestions. Check the extra prompt for ambiguous events. A title is required. Acknowledge any missing date, start time or venue to keep those fields blank.
4. **Confirm details** shows the reviewed record. You can edit it again, copy it or start over. Cancelling, refreshing or leaving the page discards the review. Copies remain on your clipboard.

The server processes review images in memory. Both modes use the computer’s local clock as the only date anchor. An explicit year takes priority. With a weekday and month/day, the app finds the nearest matching year. Without a weekday it uses the next occurrence. Verify any inferred year, especially on older flyers. Local OCR provides the transcript and scheduling warnings in both modes. Corrections stay in the tab and do not change predictions or training labels.

## Stage 6 · Download a calendar event

1. Confirm the reviewed title, date, start time and venue. Incomplete reviews can still be copied. Use **Edit again** to fill in any missing details before export.
2. Select the time zone **at the venue**. For example, choose America/Chicago for Champaign and America/Indiana/Indianapolis for West Lafayette. A skipped local time requires correction. If the clock repeats an hour, choose the first or second occurrence.
3. Check the confirmation box and select **Download .ics**. Open the file in your calendar and review it before importing. Changing the zone, occurrence or event details requires confirmation again.

The [calendar writer](review_ui/calendar.js) runs in the browser. It records the start in UTC and includes the venue zone and any nonempty admission description. Calendar apps may display the equivalent time in your own zone. Set an end time in the calendar if needed. Only the start is exported. Downloaded files remain on your device after you clear a review.

## Zero-shot experiment and four-field scoring

Run `& $py score_v2.py` to compare the archived OCR predictions with no API calls, training or model files. The five 23-image test archives are included. Three full validation archives are available locally after reproducing Batch 02. The scorer uses the event labels in the original CSVs. Results appear as v1 / v2 pairs. V2 compares month and day and requires a correct title, date, start and venue for calendar readiness. Relative-only dates are excluded from date accuracy. The current event partitions contain no such dates. Admission descriptions are optional VLM output and carry no score. The live application uses the clock after extraction. The benchmark evaluates printed dates before any such inference. Historical v1 reports remain unchanged.

The optional [zero-shot runner](vlm_zero_shot.py) sends images to OpenAI and incurs API charges. Use only with permission to share the flyers. Restore the original files, provide VLM_API_KEY through the environment, and exclude `/results/vlm/` in the local Git configuration before running. Keep the raw response cache, metadata and derived predictions private. Never delete the cache to repeat a test.

1. Run `& $py vlm_zero_shot.py val` on the fixed 25 validation images. Check JSON formatting and parse failures.
2. Run `& $py vlm_zero_shot.py freeze` to record the validated configuration.
3. Run `& $py vlm_zero_shot.py test` once on the 23 Batch 02 test images. The runner reuses cached responses on resume.
4. Run `& $py score_v2.py` to include the cached VLM predictions and compute the exact paired McNemar test against the validation-selected Batch 02 fusion pipeline.

## Current development model

[Stage 4](stage4.py) ranks nearby heading lines from both OCR engines. It uses their layout, checks for sponsor text and compares title candidates with the predicted venue. The [development comparison](runs/title01/manifest.json) found 9/16 exact titles on validation, up from 2/16. Across five grouped training folds the count rose from 8/63 to 18/63. Validation records with all five fields correct increased from 2/16 to 8/16. The classifier and the other four fields were unchanged.

The development images informed model selection. Both historical test partitions remain separate.

## Single-event classification

[Stage 3](stage3.py) adds a single-event classifier and admission checks to the venue model. It recognises bounded giveaways and appointment-based events, and flags recurring services and separate schedules. The [comparison](runs/scope01/manifest.json) records 24/25 correct classifications on validation, up from 21/25. It found all 16 single events. A donation drive was the one false positive. Across five grouped training folds the count increased from 69/94 to 91/94. These are development results. Neither historical test set entered Stage 3.

Use `predicted_event` for the decision. The classifier score in `event_probability` is uncalibrated. Explicit schedule cues can override the score. The CLI returns `status`, `reason` and `threshold` for review. A status of `needs_selection`, `out_of_scope` or `uncertain` requires intervention before treating a flyer as one event. The proposed fields remain visible for correction. Even a `single_event` result needs confirmation.

## Venue optimisation

The [reviewed event records](event_reviews.json) supplement the frozen CSVs. [reviewed.py](reviewed.py) keeps external dates separate from image targets. [Stage 2](stage2.py) remains the venue baseline.

The [venue comparison](runs/venue01/manifest.json) uses the same reviewed labels for the baseline and each variant. Exact venue matches rose from 22 to 33 across 63 training events in five grouped folds and from 12 to 14 across 16 validation events. Calendar-ready counts went from 14 to 22 and from 10 to 11 respectively. These are development measurements. The original test partitions remain closed.

## Batch 02 held-out evaluation

On 20 held-out events, the combined model matched 16 dates, 18 start times and 4 venues. Two correct missing values contribute to both start and venue counts. Of the 18 flyers giving all three details, 13 had the date and time right together and one also had the venue right. The selected pilot model had zero ready records on the same events. The paired difference was inconclusive.

See the [paired test results](runs/batch02/test.json) and [Batch 02 labels and exclusions](batch02.csv). These results were scored before the label corrections described below. One test label (IMG_2742, admission) has since changed. [label_corrections.json](label_corrections.json) and `score_v2.py` reproduce the reported scores against the original labels.

## Start here

- [Batch 02 settings](runs/batch02/manifest.json) and [grouped training folds](runs/batch02/cv.json) record model selection and training diagnostics.
- [Pilot results](runs/pilot/test.json) and [validation trials](runs/pilot/manifest.json) provide the underlying counts and settings.

## Run the tests

From the repository root on Windows with Python 3.12, run these PowerShell commands. The unit tests use the included annotations and require no flyer images or trained models.

```powershell
python -m venv .venv
$py = ".\.venv\Scripts\python.exe"
& $py -m pip install -r requirements.txt
& $py -m unittest -v
```

Run `node --test test_calendar.cjs` with Node.js 22 or newer for the calendar tests. The application itself needs only the Python setup, trained model and a modern browser.

## Pilot evidence

The 72 images cover 67 groups. The split contains 43 training, 13 validation and 16 pilot test images. Eight test images depict single events, covering seven distinct events. A calendar-ready prediction requires a correct date, start time and location together.

| Pilot measure | RapidOCR pipeline | Tesseract pipeline |
| --- | ---: | ---: |
| Correct event classification | 15/16 | 13/16 |
| Date exact match | 8/8 | 6/8 |
| Start time exact match | 7/8 | 6/8 |
| Location exact match | 0/8 | 1/8 |
| Calendar-ready | 0/8 | 1/8 |

These labels are AI-assisted. On 13 December 2026 an AI visual check compared every image with its row, corrected four labels ([label_corrections.json](label_corrections.json)) and marked all rows `verified`. That check does not replace independent human review. The pilot gives no clear evidence of a better pipeline. The later comparison uses different events.

## Reproduce training and inference

The repository includes the [working annotations](annotations.csv), [source register](batch01-sources.csv), frozen pilot source and prediction reports. Original images, trained joblib files, local OCR caches, course PDFs and private review notes stay outside Git.

Git exclusions are local to each checkout. Before adding data to a new clone, add `Data/`, `FinalEvaluation/`, `work/`, `.venv/`, `__pycache__/`, `*.joblib`, `/Doc/`, `/runs/*/*-val.json` and `.env*` to `.git/info/exclude`, one entry per line. Review staged files before pushing.

To train, restore the original images at the paths in `annotations.csv` and `batch02.csv`. Run the following after setting up Python. Use a fresh run directory for each replay. Progress goes to `work/progress.log` in a clean checkout.

```powershell
New-Item -ItemType Directory -Path work -Force | Out-Null
Invoke-WebRequest -UseBasicParsing -Uri https://raw.githubusercontent.com/tesseract-ocr/tessdata_fast/main/eng.traineddata -OutFile work/eng.traineddata
& $py prepare.py --ocr
& $py tess.py
& $py stage4.py runs/localTitles
& $py predict.py Data/batch02/internet/IMG_2747.PNG --run runs/localTitles
```

Stage 4 verifies the input hashes and rebuilds the Stage 3 baseline from the OCR caches. It checks that each fold reproduces the original classifier threshold and scores. The [title extractor](headings.py) learns its vocabulary and candidate ranking from the training partition of each fold. To replay the earlier experiments separately, use `& $py stage3.py runs/localScope` or `& $py stage2.py runs/localVenue`.

The [training line labels](venue_spans.csv) reference original RapidOCR line indices and text hashes. An OCR mismatch stops the run to prevent training on shifted lines. The local model is saved as `fusion.joblib`. Select the run explicitly with `--run`. The CLI defaults to runs/title01 and local OCR.

For a separate replay of the earlier Batch 02 comparison, use the same caches and run

```powershell
& $py batch02.py fit runs/replay02
& $py batch02.py cv runs/replay02
& $py batch02.py test runs/replay02
& $py predict.py Data/batch02/team_photos/IMG_2734.HEIC --run runs/replay02
```

The historical paths in `runs/pilot` predate the Batch 01 reorganisation. Use the source register to map them to the working paths. Keep that snapshot unchanged when adding new experiments.

## Check annotations

With the originals and inventory in place, run `& $py audit_labels.py work/review01` using a new directory name. It verifies the files and prepares a development-only worksheet. Give the reviewer the source images and `blind.csv` alone. Keep `priorities.csv` separate. Use `--original` for both commands only when replaying the earlier unreviewed CSVs.

Retain every row and the first three columns. Enter `kind` (event, recurring, multiple or other), title, ISO date, local 24-hour start time, location, admission (yes or no) and reviewer ID. Use `none` for unknown fields. Leave all review cells blank on unfinished rows. Keep CSV columns as text.

Run `& $py audit_labels.py work/review01 --compare` to list field differences for review. The tool leaves the original labels and experiment results unchanged. Keep all review files local.

Treat a time-limited giveaway at a named place as one event. An ongoing pickup service belongs under `other`. A bounded event with several appointments stays one event. Reserve `multiple` for a flyer advertising distinct activities. Capture details from the intended post only. Preserve unknown printed dates and times as `none` when the only evidence comes from a separate source.
