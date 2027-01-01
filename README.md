# execution-time

[![CI](https://github.com/svenkatreddy/execution-time/actions/workflows/ci.yml/badge.svg)](https://github.com/svenkatreddy/execution-time/actions/workflows/ci.yml)

[![NPM](https://nodei.co/npm/execution-time.png?stars=true)](https://nodei.co/npm/execution-time/)

node.js utility to measure execution time in code

## Install
```shell
npm install execution-time --save
```

## Usage

CommonJS:

```js
const perf = require('execution-time')();
```

ES modules:

```js
import executionTime from 'execution-time';

const perf = executionTime();
```

Both give you the same thing. Named import works too:

```js
import { executionTime } from 'execution-time';
```

```js
const perf = require('execution-time')();

// At beginning of your code
perf.start();

// At end of your code
const results = perf.stop();
console.log(results.time);  // in milliseconds
```

### Named performance measurer
```js
const perf = require('execution-time')();

// At beginning of your code, pass any name
perf.start('apiCall');

// At end of your code, pass the same name (anywhere in your flow)
const results = perf.stop('apiCall');
console.log(results.time);  // in milliseconds
console.log(results.preciseWords);  // in words


```

### Laps

Record split times along the way without stopping the timer. The first
argument is the timer name, the second is an optional label. For the
default timer, pass `undefined` as the name.

```js
const perf = require('execution-time')();

async function main() {
  perf.start('import');
  await readFile();
  const read = perf.lap('import', 'read');   // read.time is the split
  await parse();
  perf.lap('import', 'parse');

  const results = perf.stop('import');
  console.log(results.time);        // total time in milliseconds
  console.log(results.laps);        // [{label: 'read', time, totalTime, words, ...}, ...]
}

main();
```

Each lap has `label`, `time` (since the previous lap, or since start for
the first one), `totalTime` (since start), and the same `words`,
`preciseWords` and `verboseWords` fields that `stop()` returns, describing
the split. `stop()` now also returns the recorded `laps`. Starting a timer
again clears its laps.

### Measure a function

`measure` times a sync or async function for you and resolves with the
timing plus whatever the function returned, in `result`.

If the function throws or rejects, the same error is rethrown with the
timing attached as `error.executionTime`. A thrown value that cannot
carry a property, like a string or a frozen error, comes back wrapped
in an `Error` with the original value as its `cause` and the timing
attached to the wrapper.

```js
const perf = require('execution-time')();

async function main() {
  const outcome = await perf.measure(async () => {
    return await fetchSomething();
  });
  console.log(outcome.result);  // what the function returned
  console.log(outcome.time);    // in milliseconds
  console.log(outcome.words);   // in words
}

main();
```

Pass a name first if you want one: `perf.measure('apiCall', fn)`. Inside a
named measure you can call `perf.lap('apiCall', '...')` and the laps come
back on the outcome. If the function throws or rejects, `measure` rethrows
the same error with the timing attached as `error.executionTime`.

### If you dont care about results but just want to print results

Sample usage with debug
```js
const debug = require('debug')('your-module');
const perf = require('execution-time')(debug);

// At beginning of your code
perf.start();

// At end of your code
perf.stop();

```

also works with console.log/info/warn

```js
const perf = require('execution-time')(console.log);

// At beginning of your code
perf.start();

// At end of your code
perf.stop();

```
