"""Measure PCM WAV loop boundaries from matching FamiStudio exports. No audio output."""
import argparse
import json
import wave
from pathlib import Path


def inspect(path):
    with wave.open(str(path), "rb") as wav:
        frames = wav.getnframes()
        if not frames:
            raise ValueError(f"{path} is empty")
        wav.setpos(frames - 1)
        if len(wav.readframes(1)) != wav.getnchannels() * wav.getsampwidth():
            raise ValueError(f"{path} has a truncated data chunk")
        return (wav.getframerate(), wav.getnchannels(), wav.getsampwidth()), frames


def first_difference(reference, actual, length, stride):
    """Both streams start at the intended segment. Return a zero-based frame index."""
    for offset in range(0, length, 8192):
        count = min(8192, length - offset)
        a, b = reference.readframes(count), actual.readframes(count)
        if len(a) != count * stride or len(b) != count * stride:
            raise ValueError("Incomplete PCM segment")
        if a != b:
            return offset + next(i for i in range(len(a)) if a[i] != b[i]) // stride
    return None


def compare_exports(first, body, three, intro, length, stride):
    with wave.open(str(first), "rb") as once, wave.open(str(body), "rb") as loop, \
            wave.open(str(three), "rb") as full:
        intro_diff = first_difference(once, full, intro, stride)
        first_diff = first_difference(once, full, length, stride)
        full.setpos(intro)
        differences = []
        for _ in range(3):
            loop.rewind()
            differences.append(first_difference(loop, full, length, stride))
            # A mismatch can return before consuming the rest of the body.
            full.setpos(intro + len(differences) * length)
    return dict(intro=intro_diff, first_body=first_diff, standalone_vs_bodies=differences)


def measure(first, body, three, *, compare_pcm=False):
    fmt, n = inspect(first)
    body_fmt, b = inspect(body)
    three_fmt, t = inspect(three)
    if fmt != body_fmt or fmt != three_fmt:
        raise ValueError("Use the same sample rate, channels and PCM bit depth for all exports")
    intro = n - b
    if intro < 0:
        raise ValueError("The body is longer than the first pass")
    if t != intro + 3 * b:
        raise ValueError(f"Expected {intro + 3 * b} sample frames for intro + 3 bodies, got {t}")
    rate, channels, width = fmt
    result = dict(sample_rate_hz=rate, channels=channels, pcm_bits=width * 8,
                intro_frames=intro, body_frames=b, loop_start_frame=intro,
                loop_end_frame_exclusive=n, loop_start_seconds=intro / rate,
                loop_end_seconds=n / rate)
    if compare_pcm:
        result["first_different_frame"] = compare_exports(
            first, body, three, intro, b, channels * width)
    return result


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("first", type=Path, help="Intro + one body")
    parser.add_argument("body", type=Path, help="One body without intro")
    parser.add_argument("three", type=Path, help="Intro + three bodies")
    parser.add_argument("--compare-pcm", action="store_true",
                        help="Report the first differing sample frame per segment without failing on differences")
    args = parser.parse_args()
    try:
        print(json.dumps(measure(args.first, args.body, args.three, compare_pcm=args.compare_pcm), indent=2))
    except (EOFError, OSError, ValueError, wave.Error) as exc:
        parser.error(str(exc) or "Incomplete WAV header")
