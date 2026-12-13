# FlyerSnap final project plan

**Deadline — Sunday, 13 December 2026, 11:59 p.m. No late days.** Revised 12 December against the two-page CS 441 final specification (local PDF). This replaces the six-week schedule. The [technical handover](FlyerSnap-Technical-Handover.md) contains the commands, model details, results and live log. The original pitch (local PDF) describes the product vision.

## Decision

Proceed with FlyerSnap as a machine learning proof of concept. UIUC students need to capture event details from a flyer between classes. A single smartphone image and an optional collection date produce a proposed calendar record that the student must check. The current command-line interface demonstrates the input and output. The specification permits a minimal interface or an explanation of the proposed application.

**Primary question.** On unfamiliar events, how often does each pipeline recover the correct date, start time and venue together? Compare the trained Tesseract and RapidOCR pipelines with the same classifier family and scoring rules. This isolates a change in OCR backend. The pilot also varied logistic regression regularisation. These are two pipelines sharing one classifier family. Describe the change from the pitch's proposed vision-language comparison explicitly. The supplied specification does not require a specific model family. Check any additional commitments in the full proposal or grading tab.

Defer the web interface, calendar export, synthetic data and vision-language fine-tuning until the required evidence and submission are secured. The proposed 90% critical-field and 80% all-five accuracies remain goals. Report misses and limitations honestly.

## Immediate work in priority order

| When | Work | Completion check |
| --- | --- | --- |
| Dec 12, now | Verify access to Gradescope, the separate grading tab and the templates linked below. Identify who owns data review, evaluation and submission. Start preparing accessible code and data links. | Confirm the roster and that a grader can open the code. A report without a valid code link will not be graded. |
| Dec 12, in parallel | Lock the two existing pipelines and scoring rules. Set aside new evaluation events outside the recursively scanned Data folder. Start an independent manual transcription of each event. | One primary image per unseen event, source recorded, group overlap checked against all 67 pilot groups, five labels reviewed before predictions. |
| Dec 13, morning | Complete collection and label review. Review the 32 provisional pilot event records separately, starting with ambiguous dates, times and venues. | Record actual counts by source, capture date, unavailable fields, disagreements and decisions. Preserve the original pilot CSV. |
| Dec 13, early afternoon | Run both frozen models on identical new inputs. Tabulate results, compare matched outcomes and inspect failures. | Save raw outputs, per-event scores, paired counts and a readable comparison table. State the limits of the sample. |
| Dec 13, afternoon | Complete the official report template. Team members must create the slides and video themselves. | Report includes acknowledgements, individual contributions, code and data links or a confidential-data description. Video runs 5–6 minutes, including any demo. |
| Dec 13, evening | Check link access from another account, playback and final upload instructions. Submit early and verify the receipt. | One Gradescope report per group with all members added and pages assigned to graded sections. Confirm the video delivery method in the template or course portal. |

The timing above is a suggested work schedule. Only the deadline is fixed by the supplied PDF. It recommends teams of 2–4. The proposal and peer review components total 50 points, with up to 150 points for the final report and video.

## What we have and what is missing

| Source | Images | Single-event images | Use |
| --- | ---: | ---: | --- |
| Team photos | 50 | 11 | Camera photographs of posted material |
| Internet | 22 | 21 | Digital flyers and screenshots |
| Total | 72 | 32 | Pilot development and diagnostic evidence |

[Batch 01 source register](../batch01-sources.csv) maps old paths to current ones by SHA-256. Confirm the source and record original URLs or capture locations where available. The source folders do not define the training, validation and test splits. One showcase appears in both categories. Keep all versions of the same event together.

The [pilot test](../runs/pilot/test.json) contained eight event images from seven distinct events. RapidOCR got 8/8 dates and 7/8 start times correct but 0/8 exact venues. Tesseract achieved 1/8 calendar-ready records, RapidOCR 0/8. The team should investigate missing building names, sponsor text and merged OCR words. Review the existing errors without tuning on the final set. All admission labels are unknown, so report the absence of evidence on free versus paid events.

### Final evaluation protocol

