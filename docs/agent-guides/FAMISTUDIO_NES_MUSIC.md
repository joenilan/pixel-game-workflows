# Composing Looping NES Game Music with FamiStudio

A hands-on workflow for an original score, a one-time introduction and a repeatable body. Start with your own project. The [WAV loop checker](../../kits/loop-check/) works without an editor plug-in.

# What this workflow produces

A coherent game soundtrack needs a musical plan, editable scores, dependable loops and a playback policy. FamiStudio supplies the NES instruments, score editor and renderer. The composition decisions still have to be made: what the player should feel, which musical idea carries that feeling, when it changes, and how it comes back.

Keep four deliverables for each piece: the musical brief and score data; a native `.fms` project; a lossless reference render; and game-ready audio with exact intro, loop and section markers. Listening approval is a separate decision from a technically valid export.

A web or native game can play the rendered files through its existing audio engine. Shipping the FamiStudio editor or a live synthesizer inside the game is unnecessary for this approach.

# Compose a coherent game soundtrack

## Start with the player and scene

Write a short brief before writing notes. Specify the scene, emotional role, energy, typical session length, things that must remain audible, and how the music enters and exits. “NES fantasy music” describes a palette; “curious exploration with a confident return and room for tool sounds” gives the composer a job.

Choose a small shared instrument family for the game, then give each theme its own rhythm, register and harmonic movement. Shared timbre makes tracks belong together. Reusing the exact melody with different drums gives a treatment variation, not a new composition.

## Write a motif and an answer

Begin with a recognizable one- or two-bar cell. Give it a rhythm that survives changes of pitch. Answer it with a related phrase that moves somewhere else or leaves a breath. Decide where the four- or eight-bar phrase should settle before filling every subdivision.

Try one bar of 4/4 on a sixteenth-note grid. Reserve the last two cells for a breath. Clap the rhythm, then sing an answer that comes in later. When you enter the music, count the rests along with the notes. The bar needs 16 grid units across each channel, including silence.

Useful transformations include moving a motif to a related chord, changing its final two notes, extending a held note, shifting the entrance, answering in a lower register, or leaving the first half of the bar empty. Change one or two features at a time so the listener can still recognize the idea.

## Make the arrangement breathe

Plan the harmonic support and bass before adding decorative notes. Aim important melody landings at notes that belong to the supporting harmony; use passing tones and suspensions deliberately. A constant arpeggio on top of a constantly active melody can become tiring even when every note is technically in key.

Variation should also happen below the melody. Drop the hats, hold the bass, replace repeated accompaniment with a single answering note, or let the second pulse lead while the first rests. A solo is an exposed voice with supporting space, not just extra notes added to an already full mix.

When an exploration cue feels too jaunty, compare a version with longer bass notes against one with fewer high attacks. Match their loudness and walk the same stretch of map. Listen for the version that still leaves room for footsteps and tool sounds.

# Build NES instruments and percussion

For this exercise, the channel budget is two pulse voices, triangle bass and noise percussion. DPCM is left unused. Keeping a clear job for each channel helps prevent the arrangement from becoming crowded.

| Channel | Main job | Variation to try |
| --- | --- | --- |
| Pulse 1 | Recognizable lead | Longer notes, rests, lower answer, restrained solo |
| Pulse 2 | Harmony or counter-melody | Sparse chord tones, rhythmic support, temporary lead |
| Triangle | Bass and harmonic foundation | Held roots, root and fifth, moving approach notes |
| Noise | Native percussion | Low thumps, dry snare and quiet hats with changing density |
| DPCM | Unused here | Add samples only when the project deliberately needs them |

