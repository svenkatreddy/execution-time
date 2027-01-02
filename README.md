# execution-time

[![CI](https://github.com/svenkatreddy/execution-time/actions/workflows/ci.yml/badge.svg)](https://github.com/svenkatreddy/execution-time/actions/workflows/ci.yml)

[![NPM](https://nodei.co/npm/execution-time.png?stars=true)](https://nodei.co/npm/execution-time/)

node.js utility to measure execution time in code

Live demo and examples: https://execution-time-js.vercel.app

![Terminal demo](website/demo.gif)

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
import { executionTime } from 'execution-time';

const perf = executionTime();
```

Then time your code:

```js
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

One timer, many checkpoints. `lap` tells you how long each step took,
without stopping the timer.

```js
const perf = require('execution-time')();

perf.start('import');

await readFile();
perf.lap('import', 'read');    // how long reading took

await parse();
perf.lap('import', 'parse');   // how long parsing took

const results = perf.stop('import');
console.log(results.time);     // total time in milliseconds
console.log(results.laps);     // one entry per lap: { label, time, totalTime, words }
```

`time` on a lap is that step alone. `totalTime` is everything since
`start`. Starting the same timer again clears its laps.

`results.laps` looks like this:

```js
[
  { label: 'read',  time: 30.8, totalTime: 31.2, words: '31 ms', preciseWords: '30.8 ms', verboseWords: '...' },
  { label: 'parse', time: 20.9, totalTime: 51.8, words: '21 ms', preciseWords: '20.9 ms', verboseWords: '...' }
]
```

### Measure a function

Give `measure` a function. It runs it, times it, and gives you back
the result and the time together.

```js
const perf = require('execution-time')();

const outcome = await perf.measure(async () => {
  return await fetchSomething();
});

console.log(outcome.result);  // what the function returned
console.log(outcome.time);    // how long it took, in milliseconds
console.log(outcome.words);   // the same time, in words
```

Want a name on it? `perf.measure('apiCall', fn)`. One named measure at a time per name, a second one with the same name while the first is running throws instead of mixing them up.

If the function throws, you get the same error back, with the timing
attached as `error.executionTime`.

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
