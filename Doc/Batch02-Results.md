# FlyerSnap evaluation on Batch 02

13 December 2026 · [Technical handover](FlyerSnap-Technical-Handover.md) · [Image decisions](../batch02.csv) · [Test scores](../runs/batch02/test.json)

**Use the predictions as an editable draft.** The selected model recovered both date and start time on 13 of 18 events with all three scheduling details available. Only one of those 13 also had the exact venue. Even that record shortened the title “John Cassidy” to “JOHN”. Keep confirmation mandatory.

## Intake and exclusions

The 90 new originals all decoded, and their hashes matched before and after moving. Camera metadata and visual review led to 9 team photos and 81 digital flyers or screenshots. These source assignments are inferred. The five-field annotations are provisional, assisted by AI and awaiting independent review.

No two of the 162 files had identical SHA-256 hashes. Visual review, perceptual similarity and OCR text comparisons identified the following exclusions. Every original remains in its source folder.

| New image | Decision |
| --- | --- |
| IMG_2735 | Same flyer as Batch 01 IMG_2723 |
| IMG_2737 | Same flyer as Batch 01 IMG_2689 |
| IMG_2814 | Same flyer as Batch 01 IMG_2691 |
| IMG_2758 | The printed Sunday conflicts with 21 February 2026, a Saturday |

Of the other 86 images, 75 describe one event. Eight list multiple sessions, one is recurring and two are promotional notices. Keep these 11 as negative examples for single-event detection. A recurring notice can also supply auxiliary line labels. Only single events contribute to extraction scores.

| Partition | Batch 01 | Batch 02 | Combined images | Single events by image |
| --- | ---: | ---: | ---: | ---: |
| Train | 43 | 51 | 94 | 63 |
| Validation | 13 | 12 | 25 | 16 |
| Test for this comparison | 0 | 23 | 23 | 20 |
| Outside this run | 16 prior test | 4 excluded | 20 | — |

The test split was locked before fitting. It includes all five eligible new camera photos of single events, 15 digital events and three other notices. Each test event has one image. The digital selection includes explicit free and paid admission and an incomplete flyer. Similar PCRF layouts were kept in training. This deliberately chosen mix limits comparisons between sources. The original pilot test remains separate. The CSV records exact assignments.

## Model selection

We retrained the event and text classifiers with both OCR engines frozen. Validation selected C = 0.1 for Tesseract and 1 for RapidOCR. A third candidate combines them with a learned venue ranking model, spacing corrections and fallback date and time parsing. We revised the venue logic using validation results before freezing the final run. All three candidates were assessed on the same inputs.

| Calendar-ready predictions | Tesseract | RapidOCR | Combined |
| --- | ---: | ---: | ---: |
| [Validation](../runs/batch02/manifest.json) | 1/16 | 5/16 | 10/16 |
| [Five grouped folds within training](../runs/batch02/cv.json) | 4/63 | 11/63 | 14/63 |

Validation selected the combined model. The grouped diagnostic refits the models within each fold using the chosen settings. The drop between validation and test shows why 10/16 should not be presented as expected performance on unfamiliar flyers.

## Paired evaluation

Each row links to unedited predictions. Detection covers 23 images. Exact field counts and average token F1 cover the same 20 single events. Calendar readiness requires the correct date, start and venue together, with all three present. Exact field scoring credits correctly predicted missing values.

| Pipeline | Detection | Title | Date | Start | Venue | Ready | Title F1 | Venue F1 |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| [Pilot Tesseract](../runs/batch02/pilot_tess-test.json) | 19/23 | 0 | 11 | 14 | 3 | 1 | .352 | .290 |
| [Pilot RapidOCR](../runs/batch02/pilot_rapid-test.json) | 17/23 | 5 | 14 | 17 | 3 | 0 | .614 | .323 |
| [Retrained Tesseract](../runs/batch02/new_tess-test.json) | 15/23 | 0 | 11 | 14 | 1 | 0 | .237 | .206 |
| [Retrained RapidOCR](../runs/batch02/new_rapid-test.json) | 19/23 | 5 | 14 | 17 | 3 | 1 | .597 | .359 |
| [Combined](../runs/batch02/new_fusion-test.json) | 19/23 | 5 | 16 | 18 | 4 | 1 | .597 | .489 |

- **Paired result.** Compared with the pilot selection, RapidOCR, the combined model gained one calendar-ready result, lost none and shared 19 failures. The difference was +5 percentage points with a two-sided exact McNemar p-value of 1.00. Retrained RapidOCR versus retrained Tesseract gave the same counts. Neither comparison establishes a reliable improvement in readiness.
- **Printed details.** Two events omitted both start and venue. Both omissions were scored correctly by the combined model. Among the 18 with all three details, the model recovered 16 starts and 2 venues. It omitted 4 printed venues and returned 12 partial or incorrect ones. Readiness was 1/18 on these complete flyers and 1/20 overall.
- **Source.** On camera photos the combined model scored 4/5 dates, 4/5 starts, 1/5 venues and 0/5 ready. On digital events it scored 12/15 dates, 14/15 starts, 3/15 venues and 1/15 ready.
- **Detection.** The combined model accepted 19 single events, missed one and accepted all three out-of-scope notices. A high event probability cannot justify automatic calendar creation.
- **Admission.** All pipelines scored 18/20 by matching unspecified admission and missed both explicit labels. No pipeline recovered all five fields on any event.

## Recommended changes in order

1. Have a reviewer check provisional labels against originals without seeing predictions. Record corrections separately. Keep this run unchanged and distinguish equivalent spellings from missing building or room information in a supplementary audit.
2. Annotate venue, room, address and sponsor text on training images. Compare grouped training folds and validation on exact venue, retained room and readiness. IMG_2734 included an affiliation, IMG_2730 lost the room and IMG_2736 split “iSchool”. These are diagnostics only. Keep test examples out of model rules and training.
3. Require review when a flyer contains several sessions, a partial address or unclear admission. Show the source beside editable fields. Measure false positives and missed events alongside readiness before enabling any export.