FamiStudio instruments can change volume, pitch, duty cycle and arpeggio behavior through envelopes. Their loops and releases shape a note over time. These controls are useful for softening the attack and making note endings less abrupt. [FamiStudio instrument editing](https://famistudio.org/doc/instruments/)

For a warmer lead, try this envelope in a scratch project.

```text
Instrument Name="Warm Lead"
    Envelope Type="Volume" Length="12" Values="0,1,2,3,4,5,5,5,4,3,1,0" Loop="7" Release="8"
    Envelope Type="DutyCycle" Length="1" Values="2"
```

Treat this as a reproducible starting sound, not a universal preset. Note volume, register and the surrounding instruments still change the perceived sharpness. The quiet inner voice uses a different duty setting and a lower level so that it can answer the lead without competing with it.

The noise-channel drums are authored notes with distinct envelopes and noise pitches. Low Thump decays over roughly a dozen envelope steps; Dry Snare decays more quickly; Quiet Hat is very short. They are not sampled acoustic drums. A noise-only render verifies that percussion actually exists in the score.

A thinner battle arrangement can still sound just as loud. Try shortening bass and harmony sustains and listen to the transition again. Triangle dynamics here use rests and note lengths rather than expecting pulse-style volume changes to do the job.

Do not place competing noise notes on top of each other and assume they become separate drum voices. Arrange the hits within the channel’s limits. For a quieter break, remove hits and simplify the bass as well as reducing note volume.

# Author the scores in FamiStudio

## Work in the graphical editor

Create a project, choose the intended audio configuration and tempo mode, make the instruments, then build short patterns in the piano roll. Arrange those patterns in the sequencer. FamiStudio’s project explorer, sequencer and piano roll separate instrument/song management, overall order, and note editing. [FamiStudio basics](https://famistudio.org/doc/basics/)

For this exercise, one pattern represents one 4/4 bar with 16 subdivisions. That is an authoring convention, not a requirement of the application. FamiStudio tempo mode uses frame-based timing and can use grooves for tempos that do not fit an integer frame count per subdivision. [FamiStudio song and tempo settings](https://famistudio.org/doc/song/)

Be careful with pattern instances: editing a linked instance changes the shared pattern. Make an independent copy when a returning phrase needs a different ending or accompaniment. [FamiStudio pattern editing](https://famistudio.org/doc/sequencer/)

## Use scripted score authoring when it helps

One approach expresses melodies as pitch/duration lists, harmony as per-bar chord data, and arrangements as per-channel note events. A script validates bar lengths, creates instrument and song declarations, and writes FamiStudio text.

The script does not decide that every random in-key note is musically acceptable. The useful input is the deliberately chosen motif, phrase shape, harmonic route, section form and channel arrangement. Deterministic generation then makes that work repeatable.

For a scripted workflow, export a tiny original project to FamiStudio text first. Use that file to check the syntax for the version you have installed. Open the generated text in FamiStudio, save a separate native project and reload it. Render both through the same FamiStudio version and compare their timing and audio. Preserve the original project until the round trip is verified.

# Arrange intros, loops, solos and transitions

## Give the piece a form

A useful starting structure is a short once-only intro, a main theme, a contrasting answer or B section, a thinner break or solo, a varied return and a turnaround. Those labels describe musical roles. They need not all have the same length.

An exploration piece can move from curiosity into confidence. A dungeon can use space and unanswered motifs. A battle theme can hold a clear rhythmic drive while briefly changing the lead and accompaniment. A verse/chorus pop-song template is not compulsory for game music.

The return should feel familiar without being a literal copy of everything that came before it. Alter the last phrase, add one counter-line, restore percussion in stages, or change the bass movement.

## Keep the intro outside the repeating body

Set the native loop point at the first bar of the repeating body. The timeline is:

```mermaid
flowchart LR
    I[Intro once] --> A[Main theme]
    A --> B[Contrast]
    B --> S[Break or solo]
    S --> R[Varied return]
    R --> T[Turnaround]
    T --> A
```

FamiStudio lets the loop point be placed in the sequencer header, including with L plus click. Check playback from that point as well as from the beginning. [FamiStudio loop-point editing](https://famistudio.org/doc/sequencer/)

The end must make harmonic and rhythmic sense when it returns to the body’s first bar. A tiny waveform fade can reduce a click; it cannot repair a bad chord change, a missing beat or a repeated introductory flourish.

## Separate three kinds of change

**Variation inside a track** comes from the score: sections, solos, density, harmony and return phrases.

**A transition between tracks** needs an outgoing exit and an incoming entrance that work together. For related keys, a held common tone or a short cadence can help. Different tempos often need a clear handoff rather than a long overlap of two drum patterns.

**Dynamic playback** is the game’s policy for choosing and interrupting music. It needs rules for scene entry, combat priority, how long a transition may wait, cancellation when the player moves again, and whether a returning scene resumes or restarts.

Try a short recorded transition before building a runtime scheduler. Compare a downbeat handoff with a short fade. Then test what happens if the player leaves combat again during the handoff.

# Export and validate the music

Export a lossless reference before making compressed game files. FamiStudio supports repeat-count and duration exports, separate channels, and a separate intro export. The separate intro is particularly useful for measuring exactly where the native repeating body begins. [FamiStudio export options](https://famistudio.org/doc/export/)

Use one sample rate throughout validation. The worked example uses 48 kHz. Keep chip timing frames distinct from audio sample frames. An NTSC timing estimate is useful for checking a score, but the actual exported sample counts own the final markers.

Record:

- Sample rate and channel count.

- Intro sample frames and duration.

- Body sample frames and duration.

- Full first-pass duration.

- Loop start and end in samples, with seconds derived from those values.

- Section names and measured boundaries.

- Source/render hashes, tool version and processing filters.

Check that a three-loop export contains one intro plus three bodies. Do not multiply the entire intro-plus-body file by three. Compare text and native-project exports, and keep a body-only render as another reference.

Inspect peak level, loudness and clipping. Choose the audition level while listening beside gameplay effects. Do not normalize every section separately, because doing so can erase intentional dynamic contrast.

Check the boundary from the last sample of the body to the sample at loop start. For a file containing an intro, comparing the end to sample zero checks the wrong join. Decode the OGG and repeat the test on the decoded audio. A small discontinuity measurement is useful evidence, but listen through several loops for rhythm, phrase and texture changes too.

A few milliseconds of edge shaping may help a hard discontinuity. A long fade at every repetition can make the loop breathe unnaturally. If a sustained instrument state changes after the first native pass, compare later passes before declaring the first render a perfect loop.

Use WAV for reference, OGG for these browser auditions, and MP3 for easy sharing. A sharing MP3 is not the authoritative loop master.

# Integrate music into a game audio system

Keep one audio owner for loading, volume, playback and disposal. Track the file version, sample rate and loop bounds together. Recheck the markers whenever a render changes.

## Worked example with a half-second intro

Export the same song three ways. Choose a repeat count per export and keep the rate fixed. For the middle export, enable **Separate intro file** and use the body file. Rename your copies to match this example. See [FamiStudio export options](https://famistudio.org/doc/export/).

| File | Contents | Example at 48,000 Hz |
| --- | --- | ---: |
| `first.wav` | Intro and one body | 120,000 sample frames |
| `body.wav` | Body only | 96,000 sample frames |
| `three.wav` | Intro and three bodies | 312,000 sample frames |

The intro occupies 120,000 − 96,000 = 24,000 frames. The third file should contain 24,000 + 3 × 96,000 frames. A stereo frame holds both channels. Counting each channel separately would double the apparent duration.

From the repository root run this with your own three WAV files.

~~~sh
python3 kits/loop-check/check_loop.py first.wav body.wav three.wav
~~~

For a second check, append `--compare-pcm`. The [loop checker](../../kits/loop-check/README.md) can locate a mismatched take even when all the durations agree. Use the same mix, channel layout and export settings. [FamiStudio’s export options](https://famistudio.org/doc/export/) include separate intro output and a loop count.

If the first body matches but subsequent passes diverge, listen around the first differing frame. Check for a sustained note or echo crossing the wrap. A continuous render can carry that sound into the next pass while a player repeating a fixed buffer cannot. Compare both behaviours before trimming. Exact repetition alone says nothing about how musical the transition feels.

For these numbers the first file plays from zero, reaches the body at 0.5 s and wraps at 2.5 s. In [Web Audio](https://www.w3.org/TR/webaudio-1.0/#looping), the loop end is exclusive. Use the measured seconds for the decoded buffer and check its actual duration. This example assumes a ready AudioContext, a decoded first-pass buffer and a mixer gain node.

~~~js
const source = context.createBufferSource()
source.buffer = firstPassBuffer
source.loop = true
source.loopStart = markers.loop_start_seconds
source.loopEnd = markers.loop_end_seconds
source.connect(musicGain)
source.start()
~~~

Keep the source handle so the game can stop it. Create a fresh source on replay. Check the first wrap, the second wrap, rapid scene changes, mute, backgrounding and a stop during loading. Guard against an old load callback restarting music after the scene has changed.

If the target engine expects a loop length, supply end minus start. Here that is 2 s. If it expects milliseconds, supply 2,000 ms for the length. Check the runtime API's units before converting.

# Adapt the workflow to another pixel game

Start with one scene, not an entire soundtrack. Write its brief, choose the channel palette and compose a small motif with an answer. Build a complete intro/body/return form, render it, then listen while playing the scene for several minutes.

A practical first pass is:

1. Choose a scene role and energy range.

2. Decide the form and roughly how long each section should last.

3. Write a short motif, harmonic support and bass.

4. Add one contrasting phrase and one thinner passage.

5. Make a recognizably changed return.

6. Compose the turnaround into the loop start.

7. Add restrained percussion with at least one density change.

8. Export, measure, audition in context and revise.

9. Integrate only after the composition and playback behavior are both accepted.

Use this brief with another composer or coding agent:

```text
Compose an original NES-style theme for [scene].
Player feeling: [emotion and energy].
Palette: [pulse leads, triangle bass, noise percussion].
Motif: [rhythmic or contour idea].
Form: [intro bars] + [named loop sections and bar counts].
Contrast: [where the arrangement thins and which voice leads].
Return: [what changes when the main theme returns].
Loop: intro plays once; final body bar leads to the first body bar.
Transitions: [normal exit and urgent interruption needs].
Deliver: editable native project, score source, WAV, compressed audition,
exact sample-based markers, reproducible commands and validation notes.
Use original notes; do not transplant a reference game's melody.
```

“Pixel style” does not require NES limitations. If the other game needs richer pads, sampled percussion or a wider orchestra, keep the same composition and validation discipline while choosing a different palette or tool. The coherent part is the musical design, not the bit-depth label.

For an AI-assisted workflow, review the motif and form before requesting many finished pieces. Ask for one focused revision at a time and compare it at matched loudness. Owner feedback such as “too piercing,” “too busy,” or “too direct” should become an explicit instrument or arrangement change.

# Reproducible commands and source files

## Tool roles

Use FamiStudio to edit and render. The editor is sufficient for the three WAV exports above. For automation, record the FamiStudio version, platform and command line beside the project. The checker uses only Python's standard library. FFmpeg and FFprobe are optional for encoding and inspecting the results.

FamiStudio’s command-line shape is input, command, output and options. Inspect the installed version’s help before relying on flags. [FamiStudio command-line reference](https://famistudio.org/doc/cmdline/)

For a single-song project, run this in an empty work folder with your own `theme.fms` and the FamiStudio executable on PATH. Replace the executable name for your platform. Check the installed help for repeat-count and split-intro options, or use the editor for those exports.

~~~sh
FamiStudio -help
FamiStudio theme.fms wav-export review.wav -wav-export-rate:48000
~~~

A typical game-file encode and inspection sequence is:

```bash
ffmpeg -i mastered.wav -c:a libvorbis -q:a 5 audition.ogg
ffprobe -v error -show_entries stream=sample_rate,channels,duration -of json audition.ogg
ffmpeg -i mastered.wav -af loudnorm=print_format=json -f null -
ffmpeg -i audition.ogg -f f32le decoded.f32
```

The loudness command measures the supplied render for inspection; apply a deliberate mastering process separately. Preserve the exact filters and gain used for each final output.

# Troubleshooting and listening review

| Symptom | Check and revise |
| --- | --- |
| Sounds jaunty or clown-like | Try less constant root/fifth bouncing, fewer bright arpeggios, a steadier bass and longer melodic phrases |
| Lead is piercing | Revisit register, attack envelope, duty setting and note level before lowering the whole mix |
| Every section feels the same | Change accompaniment and drum density; create a real rest or exposed voice |
| Lo-fi is merely the NES tune with drums | Decide whether a new arrangement is needed; the genre label alone does not create contrast |
| Percussion is missing | Solo/render Noise, inspect note events and compare drum-to-mix level |
| Intro repeats forever | Verify the native loop point and runtime body bounds exclude the opening |
| Correct file loops with a click | Inspect the body-end/body-start samples after decoding the actual shipping codec |
| Boundary has no click but feels wrong | Check harmony, bass approach, beat count and phrase resolution |
| Text and native renders differ | Verify tool version, parser conversion, project mixer settings and export options |
| Music returns after Stop | Cancel or guard stale load/end callbacks and release the previous playback owner |
| Transition sounds like two songs fighting | Shorten the overlap or compose an exit/entry that does not overlap incompatible beats |
| Track sounds fine alone but tiring in game | Listen at game volume beside repeated effects, dialogue and real play for longer than one loop |

Technical acceptance should include exact timing, native/text conversion, compressed decoding, repeated loops, stop/replace/mute and interruption behavior. Musical acceptance should include the owner hearing the complete form, the solo or break, the turnaround, and at least two repetitions in context.

Archive rejected drafts rather than leaving them mixed with the current candidate. Preserve authored source projects until there is an explicit retention decision; disposable render probes are different from the composition masters.

# References

Use the official documentation for editor controls and interchange formats.

- [Project concepts and basic editor controls](https://famistudio.org/doc/basics/)

- [Patterns, linked instances and loop points](https://famistudio.org/doc/sequencer/)

- [Instrument envelopes and editing](https://famistudio.org/doc/instruments/)

- [Song properties and tempo modes](https://famistudio.org/doc/song/)

- [Audio export and separate-intro options](https://famistudio.org/doc/export/)

- [Command-line invocation](https://famistudio.org/doc/cmdline/)

Pin the working tool versions and retain their provenance when reproducing the automated path. Keep third-party tool notices with any tools that are redistributed. The source kit contains original score/workflow material; install the official toolchain separately.
