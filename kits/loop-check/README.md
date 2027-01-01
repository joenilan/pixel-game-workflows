# Check a music loop in sample frames

Use Python 3.9+ and uncompressed integer PCM WAV files. The checker reads WAV headers and checks that each last frame is present. It never plays or rewrites audio. See the [FamiStudio workflow](../../docs/agent-guides/FAMISTUDIO_NES_MUSIC.md) for composition and listening checks.

From the same project at the same sample rate, export the intro plus one body, one body by itself (use separate intro), and the intro plus three bodies. From this folder run

~~~sh
python3 check_loop.py first.wav body.wav three.wav
~~~

The JSON markers apply to **first.wav**. The loop starts at the first frame after the intro and ends just past the last frame. Use the seconds fields for Web Audio. Keep the integer frame positions for editing. Stereo still counts as one frame per instant.

A mismatch exits with status 2. Check your loop point, export counts, separate intro file selection and format before trimming anything. Timing can also differ if a groove or instrument carries state across repetitions. Matching lengths cannot tell you whether the three files contain the same piece, whether the intro actually played once or whether the seam clicks. Listen across two wraps in the target player.

Run the silent fixture tests with `python3 -m unittest -v`.

## When lengths match but the takes sound different

Run `python3 check_loop.py first.wav body.wav three.wav --compare-pcm`. This optional check reads the PCM in chunks and adds `first_different_frame` to the JSON. Each index starts at zero within its segment. A difference in either stereo channel counts. A `null` means exact agreement, including the empty intro case.

- `intro` compares the intros of the first and three-pass exports.
- `first_body` compares the first body of those same two exports.
- `standalone_vs_bodies` compares the separate body with each successive pass in the long export.

For example, at 48 kHz a result of `[null, 2400, 2400]` puts the first difference 50 ms into each repeat. To find it in the full file on pass two, seek to `intro_frames + body_frames + 2400`.

PCM differences are diagnostic and leave the exit status at zero when the timing checks pass. A single bit of dither can cause a difference. Listen before changing a loop, especially when an instrument carries state across repeats.
