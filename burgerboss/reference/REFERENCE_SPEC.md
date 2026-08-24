# Burger Boss — Enemy Redesign Reference Spec

The north star is the **Burger Boss arcade cabinet from the Bob's Burgers episode
"Bob Takes on Burgerboss" (S2)**. Enemies are foods/condiments. Each must be
**instantly recognizable at game size** and **clearly distinct** from every other enemy
in silhouette, color, and motion.

## Reference images on disk (you can Read these)
- `reference/show_ref_046.png` — magma/grill world. The **drumstick/ham boss** on a grill,
  plus a bright-red spiky disc on the right.
- `reference/show_ref_048.png` — chef mid-jump with a yellow **cheese wedge** pickup; dark-red
  cave, orange flame hazards, red lava pool. This is the exact art style + palette to match.
- `reference/crops/ref_drumstick_boss.png` — cropped drumstick: **rounded tan meat body,
  a white bone knuckle stub poking out of the narrow end, warm brown shading, a small face.**
  This is the CHICKEN-LEG identity (the boss is a giant chicken leg).
- `reference/crops/ref_chilli_disc.png` — the bright **RED** spiky disc. Confirms the world-4
  hot enemy reads RED, not orange.

## Art style (match show_ref_048)
Chunky NES pixels, bold 1px dark outline (silhouette pop), flat fills + one shadow ramp +
one highlight. Warm saturated colors. Readable against busy backgrounds. Sprites are authored
right-facing and flipped at draw time.

## Global rules
- **Minimum size:** every enemy sprite must be **at least as tall and as visually massive as the
  ketchup bottle** (the ketchup is the size floor). Target ketchup ≈ 12w×19h. Nothing may read
  smaller than it. The current pickle/chicken/chilli (8–9px tall) are far too small — grow them.
- **Distinct silhouette:** you must be able to tell all five apart as **black silhouettes**.
  Two bottles (ketchup/mustard) may share a bottle family but must differ in cap/label/proportion,
  not color alone.
- **Distinct motion:** each type moves and attacks differently (see per-enemy MOTION).

---

## 1. KETCHUP  (the size baseline; canon)
- **Identity:** classic squeeze **ketchup bottle**, bright tomato red.
- **Colors:** body red `#e23b2f`, shade `#a11f17`; cap + label off-white `#eef0f5`.
- **Silhouette:** narrow neck + **white cap** on top, sloped shoulders, straight-ish body,
  rounded base. A **white label band** across the middle. Optional tiny nozzle tip on the cap.
- **Instant cue:** RED bottle + white cap + white label. Add a small detail on the label
  (a tomato dot / drip) so it is unmistakably ketchup, not "a red bottle."
- **Distinct from mustard:** color (red vs yellow) AND give ketchup a rounded squeeze silhouette /
  white cap; mustard gets a pointed/dark cap and slimmer body.
- **Size target:** ≈ 12w × 19h (this is the floor everything else meets).
- **MOTION:** steady ground **patrol/roll**, turns at walls & ledges. hp1. The harmless baseline.

## 2. MUSTARD  (canon)
- **Identity:** yellow **mustard squeeze bottle**.
- **Colors:** body `#ffe14d`, shade `#d9a71a`; cap dark/brown `#7a4e0a`; chevron label `#7a4e0a`.
- **Silhouette:** bottle family but **distinct from ketchup** — slimmer & a touch taller, with a
  **pointed squeeze cap** (dark) and a zig-zag/chevron squeeze label. 
- **Instant cue:** YELLOW + pointed dark cap. Must not be "a yellow ketchup."
- **Size target:** ≈ 12w × 20h.
- **MOTION:** walks, then a telegraphed **squirt-hop** (squash windup → hop). hp3. Optional: spits a
  small mustard blob on landing (decide with critic). Clearly different cadence from ketchup's roll.

