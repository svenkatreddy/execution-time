"use strict";

const prettyHrtime = require('pretty-hrtime');

// Null prototype so names like __proto__ are ordinary timers.
const namedPerformances = Object.create(null);
let measureCounter = 0;
const defaultName = 'default';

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
      running: true,
    }
  };

  const stopEntry = (name, entry) => {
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

  const stop = (name) => {
    name = name || defaultName;
    const entry = getEntry(name);
    entry.running = false;
    return stopEntry(name, entry);
  };

  // Records a split without stopping the timer. The first argument is the
  // timer name, the second is an optional label for this lap. Pass undefined
  // as the name to lap the default timer with a label: lap(undefined, 'db').
  const lap = (name, label) => {
    name = name || defaultName;
    const entry = getEntry(name);
    if (!entry.running) {
      throw new Error('Namespace: ' + name + ' is not running');
    }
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
  // error.executionTime. Errors that cannot carry a property, like a
  // thrown string or a frozen error, come back wrapped in an Error with
  // the original as its cause and the timing attached.
  const measure = async (name, fn) => {
    let unnamed = false;
    if (typeof name === 'function') {
      fn = name;
      measureCounter += 1;
      name = 'measure-' + measureCounter;
      unnamed = true;
    }
    if (typeof fn !== 'function') {
      throw new TypeError('measure expects a function to time');
    }
    // Unnamed measures keep their entry private, so they cannot collide
    // with a caller timer or pile up in the shared map. Named measures go
    // in the map so lap() can find them, and are removed when done.
    let entry;
    if (unnamed) {
      const now = process.hrtime();
      entry = {startAt: now, lastLapAt: now, laps: []};
    } else {
      name = name || defaultName;
      // Never clobber a timer the caller already started under this
      // name. That timer is theirs, measure has no business eating it.
      if (namedPerformances[name] && namedPerformances[name].running) {
        throw new Error('Namespace: ' + name + ' already exists');
      }
      start(name);
      entry = namedPerformances[name];
    }
    try {
      const result = await fn();
      return Object.assign(stopEntry(name, entry), {result: result});
    } catch (err) {
      const timing = stopEntry(name, entry);
      try {
        err.executionTime = timing;
      } catch (attachError) {
        // Primitive and frozen errors cannot carry the timing. Wrap them
        // so the timing is not lost, keeping the original as the cause.
        const wrapped = new Error('measured function failed', {cause: err});
        wrapped.executionTime = timing;
        throw wrapped;
      }
      throw err;
    } finally {
      if (!unnamed && namedPerformances[name] === entry) {
        delete namedPerformances[name];
      }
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
