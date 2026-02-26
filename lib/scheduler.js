const DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

function parseScheduleSpec(spec) {
  // Format: day:startHHMM:windowMs-endHHMM:windowMs
  // e.g. mon:0600:3600000-1500:1800000
  const parts = spec.toLowerCase().split('-');
  if (parts.length !== 2) throw new Error(`Invalid schedule spec: ${spec}`);

  const [startPart, endPart] = parts;
  const startTokens = startPart.split(':');
  const endTokens = endPart.split(':');

  if (startTokens.length !== 3 || endTokens.length !== 2) {
    throw new Error(`Invalid schedule spec: ${spec}`);
  }

  const day = startTokens[0];
  if (!DAYS.includes(day)) throw new Error(`Invalid day: ${day}`);

  const startHour = parseInt(startTokens[1].slice(0, 2), 10);
  const startMin = parseInt(startTokens[1].slice(2) || '0', 10);
  const startWindow = parseInt(startTokens[2], 10);

  const endHour = parseInt(endTokens[0].slice(0, 2), 10);
  const endMin = parseInt(endTokens[0].slice(2) || '0', 10);
  const endWindow = parseInt(endTokens[1], 10);

  return { day, startHour, startMin, startWindow, endHour, endMin, endWindow };
}

function parseSchedules(specs) {
  const schedules = [];
  for (const spec of specs) {
    // Support comma-separated specs in a single -s value
    const parts = spec.split(',');
    for (const part of parts) {
      schedules.push(parseScheduleSpec(part.trim()));
    }
  }
  return schedules;
}

function resolveScheduleForDay(schedule, date) {
  const dayIndex = DAYS.indexOf(schedule.day);
  const currentDay = date.getDay();
  if (currentDay !== dayIndex) return null;

  const base = new Date(date);
  base.setHours(0, 0, 0, 0);

  const startBase = new Date(base);
  startBase.setHours(schedule.startHour, schedule.startMin, 0, 0);

  const endBase = new Date(base);
  endBase.setHours(schedule.endHour, schedule.endMin, 0, 0);

  return { startBase, startWindow: schedule.startWindow, endBase, endWindow: schedule.endWindow };
}

class Scheduler {
  constructor(specs) {
    this.schedules = specs.length > 0 ? parseSchedules(specs) : null;
    this.resolvedWindows = new Map(); // key: "day-dateStr" -> { start, end }
    this.enabled = this.schedules !== null;
  }

  isActive(now = new Date()) {
    if (!this.enabled) return true; // no schedule = always active

    for (const schedule of this.schedules) {
      const resolved = resolveScheduleForDay(schedule, now);
      if (!resolved) continue;

      const key = `${schedule.day}-${now.toDateString()}`;
      if (!this.resolvedWindows.has(key)) {
        const actualStart = new Date(resolved.startBase.getTime() + Math.random() * resolved.startWindow);
        const actualEnd = new Date(resolved.endBase.getTime() + Math.random() * resolved.endWindow);
        this.resolvedWindows.set(key, { start: actualStart, end: actualEnd });
        const fmt = (d) => d.toLocaleTimeString();
        console.log(`Schedule [${schedule.day}]: active ${fmt(actualStart)} - ${fmt(actualEnd)}`);
      }

      const window = this.resolvedWindows.get(key);
      if (now >= window.start && now <= window.end) return true;
    }

    return false;
  }
}

module.exports = { Scheduler };
