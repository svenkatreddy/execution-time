"use strict";

const prettyHrtime = require('pretty-hrtime');

const namedPerformances = {};
const defaultName = 'default';
let measureCount = 0;

const toResult = (diff) => {
  return {
    time: diff[0] * 1e3 + diff[1] * 1e-6,
    words: prettyHrtime(diff),
    preciseWords: prettyHrtime(diff, {precise:true}),
    verboseWords: prettyHrtime(diff, {verbose:true})
  };
};

const getEntry = (name) => {
  const entry = namedPerformances[name];
  if (!entry || !entry.startAt) throw new Error('Namespace: '+name+' doesnt exist');
  return entry;
};

const performance = (logInstance) => {
  const start = (name) => {
    name = name || defaultName;
    const now = process.hrtime();
    namedPerformances[name] = {
      startAt: now,
      lastLapAt: now,
      laps: [],
    }
  };

  const stop = (name) => {
    name = name || defaultName;
    const entry = getEntry(name);
    const result = toResult(process.hrtime(entry.startAt));
    if (logInstance) {
      logInstance('Total Time:' + result.time);
    }

    return {
      name: name,
      time: result.time,
      words: result.words,
      preciseWords: result.preciseWords,
      verboseWords: result.verboseWords,
      laps: entry.laps.slice()
    };
  };

  // Records a split without stopping the timer. The first argument is the
  // timer name, the second is an optional label for this lap. Pass undefined
  // as the name to lap the default timer with a label: lap(undefined, 'db').
  const lap = (name, label) => {
    name = name || defaultName;
    const entry = getEntry(name);
    const now = process.hrtime();
    const split = toResult(process.hrtime(entry.lastLapAt));
    const total = toResult(process.hrtime(entry.startAt));
    entry.lastLapAt = now;

    const lapResult = {
      label: label || 'lap ' + (entry.laps.length + 1),
      time: split.time,
      totalTime: total.time,
      words: split.words,
      preciseWords: split.preciseWords,
      verboseWords: split.verboseWords
    };
    entry.laps.push(lapResult);
    if (logInstance) {
      logInstance('Lap ' + lapResult.label + ':' + lapResult.time);
    }

    return Object.assign({name: name}, lapResult);
  };

  // Times a function, sync or async. Call it as measure(fn) or
  // measure('apiCall', fn). Resolves with the timing fields from stop()
  // plus a result field holding whatever fn returned. If fn throws or
  // rejects, the same error is rethrown with the timing attached as
  // error.executionTime.
  const measure = async (name, fn) => {
    if (typeof name === 'function') {
      fn = name;
      // A unique internal name keeps concurrent unnamed measures apart.
      name = 'measure-' + (++measureCount);
    }
    if (typeof fn !== 'function') {
      throw new TypeError('measure expects a function to time');
    }
    start(name);
    try {
      const result = await fn();
      return Object.assign(stop(name), {result: result});
    } catch (err) {
      const timing = stop(name);
      if (err && typeof err === 'object') {
        err.executionTime = timing;
      }
      throw err;
    }
  };

  return {
    start: start,
    stop: stop,
    lap: lap,
    measure: measure
  }
};

module.exports = performance;
