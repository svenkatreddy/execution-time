const assert = require('node:assert/strict');
const executionTime = require('../');
const { spawnSync } = require('child_process');
const path = require('path');

// Backward compatibility contract. Many repos depend on this package,
// so the old start/stop behaviour must not move: same names, same
// result fields, same log line, same error for unknown timers.
// New fields may be added, old ones never change or disappear.
describe('backward compatibility', () => {
  it('keeps start and stop on the returned object', () => {
    const perf = executionTime();
    assert.equal(typeof perf.start, 'function');
    assert.equal(typeof perf.stop, 'function');
  });

  it('stop returns every field it always returned', () => {
    const perf = executionTime();
    perf.start('compat-fields');
    const result = perf.stop('compat-fields');
    assert.equal(result.name, 'compat-fields');
    assert.equal(typeof result.time, 'number');
    assert.equal(typeof result.words, 'string');
    assert.equal(typeof result.preciseWords, 'string');
    assert.equal(typeof result.verboseWords, 'string');
  });

  it('default timer works with no name, as before', () => {
    const perf = executionTime();
    perf.start();
    assert.equal(perf.stop().name, 'default');
  });

  it('logs Total Time exactly like before', () => {
    const logs = [];
    const perf = executionTime((msg) => logs.push(msg));
    perf.start('compat-log');
    perf.stop('compat-log');
    assert.equal(logs.length, 1);
    assert.match(logs[0], /^Total Time:\d+(?:\.\d+)?$/);
  });

  it('unknown timer throws the same error as before', () => {
    const perf = executionTime();
    let caught;
    try {
      perf.stop('compat-missing');
    } catch (err) {
      caught = err;
    }
    assert.equal(caught.message, 'Namespace: compat-missing doesnt exist');
  });

  it('stop can be called twice, as before', () => {
    const perf = executionTime();
    perf.start('compat-twice');
    assert.equal(typeof perf.stop('compat-twice').time, 'number');
    assert.equal(typeof perf.stop('compat-twice').time, 'number');
  });

  it('restarting a timer resets it, as before', () => {
    const perf = executionTime();
    perf.start('compat-restart');
    perf.start('compat-restart');
    assert.equal(typeof perf.stop('compat-restart').time, 'number');
  });

  it('named timers stay independent', () => {
    const perf = executionTime();
    perf.start('compat-a');
    perf.start('compat-b');
    assert.equal(perf.stop('compat-a').name, 'compat-a');
    assert.equal(perf.stop('compat-b').name, 'compat-b');
  });

  it('works through require and through ESM import', () => {
    const entry = path.join(__dirname, '..', 'index.js');
    const mjsEntry = path.join(__dirname, '..', 'index.mjs');
    const cjs = spawnSync(
      process.execPath,
      ['-e', 'const p=require(' + JSON.stringify(entry) + ')(); p.start("x"); console.log(p.stop("x").name)'],
      { encoding: 'utf8' }
    );
    assert.equal(cjs.status, 0, cjs.stderr);
    assert.equal(cjs.stdout.trim(), 'x');
    const esm = spawnSync(
      process.execPath,
      ['--input-type=module', '-e', 'import { executionTime } from ' + JSON.stringify(mjsEntry) + '; const p=executionTime(); p.start("y"); console.log(p.stop("y").name)'],
      { encoding: 'utf8' }
    );
    assert.equal(esm.status, 0, esm.stderr);
    assert.equal(esm.stdout.trim(), 'y');
    // The older path: default import straight from index.js.
    const legacy = spawnSync(
      process.execPath,
      ['--input-type=module', '-e', 'import executionTime from ' + JSON.stringify(entry) + '; const p=executionTime(); p.start("z"); console.log(p.stop("z").name)'],
      { encoding: 'utf8' }
    );
    assert.equal(legacy.status, 0, legacy.stderr);
    assert.equal(legacy.stdout.trim(), 'z');
  });

  it('measure refuses to clobber a running timer', async () => {
    const perf = executionTime();
    perf.start('compat-measure');
    let caught;
    try {
      await perf.measure('compat-measure', () => 1);
    } catch (err) {
      caught = err;
    }
    assert.equal(caught.message, 'Namespace: compat-measure already exists');
    // The original timer is untouched and still stoppable.
    assert.equal(typeof perf.stop('compat-measure').time, 'number');
  });
});
