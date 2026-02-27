#!/usr/bin/env node
const { program } = require('commander');
const { Mover } = require('./lib/mover');
const { Scheduler } = require('./lib/scheduler');

function parseRange(val) {
  const parts = val.split(',').map(Number);
  if (parts.length === 1) {
    if (isNaN(parts[0])) throw new Error(`Invalid value: ${val}`);
    return [parts[0], parts[0]];
  }
  const [min, max] = parts;
  if (isNaN(min) || isNaN(max) || min > max) {
    throw new Error(`Invalid range: ${val}`);
  }
  return [min, max];
}

function collect(val, prev) {
  return prev.concat([val]);
}

function parseTimer(val) {
  const parts = val.split(':').map(Number);
  if (parts.some(isNaN)) throw new Error(`Invalid timer: ${val}`);
  const [hh = 0, mm = 0, ss = 0, mmm = 0] = parts;
  return hh * 3600000 + mm * 60000 + ss * 1000 + mmm;
}

program
  .option('-i, --interval <ms>', 'jiggle interval in ms (single value or min,max)', '100,500')
  .option('-d, --distance <min,max>', 'movement distance range in px', '1,100')
  .option('-s, --schedule <spec>', 'schedule spec (day:startHHMM:windowMs-endHHMM:windowMs)', collect, [])
  .option('-v, --verbose', 'log movement and schedule details')
  .option('-t, --timer <HH[:MM[:SS[:mmm]]]>', 'stop after this duration (e.g. 02, 00:30, 00:00:10)')
  .parse(process.argv);

const opts = program.opts();
const [intervalMin, intervalMax] = parseRange(opts.interval);
const [distMin, distMax] = parseRange(opts.distance);

const verbose = !!opts.verbose;
const mover = new Mover(distMin, distMax, 5000, verbose);
const scheduler = new Scheduler(opts.schedule);
const timerMs = opts.timer ? parseTimer(opts.timer) : null;

let running = true;

process.on('SIGINT', () => {
  console.log('\nStopping.');
  running = false;
});

function randomInterval() {
  return intervalMin + Math.random() * (intervalMax - intervalMin);
}

function formatDuration(ms) {
  const h = Math.floor(ms / 3600000);
  const m = Math.floor((ms % 3600000) / 60000);
  const s = Math.floor((ms % 60000) / 1000);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

async function loop() {
  console.log(`Jiggle started — interval: ${intervalMin}-${intervalMax}ms, distance: ${distMin}-${distMax}px`);
  if (scheduler.enabled) {
    console.log(`Schedule active for: ${opts.schedule.join(', ')}`);
  } else {
    console.log('No schedule — running continuously.');
  }
  if (timerMs !== null) {
    console.log(`Timer: stopping in ${formatDuration(timerMs)}`);
    setTimeout(() => { running = false; console.log('Timer expired — stopping.'); }, timerMs);
  }

  let wasBlocked = false;
  while (running) {
    if (scheduler.isActive()) {
      if (wasBlocked && verbose) {
        console.log('Schedule window active — resuming');
        wasBlocked = false;
      }
      try {
        await mover.jiggle();
      } catch (err) {
        console.error('Move error:', err.message);
      }
    } else {
      if (!wasBlocked && verbose) {
        console.log('Outside schedule window — paused');
        wasBlocked = true;
      }
    }

    const delay = randomInterval();
    await new Promise((resolve) => setTimeout(resolve, delay));
  }
}

loop().catch((err) => {
  console.error('Fatal:', err);
  process.exit(1);
});
