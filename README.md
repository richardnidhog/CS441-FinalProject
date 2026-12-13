# FlyerSnap

FlyerSnap reads a campus event flyer and proposes five calendar fields — title, date, start time, venue and admission status. This CS 441 proof of concept compares Tesseract and RapidOCR with logistic regression for event detection and text classification. Date, time and admission use parsing rules.

**Review every prediction.** Venue extraction is the main limitation. The command-line program returns a candidate record for review. Calendar export is future work.

## Start here

- [Implementation plan](Doc/FlyerSnap-Implementation-Plan.md) covers the research question, evaluation protocol and priorities.
- [Technical handover and progress log](Doc/FlyerSnap-Technical-Handover.md) covers setup, model training, dataset expansion and experiment history.
- [Pilot results](runs/pilot/test.json) and [validation trials](runs/pilot/manifest.json) provide the underlying counts and settings.

## Run the tests

From the repository root on Windows with Python 3.12, run these PowerShell commands. The unit tests use the included annotations and require no flyer images or trained models.

```powershell
python -m venv .venv
$py = ".\.venv\Scripts\python.exe"
& $py -m pip install -r requirements.txt
& $py -m unittest -v
```

## Pilot evidence

The 72 images cover 67 groups. The split contains 43 training, 13 validation and 16 pilot test images. Eight test images depict single events, covering seven distinct events. A calendar-ready prediction requires a correct date, start time and location together.

| Pilot measure | RapidOCR pipeline | Tesseract pipeline |
| --- | ---: | ---: |
| Correct event classification | 15/16 | 13/16 |
| Date exact match | 8/8 | 6/8 |
| Start time exact match | 7/8 | 6/8 |
| Location exact match | 0/8 | 1/8 |
| Calendar-ready | 0/8 | 1/8 |

These provisional, AI-assisted labels still need independent review. The pilot gives no clear evidence of a better pipeline. A separate final evaluation is pending.

## Reproduce training and inference

The repository includes the [working annotations](annotations.csv), [source register](batch01-sources.csv), frozen pilot source and prediction reports. Original images, trained joblib files, local OCR caches, course PDFs and independent evaluation data stay outside Git.

Git exclusions are local to each checkout. Before adding data to a new clone, add `Data/`, `FinalEvaluation/`, `work/`, `.venv/`, `__pycache__/`, `*.joblib`, `Doc/*.pdf` and `.env*` to `.git/info/exclude`, one entry per line. Review staged files before pushing.

To train, obtain the original images from the project team and restore them at the paths in `annotations.csv`. Follow [the clean setup instructions](Doc/FlyerSnap-Technical-Handover.md#rebuild-on-a-clean-machine) for the English OCR data, image inventory and both OCR caches. Then choose a new run directory.

```powershell
& $py experiment.py fit runs/local01
& $py crosscheck.py runs/local01
& $py predict.py Data/batch01/team_photos/IMG_2689.HEIC --run runs/local01
```

The historical paths in `runs/pilot` predate the Batch 01 reorganisation. Use the source register to map them to the working paths. Keep that snapshot unchanged when adding new experiments.