## 3. PICKLE  (canon — clear show reference)
- **Show appearance:** a **tall, upright green pickle/gherkin** standing on end. Rounded top and
  bottom (ovoid, taller than wide). **Bumpy warts** across the body, a lighter vertical highlight,
  and a **simple smiling face (two dot eyes + a smile)**. Friendly but a patroller.
- **Colors:** body `#7bc24a`, warts/shade `#2f6a24` & `#4f9d38`, highlight `#a8e06a`, face `#0d0a16`.
- **Silhouette:** vertical rounded capsule (like a fat cucumber on end), with a slightly nubbly
  outline from the warts. NOT a flat diamond (current version is wrong — reads as a leaf/gem).
- **Instant cue:** green vertical bumpy capsule + smiley face = pickle.
- **Distinct from chilli:** pickle is green, blunt/rounded both ends, upright; chilli is red,
  tapers to a point, has a stem.
- **Size target:** ≈ 12w × 19h.
- **MOTION:** distinctive springy **patrol**; per the brief it should read differently from a charger.
  Recommended: slow bumpy waddle patrol, and when the chef is level & ahead it does a telegraphed
  **charge** (crouch windup → quick straight rush → recover). Charge cadence must differ from
  chilli's short dash (longer windup, ground-hugging).

## 4. CHICKEN LEG  (canon — drumstick crop reference)
- **Show appearance (see ref_drumstick_boss):** a **drumstick** — a big rounded ball of
  **golden-tan meat** with a **white bone knuckle** stub sticking out of the narrow end, warm
  brown shading on the meat, a little face.
- **Colors:** meat `#e8b48a` / hi `#f6d6a6` / shade `#b06a2e`; crispy skin fleck `#c9903a`;
  bone `#f6e0b0` / `#eef0f5`.
- **Silhouette (small enemy):** rounded meaty body with a **clear white bone** poking up (a handle)
  ending in a rounded knuckle. Must NOT read as a pale featureless blob (current version fails).
- **Instant cue:** rounded golden meat + white bone knuckle = drumstick.
- **Size target:** ≈ 12w × 19h (bone included).
- **MOTION:** aggressive **hop-chase** — hops toward the chef in bursts (targets the player),
  higher/faster arc than the pickle. hp2. Telegraph the hop (crouch flash).

## 5. CHILLI  (canon — world 4 only; RED)
- **Show appearance:** a **bright RED chilli pepper** with a **green stem/cap** at the top and a
  hot flame highlight. Curved/tapered pepper body. (The magma-world red disc confirms RED.)
- **Colors:** body `#ef4432` / hi `#ff7a4a` / shade `#a11f17`; stem green `#4a9d3f` / `#7bc24a`;
  optional hot-yellow flicker `#ffd34d`.
- **Silhouette:** a plump top under the green stem tapering to a **point** at the bottom, with a
  slight curve. Angry face optional. Current version is ORANGE and reads as a carrot — must become
  RED with a clear green stem and a pepper taper.
- **Instant cue:** RED tapering pepper + green stem.
- **Size target:** ≈ 12w × 19h.
- **MOTION:** patrol → short **wind-up (shake)** → fast **dash**. hp3. World-4 aggressor. Keep the
  dash tight and quick (distinct from the pickle's longer charge).

---

## Invented enemies (keep working, lower priority)
- **FRY** (world 2): a bundle of golden fries; fast jittery skitter. Grow toward ketchup size.
- **EGG** (world 2/3): a fried egg (white + yolk); slow ooze. Grow toward ketchup size.

## Difficulty curve (piece 9)
World 1 teaches: ketchup (hp1 patrol) → mustard (hp3 hopper) → pickle (charger). Density, speed,
and mix ramp across 1-1→1-3, then per world. Validate with `BB.dev.analyze(i)` (solvability) and
`BB.dev.autoPlay(i)` (a bot playthrough: completion %, deaths, deathAt). Fair arcade ramp,
one-hit death. No unreachable ledges; no death-spike difficulty jumps.
