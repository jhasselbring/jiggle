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

program
  .option('-i, --interval <ms>', 'jiggle interval in ms (single value or min,max)', '100,500')
  .option('-d, --distance <min,max>', 'movement distance range in px', '1,100')
  .option('-s, --schedule <spec>', 'schedule spec (day:startHHMM:windowMs-endHHMM:windowMs)', collect, [])
  .parse(process.argv);

const opts = program.opts();
const [intervalMin, intervalMax] = parseRange(opts.interval);
const [distMin, distMax] = parseRange(opts.distance);

const mover = new Mover(distMin, distMax);
const scheduler = new Scheduler(opts.schedule);

let running = true;

process.on('SIGINT', () => {
  console.log('\nStopping.');
  running = false;
});

function randomInterval() {
  return intervalMin + Math.random() * (intervalMax - intervalMin);
}

async function loop() {
  console.log(`Jiggle started — interval: ${intervalMin}-${intervalMax}ms, distance: ${distMin}-${distMax}px`);
  if (scheduler.enabled) {
    console.log(`Schedule active for: ${opts.schedule.join(', ')}`);
  } else {
    console.log('No schedule — running continuously.');
  }

  while (running) {
    if (scheduler.isActive()) {
      try {
        await mover.jiggle();
      } catch (err) {
        console.error('Move error:', err.message);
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
