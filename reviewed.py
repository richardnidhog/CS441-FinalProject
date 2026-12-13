"""Apply the approved decisions without rewriting the historical experiments."""
from datetime import date
import json
from pathlib import Path

from dataset import check, read_csv


def apply_reviews(rows, reviews=None):
    if reviews is None:
        reviews = json.loads(Path("event_reviews.json").read_text(encoding="utf8"))
    pending = {item["sha256"]: item for item in reviews}
    if len(pending) != len(reviews):
        raise ValueError("Duplicate review")
    result = []
    for original in rows:
        row = original.copy()
        item = pending.pop(row["sha256"], None)
        if item is not None:
            if row["file"] != item["file"] or row["split"] != "train":
                raise ValueError("Review outside approved training data")
            if "end_date" in item and date.fromisoformat(item["end_date"]) < date.fromisoformat(item["date"]):
                raise ValueError("Reversed event dates")
            # The canonical event retains its external dates. The image target
            # only includes evidence available from the poster and capture date.
            row.update({k: item[k] for k in ("kind", "title", "location", "start_time", "note")})
            row.update(date=item["poster_date"], review="verified", event_details=item)
        result.append(row)
    if pending:
        raise ValueError("Missing reviewed image or original hash changed")
    check([r for r in result if r["split"] != "exclude"])
    return result


def development():
    return [r for r in apply_reviews(read_csv("annotations.csv") + read_csv("batch02.csv"))
            if r["split"] in ("train", "val")]


def focus(row, boxes):
    bounds = row.get("event_details", {}).get("training_y_range")
    if not bounds:
        return boxes
    # Filter both OCR streams using normalized coordinates of the annotated post.
    low, high = bounds
    return [b for b in boxes if low <= b["y"] + b["h"] / 2 < high]
