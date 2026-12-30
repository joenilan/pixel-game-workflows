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


def measure(first, body, three):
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
    return dict(sample_rate_hz=rate, channels=channels, pcm_bits=width * 8,
                intro_frames=intro, body_frames=b, loop_start_frame=intro,
                loop_end_frame_exclusive=n, loop_start_seconds=intro / rate,
                loop_end_seconds=n / rate)


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("first", type=Path, help="Intro + one body")
    parser.add_argument("body", type=Path, help="One body without intro")
    parser.add_argument("three", type=Path, help="Intro + three bodies")
    args = parser.parse_args()
    try:
        print(json.dumps(measure(args.first, args.body, args.three), indent=2))
    except (EOFError, OSError, ValueError, wave.Error) as exc:
        parser.error(str(exc) or "Incomplete WAV header")
