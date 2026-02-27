# @tb.p/jiggle

A CLI mouse jiggler with natural movement, manual-movement detection, configurable intervals and distance, and day-based scheduling with fuzzy start/end windows.

## Installation

```bash
npm install -g @tb.p/jiggle
```

Or run without installing:

```bash
npx @tb.p/jiggle [options]
```

## Usage

```
jiggle [options]
```

### Options

| Flag | Description | Default |
|------|-------------|---------|
| `-i, --interval <ms>` | Time between moves. Single value for fixed, `min,max` for random range | `100,500` |
| `-d, --distance <min,max>` | Distance per move in pixels. Single value or range | `1,100` |
| `-s, --schedule <spec>` | Limit activity to a time window on a given day. Repeatable | — |
| `-t, --timer <duration>` | Auto-stop after a duration (`HH`, `HH:MM`, `HH:MM:SS`, `HH:MM:SS:mmm`) | — |
| `-v, --verbose` | Log each move direction and schedule transitions | — |

## Examples

**Run continuously with defaults (100–500ms interval, 1–100px distance):**
```bash
jiggle
```

**Fixed 200ms interval, small movements:**
```bash
jiggle -i 200 -d 1,10
```

**Run for 2 hours then stop:**
```bash
jiggle -t 02
```

**Run for 30 minutes:**
```bash
jiggle -t 00:30
```

**Weekdays 6 AM–3 PM, ±30 minutes fuzzy:**
```bash
jiggle -i 0,1 -d 0,1 \
  -s mon:0600:1800000-1500:1800000 \
  -s tue:0600:1800000-1500:1800000 \
  -s wed:0600:1800000-1500:1800000 \
  -s thu:0600:1800000-1500:1800000 \
  -s fri:0600:1800000-1500:1800000
```

**Verbose output:**
```bash
jiggle -v -i 500 -d 5,20
```

Press `Ctrl+C` to stop at any time.

---

## How It Works

### Movement

The mouse moves smoothly to each target position rather than teleporting. Movement direction is derived from a layered sine function that produces organic, non-repetitive paths. The cursor stays anchored near wherever it started — drifting freely close to the origin and curving back as it gets further away.

On startup (and after each manual movement), the current cursor position is captured as the anchor point.

### Manual Movement Detection

After each programmatic move, the cursor's final position is recorded. Before the next move, the actual position is compared against that record. If the cursor has moved more than 2px, it's treated as manual input — jiggling pauses for 5 seconds, and the new position becomes the new anchor when it resumes.

### Scheduling

Schedule specs follow this format:

```
day:startHHMM:windowMs-endHHMM:windowMs
```

- **day** — three-letter day name: `mon`, `tue`, `wed`, `thu`, `fri`, `sat`, `sun`
- **startHHMM** — base start time in 24-hour format (e.g. `0600` = 6:00 AM)
- **windowMs** — random offset in milliseconds added to the base time (`0` for exact)
- **endHHMM** — base end time
- **windowMs** — random offset for end time

On the first tick of a matching day, the actual start and end times are resolved once by adding a random offset within the window. These stay fixed for the rest of that day.

**Examples:**

| Spec | Meaning |
|------|---------|
| `mon:0900:0-1700:0` | Monday exactly 9 AM–5 PM |
| `fri:0800:3600000-1600:0` | Friday, start between 8–9 AM, end exactly 4 PM |
| `wed:0600:1800000-1500:1800000` | Wednesday, start 6–6:30 AM, end 3–3:30 PM |

Multiple `-s` flags are supported. Comma-separated specs within a single flag also work:

```bash
jiggle -s mon:0900:0-1700:0,tue:0900:0-1700:0
```

### Timer Format

```
HH                  →  hours only         (02 = 2 hours)
HH:MM               →  hours and minutes  (00:30 = 30 minutes)
HH:MM:SS            →  with seconds       (00:00:10 = 10 seconds)
HH:MM:SS:mmm        →  with milliseconds  (00:00:00:500 = 500ms)
```

---

## Platform Support

Requires a supported desktop environment. Mouse control is provided by `@nut-tree-fork/nut-js` via native OS APIs — no virtual input drivers or elevated permissions required on most systems.