Start from the [blank evaluation worksheet](Final-Evaluation-Template.csv). Save a working copy as `FinalEvaluation/labels.csv`. Use paths relative to the project root. Keep one row per primary image, with `test` in the split column and `event` for single events. Set review to `verified` only after checking the original. Use `team_photos` or `internet` for source and record the capture location or original URL. See the [field rules](FlyerSnap-Technical-Handover.md#3-fill-the-csv).

1. The specification requires a team-designed evaluation. The pitch's 20–30 original photos are a preferred target, not a course minimum. Prioritise fresh campus photos of distinct single events. If time is tight, use a smaller independent set and state the uncertainty. Team-curated online flyers are permitted if they were not prepared as an ML dataset. Label and report them separately. Exclude prepared ML benchmarks and ML datasets from Kaggle or similar sources.
2. Keep new test images in a separate directory such as `FinalEvaluation/images`. Do not run the development importer on them. Maintain a separate manifest with image hash, source and URL or capture location, group ID, collection date, reviewer and five labels. Check exact hashes plus event identity against all development data. Resolve ambiguities before viewing predictions. Never describe previously inspected pilot errors as new test evidence.
3. Load the frozen `runs/pilot/tess.joblib` and `runs/pilot/rapid.joblib` separately. The ordinary prediction command loads only the validation winner. Use the implementation sequence in the handover for a paired external run. No additional training is needed for these comparisons. Include failures and missing outputs in the denominator.
4. Report the calendar-ready count over all event images and over those that supply the three details. Also report exact match for each field and all five, title and venue token F1, and confusion counts if testing event detection with non-events. Distinguish ground-truth missing values from model omissions. Show validation results for C = 0.1, 1 and 10 from the [manifest](../runs/pilot/manifest.json).
5. For the primary comparison, use one independent pair per event. Count events where only RapidOCR succeeds (b) and only Tesseract succeeds (c). Use a two-sided exact McNemar test, computed as `scipy.stats.binomtest(b, b+c, 0.5).pvalue` when b+c is positive. If both counts are zero, report no discordant pairs. Give the paired percentage-point difference, counts and p-value. Treat p < 0.05 as the planned threshold. Small samples cannot establish equivalence.
6. Exploratory pilot check using the first image per group gives six joint failures, zero joint successes, b = 0 and c = 1 across seven groups. The exact p-value is 1.00. Neither approach demonstrated a significant advantage. The only repeated event failed under both methods on both photos. This check is distinct from the planned final comparison.

## Submission checklist from the specification

- Use the [official report template](https://docs.google.com/document/d/13sxmUF9xswdfFQ2Jiuts1RwczepzD3Zq8H6rUlNbt2I/edit?usp=sharing). Cover the user need, ML input and output, data provenance, annotation, training and validation design, model variants, quantitative evidence, uncertainty, mistakes and conclusions. Include acknowledgements, contributions and working links. If data is confidential, describe it. Keep code accessible regardless.
- Use the [course slide template](https://docs.google.com/presentation/d/1cy_dxJFKcs51mai0wgnU9meGDtrwhdhP/edit?usp=sharing&ouid=101897588794495197517&rtpof=true&sd=true) as the starting point. **The course prohibits AI-generated slides and video.** The stated allocation is about one minute for motivation, two to three minutes for ML, one or two example inputs and outputs, data and approaches, and one to two minutes for results. An optional demo must fit within the six-minute cap.
- The two-page PDF refers to a separate grading tab. Its contents, template-specific instructions and video submission channel are not included in the local file. Check them before submission. Publishing project code to GitHub is separate from submitting the report and video.

## Five-field output contract

Both models take the same image and optional local capture date. Both return all five keys, using the literal string `"none"` for missing or unresolved values. Keep review warnings separate from the prediction. An illustrative output looks like this.

```json
{
  "title": "Campus Astronomy Night",
  "date": "2026-10-22",
  "start_time": "18:30",
  "location": "CIF 3025",
  "free": "none"
}
```

| Field | Annotation and validation rule |
| --- | --- |
| `title` | Use the event name. Exclude the sponsor unless it is part of the name. |
| `date` | Store a valid YYYY-MM-DD event date. Use the recorded capture date to interpret relative wording when unambiguous. Flag conflicting dates or uncertain years. |
| `start_time` | Store local time in 24-hour HH:MM format. Use the beginning of the event, excluding doors-open times and registration cutoffs. |
| `location` | Retain the venue and any printed room number. Never supply an unlisted room. |
| `free` | Use `"yes"` for explicit free admission, `"no"` for an explicit charge and `"none"` when unspecified or unclear. |

A future interface can show the source and editable candidate together. Require confirmation of the event, time zone and location before export. Always score unedited predictions.
