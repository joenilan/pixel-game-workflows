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

    def test_same_duration_different_take(self):
        first = self.fixture("first", 9005)
        body = self.fixture("body", 9000)
        three = self.fixture("three", 27005)
        data = bytearray(three.read_bytes())
        # Perturb only the right channel, including a frame past the chunk boundary.
        for frame in (2, 5 + 1, 5 + 9000 + 8193):
            data[len(data) - (27005 - frame) * 4 + 2] = 1
        three.write_bytes(data)
        self.assertNotIn("first_different_frame", measure(first, body, three))
        result = measure(first, body, three, compare_pcm=True)
        self.assertEqual(result["first_different_frame"], {
            "intro": 2, "first_body": 1, "standalone_vs_bodies": [1, 8193, None]})

    def test_exact_no_intro(self):
        body = self.fixture("body", 10)
        result = measure(body, body, self.fixture("three", 30), compare_pcm=True)
        self.assertEqual(result["first_different_frame"], {
            "intro": None, "first_body": None, "standalone_vs_bodies": [None] * 3})
