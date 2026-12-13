# FlyerSnap final project plan

**Deadline — Sunday, 13 December 2026, 11:59 p.m. No late days.** Revised 13 December against the two-page CS 441 final specification (local PDF). This replaces the six-week schedule. The [technical handover](FlyerSnap-Technical-Handover.md) contains the commands, model details, results and live log. The original pitch (local PDF) describes the product vision.

## Decision

Proceed with FlyerSnap as a machine learning proof of concept. UIUC students need to capture event details from a flyer between classes. A single smartphone image and an optional collection date produce a proposed calendar record that the student must check. The current command-line interface demonstrates the input and output. The specification permits a minimal interface or an explanation of the proposed application.

**Primary question.** On unfamiliar events, how often does each pipeline recover the correct date, start time and venue together? Compare the trained Tesseract and RapidOCR pipelines with the same classifier family and scoring rules. The Batch 02 comparison also includes a combined pipeline with a venue ranker and revised parsing. The comparison with the pilot measures the combined effect of those changes and retraining. The pilot also varied logistic regression regularisation. Describe the change from the pitch's proposed vision-language comparison explicitly. The supplied specification does not require a specific model family. Check any additional commitments in the full proposal or grading tab.

Defer the web interface, calendar export, synthetic data and vision-language fine-tuning until the required evidence and submission are secured. The proposed 90% critical-field and 80% all-five accuracies remain goals. Report misses and limitations honestly.

## Status on 13 December

The [Batch 02 evaluation](Batch02-Results.md) is complete. The validation-selected pipeline recovered 13 of 18 date and start pairs on flyers with all three critical details. Only one record had all three correct. Use this as a review tool and defer automatic export. The original pilot remains a separate benchmark.

| Milestone | Outcome or next action |
| --- | --- |
| Intake | All 162 originals preserved. [Batch 01](../batch01-sources.csv) contains 50 photos and 22 digital images. [Batch 02](../batch02.csv) adds 9 photos and 81 digital images. Source categories are inferred. |
| Training | Kept 16 pilot test images and four Batch 02 exclusions outside the new run. Used 94 images for training and 25 for validation, plus a five-fold diagnostic within training. |
| Evaluation | Scored five pipelines on the same 23 held-out images. Preserve the [results](../runs/batch02/test.json) and original annotations. |
| Review | Verify the provisional annotations and source information independently. Record disagreements separately. Check the course grading tab and access to code and data. |
| Submission | Finish the report and student-made slides and video. Confirm the delivery channel, check playback and submit one Gradescope report per group with all members and assigned pages. Save the receipt. |

### Final evaluation protocol

The test split in `batch02.csv` replaced the proposed external folder. A separate manifest and group checks isolate these events within the shared image tree. All 20 single events have unique identities, with five photographed and 15 digital flyers. Three other notices test the single-event classifier. The [blank worksheet](Final-Evaluation-Template.csv) is available for an independent review. Keep reviewer copies private.

1. Compare on the same images using frozen pilot settings and the three models selected or constructed during validation. See the [training manifest](../runs/batch02/manifest.json). No pilot test images enter this evaluation.
2. Report exact match for each field, all five, mean title and venue token F1, and single-event classification counts. Separate missing fields from failures. Report calendar readiness over all events and those with all three details.
3. Pair the pilot selection with the new selection. Also compare the two retrained single-engine pipelines. With b and c counting wins unique to each pipeline, use `scipy.stats.binomtest(b, b+c, 0.5).pvalue` for the two-sided exact McNemar test when b+c is positive. Report no discordant pairs otherwise. Use the planned 0.05 threshold. Neither comparison showed a significant advantage.
4. Keep this assessment frozen. Future changes can be assessed on grouped training folds and validation. Repeating the same test after studying its errors would be regression checking.

## Submission checklist from the specification

- Use the [official report template](https://docs.google.com/document/d/13sxmUF9xswdfFQ2Jiuts1RwczepzD3Zq8H6rUlNbt2I/edit?usp=sharing). Cover the user need, ML input and output, data provenance, annotation, training and validation design, model variants, quantitative evidence, uncertainty, mistakes and conclusions. Include acknowledgements, contributions and working links. If data is confidential, describe it. Keep code accessible regardless.
- Use the [course slide template](https://docs.google.com/presentation/d/1cy_dxJFKcs51mai0wgnU9meGDtrwhdhP/edit?usp=sharing&ouid=101897588794495197517&rtpof=true&sd=true) as the starting point. **The course prohibits AI-generated slides and video.** The stated allocation is about one minute for motivation, two to three minutes for ML, one or two example inputs and outputs, data and approaches, and one to two minutes for results. An optional demo must fit within the six-minute cap.
- The two-page PDF refers to a separate grading tab. Its contents, template-specific instructions and video submission channel are not included in the local file. Check them before submission. Publishing project code to GitHub is separate from submitting the report and video.

## Five-field output contract

All pipelines take the same image and optional local capture date. They return all five keys, using the literal string `"none"` for missing or unresolved values. Keep review warnings separate from the prediction. An illustrative output looks like this.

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
