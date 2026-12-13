"""Predict one local image from a trusted run directory."""
import argparse
from io import BytesIO
import json
from pathlib import Path
from PIL import Image
import joblib
import prepare
import tess
from extractor import predict


def run(path, folder, capture=None):
    manifest = json.loads((folder/"manifest.json").read_text(encoding="utf8"))
    backend = manifest["winner"]
    model = folder/(backend+".joblib")
    if prepare.key(model)!=manifest["models"][backend]["sha256"]:
        raise ValueError("Model checksum mismatch")
    im, date = prepare.decode(path)
    buf = BytesIO()
    im.save(buf, format="JPEG", quality=92, exif=b"")
    image = Image.open(buf).convert("RGB")
    pair={}
    scope = {}
    if backend in ("rapid","fusion"):
        from rapidocr_onnxruntime import RapidOCR
        pair["rapid"] = prepare.ocr(image,RapidOCR(intra_op_num_threads=4,inter_op_num_threads=1))
    if backend in ("tess","fusion"):
        with tess.engine() as api:
            pair["tess"] = tess.ocr(image,api)
    if backend=="fusion":
        from refine import refined_predict
        fitted = joblib.load(model)
        if "event_classifier" in fitted:
            from event_scope import classify
            fields, probability, scope = classify(fitted,pair,capture or date)
            if "title_mode" in fitted:
                from headings import extract
                fields = extract(fitted, pair, fields)
        elif "roles" in fitted:
            from venue import venue_predict
            fields, probability = venue_predict(fitted,pair,capture or date)
        else:
            fields, probability = refined_predict(fitted,pair,capture or date)
    else:
        fields, probability = predict(joblib.load(model),pair[backend],capture or date)
    return {"fields":fields,"event_probability":probability,"review_required":True,
            "capture":capture or date, **scope}


if __name__=="__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("image",type=Path)
    parser.add_argument("--run",type=Path,default=Path("runs/pilot"))
    parser.add_argument("--capture",help="Override EXIF with YYYY-MM-DD")
    args = parser.parse_args()
    print(json.dumps(run(args.image,args.run,args.capture),indent=2))
