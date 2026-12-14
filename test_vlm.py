import io
import json
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch
from urllib.error import HTTPError

from PIL import Image

import vlm_zero_shot as vlm
import score_v2 as metrics


def sample():
    return dict(is_event=True, title="Festival", date=dict(year=None, month=12, day=10, weekday=None),
                date_is_relative=False, start_time="12:30", venue="Union", admission_description=None)


class Metrics(unittest.TestCase):
    def setUp(self):
        self.row = dict(title="Festival", date="2026-12-10", start_time="12:30",
                        location="Union", free="yes")

    def test_partial_date(self):
        result = vlm.convert(sample())
        self.assertEqual(result["prediction"]["date"], "none")
        marks = metrics.marks(self.row, result)
        self.assertFalse(marks["v1"]["date"])
        self.assertTrue(marks["v2"]["ready"])

    def test_two_digit_printed_year(self):
        result = vlm.convert(dict(sample(), date=dict(sample()["date"], year=26)))
        self.assertEqual(result["prediction"]["date"], "2026-12-10")
        self.assertEqual(result["printed_date"]["year"], 26)

    def test_wrong_year_and_title(self):
        pred = dict(self.row, date="2019-12-10")
        self.assertTrue(metrics.marks(self.row, dict(prediction=pred))["v2"]["ready"])
        pred.update(date=self.row["date"], title="wrong")
        marks = metrics.marks(self.row, dict(prediction=pred))
        self.assertTrue(marks["v1"]["ready"])
        self.assertFalse(marks["v2"]["ready"])

    def test_relative_and_missing(self):
        result = dict(prediction=self.row)
        marks = metrics.marks(self.row, result, relative=True)
        self.assertIsNone(marks["v2"]["date"])
        self.assertFalse(marks["v2"]["ready"])
        self.row["location"] = "none"
        marks = metrics.marks(self.row, result)
        self.assertTrue(marks["v2"]["all_core"])
        self.assertFalse(marks["v2"]["ready"])

    def test_invalid(self):
        for change in [dict(is_event=1), dict(date={}), dict(venue=7), dict(extra=""),
                       dict(start_time="24:01"), dict(date=dict(sample()["date"], month=13))]:
            with self.assertRaises(ValueError):
                vlm.convert(dict(sample(), **change))
        self.assertFalse(metrics.marks(self.row, dict(parse_failed=True))["v2"]["all_core"])

    def test_pairs(self):
        def flags(n):
            return {i: {"v2": {"ready": i < n}} for i in range(10)}
        self.assertEqual(metrics.paired(flags(6), flags(0)),
                         dict(vlm_only=6, ocr_only=0, n=10, p=.03125))
        self.assertEqual(metrics.paired(flags(0), flags(0))["p"], 1)
        with self.assertRaises(ValueError):
            metrics.paired(flags(1), {})

    def test_archives(self):
        rows = vlm.split("test")
        for file in metrics.ARCHIVE.glob("*-test.json"):
            results = metrics.evaluate(rows, vlm.load(file))
            self.assertEqual(len(results), 20)


class Runner(unittest.TestCase):
    def setUp(self):
        folder = tempfile.TemporaryDirectory()
        self.addCleanup(folder.cleanup)
        root = Path(folder.name)
        def rows(part):
            return [dict(file=part, kind="event", sha256=part)]
        for mock in (patch.object(vlm, "ROOT", root), patch.object(vlm, "split", rows),
                     patch.object(vlm, "key", str), patch.object(vlm, "decode",
                     return_value=(Image.new("RGB", (20,20)), None)),
                     patch.object(vlm.time, "sleep"), patch.dict(vlm.os.environ, VLM_API_KEY="")):
            mock.start()
            self.addCleanup(mock.stop)
        # No credential or network needed. Supply a nonempty inert sentinel only to the mocked transport.
        vlm.os.environ["VLM_API_KEY"] = "offline"
        self.transport = patch.object(vlm.request, "urlopen")
        self.http = self.transport.start()
        self.addCleanup(self.transport.stop)

    def reply(self, text):
        return io.BytesIO(json.dumps(dict(choices=[dict(message=dict(content=text))],
                            usage=dict(prompt_tokens=100, completion_tokens=40))).encode())

    def test_sequence_and_cache(self):
        self.http.side_effect = [TimeoutError(), TimeoutError(), self.reply(json.dumps(sample())),
                                 self.reply(json.dumps(sample()))]
        with self.assertRaises(SystemExit):
            vlm.run("test")
        vlm.run("val")
        with self.assertRaises(SystemExit):
            vlm.run("test")
        vlm.run("freeze")
        vlm.run("test")
        vlm.run("test")
        self.assertEqual(self.http.call_count, 4)
        meta = vlm.load(vlm.ROOT / "run_metadata.json")
        self.assertGreater(meta["approx_usd"], 0)
        self.assertNotIn("offline", json.dumps(meta))
        with patch.object(vlm, "CONFIG", {}), self.assertRaises(SystemExit):
            vlm.run("test")

    def test_malformed_cached(self):
        self.http.return_value = self.reply("{")
        for _ in range(2):
            with self.assertRaises(SystemExit):
                vlm.run("val")
        self.assertEqual(self.http.call_count, 1)
        self.assertTrue(vlm.load(vlm.ROOT / "run_metadata.json")["failures"])

    def test_auth_failure(self):
        self.http.side_effect = HTTPError("",401,"",{},None)
        with self.assertRaises(SystemExit):
            vlm.run("val")
        self.assertEqual(self.http.call_count, 1)
