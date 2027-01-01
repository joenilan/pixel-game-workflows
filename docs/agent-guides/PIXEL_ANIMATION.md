# Pixel animation from pose to playback

Start with one action that has a clear contact. Try a courier setting a parcel down. A player should be able to tell when the weight leaves the hands, even in silhouette with the sound off.

For the character itself, start with [the pixel art guide](REAL_PIXEL_ART.md). For a puff of dust on landing, use [the effects guide](PIXEL_ART_VFX.md).

When improving an existing motion, start from its approved key poses. Compare the same event at the same scale and check the face, dominant colour areas and relative sizes of body parts. Fix the foot, hand or timing that actually fails. Preserve deliberate exaggeration and the original character design. See [revising an existing sprite](REAL_PIXEL_ART.md#revising-an-existing-sprite).

## 1. Block the change of weight

Draw the standing pose and the pose where the parcel touches the floor. Keep both on one untrimmed canvas. Mark the ground, the supporting foot, the parcel's bottom edge and each hand. Hide the clothing layers and check that the torso leans over the load and the knees take its weight.

Add only enough drawings to explain the movement. Try this first pass at normal speed.

| Start | Hold | Drawing | What to inspect |
| ---: | ---: | --- | --- |
| 0 ms | 100 ms | Brace | One foot steps forward. The parcel still rests in both hands. |
| 100 ms | 150 ms | Lower | Hips drop. Leave a sliver of daylight below the parcel. |
| 250 ms | 50 ms | Contact | Close the gap. Let the knees bend one pixel farther. |
| 300 ms | 100 ms | Release | Fingers open. The parcel stays on its mark. |
| 400 ms | 200 ms | Rise | Hands clear the parcel before the shoulders lift. |

Play once and stop at 600 ms. If the load feels weightless, try a longer release before drawing an extra frame. If the fingers slide through the box, check their anchors and layer order. Compare both versions with the original timing.

## 2. Test what the player actually sees

- **Silhouette.** Fill the body and parcel with one ink. Can a viewer tell which pose precedes contact? Open a gap between elbow and chest if they merge.
- **Facings.** Turn at 250 ms. The ground mark should stay under the same corner of the parcel. Check which hand disappears behind the box and which overlaps the top edge.
- **Clothing.** Try the largest sleeve and longest cloak. Hold the lower body still for one pass to isolate any flicker in the garment. Give the hem time to settle after the hips stop.
- **Crowd.** Place another actor one step in front. Keep the landing readable with shadows and particles disabled.
- **Interruption.** Cancel just before and just after contact. Decide who owns the visible parcel at the switch. In a network game, let confirmed game state decide where the item exists. Replaying a pose must never duplicate an item.

## 3. Carry the timing through export

In Aseprite, tag the drawings as one action. Give each cel's frame the hold above. Onion skinning helps line up the hands, but judge the weight at playback speed. Start with an untrimmed sheet and keep frames in order.

~~~sh
aseprite -b courier.aseprite --list-tags --format json-array --data courier.json --sheet courier.png
~~~

Inspect the exported frame durations and tag range in the JSON. Use an empty output directory. See the [Aseprite CLI reference](https://aseprite.org/docs/cli/) for batching and trim options.

For [Godot SpriteFrames](https://docs.godotengine.org/en/stable/classes/class_spriteframes.html#class-spriteframes-method-get-frame-duration), frame duration is relative. At playback speed 1 and 20 frames per second, use weights **2, 3, 1, 2, 4**. They total 12 ticks and play in 0.6 seconds. At another base rate, use `hold_ms × fps / 1000`. Set this action to play once. Test the imported resource with a stopwatch or a timestamp overlay.

If a render step advances from 230 to 280 ms, it crossed contact. Dispatch the presentation cue once when `previous_ms < 250 <= current_ms`. An equality check can skip the cue. Handle an initial cue at zero on entry and split a wrapped interval at the loop boundary. Decide separately whether scrubbing should play sound.

### Check a speed change during the lift

Repeat the courier test at 1.5×. The 250 ms contact now falls at about 166.7 ms of wall time and the action ends at 400 ms. If the parcel still lands at 250 ms, the cue probably runs on an independent timer. [Godot’s frame duration formula](https://docs.godotengine.org/en/stable/classes/class_spriteframes.html#class-spriteframes-method-get-frame-duration) accounts for playback speed.

Now play the first 100 ms at 1×, pause for 80 ms, then resume at 1.5×. The remaining 150 ms of clip time takes 100 ms, so contact should occur at **280 ms** on the wall clock. Log the clip time before and after each update. In forward playback, advance it by elapsed time times the speed for that interval, splitting updates at speed changes. Fire contact once on crossing 250 ms of clip time. Check that pausing on contact and resuming cannot fire it twice.

## 4. Diagnose a walk on the same character

Use a different test for locomotion. Mark each stance from first contact to toe-off, then advance the ground beneath the character. At 48 source pixels per second, 125 ms of stance covers 6 pixels. For a planted foot the local sole moves 6 pixels opposite the travel. Compare the first and last supported positions, allowing for pixel rounding.

| Symptom | First experiment |
| --- | --- |
| Boots skate only when sprinting | Compare actual distance travelled per cycle with stride length. Retest at half speed and against a wall. |
| Head bobs when turning in place | Overlay untrimmed canvases on one ground mark. Then turn trimming back on and check offsets. |
| Walk hitches every other step | Label left and right contacts in milliseconds. Check for a repeated first drawing at the loop end. |
| Weapon swaps hands | Put a single bright dot on the anatomical left glove and cycle all facings. Author an exception to mirroring. |
| Legs read at 4× but disappear at 1× | Change the gap between them or the value of the far leg. Test on the busiest floor. |

## Review request to copy

~~~text
Animate one action with a named contact and one interruption.
Keep the editable layers, a ground anchor and per-frame durations.
Show the silhouette, the normal outfit and the bulkiest outfit at game size.
Give me the contact time, total duration and one defect you fixed.
Check the imported playback against the source. Say what remains untested.
~~~
