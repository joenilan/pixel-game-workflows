import tempfile
import unittest
import wave
from pathlib import Path

from check_loop import measure


class LoopTest(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)

    def fixture(self, name, frames, rate=48000):
        path = self.root / name
        with wave.open(str(path), "wb") as out:
            out.setparams((2, 2, rate, 0, "NONE", "PCM"))
            out.writeframes(bytes(frames * 4))
        return path

    def test_stereo_frames(self):
        result = measure(self.fixture("first", 120000), self.fixture("body", 96000),
                         self.fixture("three", 312000))
        self.assertEqual(result["loop_start_seconds"], 0.5)
        self.assertEqual(result["loop_end_seconds"], 2.5)
        self.assertEqual(result["loop_end_frame_exclusive"], 120000)

    def test_no_intro(self):
        body = self.fixture("body", 100)
        self.assertEqual(measure(body, body, self.fixture("three", 300))["intro_frames"], 0)

    def test_repeated_intro(self):
        with self.assertRaisesRegex(ValueError, "Expected 310"):
            measure(self.fixture("first", 110), self.fixture("body", 100), self.fixture("three", 330))

    def test_mismatched_format(self):
        with self.assertRaisesRegex(ValueError, "same sample rate"):
            measure(self.fixture("first", 110), self.fixture("body", 100, 44100), self.fixture("three", 310))

    def test_truncated(self):
        body = self.fixture("body", 100)
        body.write_bytes(body.read_bytes()[:-1])
        with self.assertRaisesRegex(ValueError, "truncated"):
            measure(body, body, self.fixture("three", 300))
