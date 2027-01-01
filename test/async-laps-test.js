const chai = require('ultimate-chai');
const expect = chai.expect;

const perf = require('../')();

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

describe('lap', () => {
  it('records splits without stopping the timer', async () => {
    perf.start('job');
    await sleep(40);
    const first = perf.lap('job', 'setup');
    await sleep(40);
    const second = perf.lap('job', 'work');
    const result = perf.stop('job');

    expect(first.name).to.equal('job');
    expect(first.label).to.equal('setup');
    expect(first.time).to.be.above(30);
    expect(first.totalTime).to.be.at.least(first.time);
    expect(first.words).to.be.ok();
    expect(second.label).to.equal('work');
    expect(second.time).to.be.above(30);
    expect(second.totalTime).to.be.above(first.totalTime);

    expect(result.time).to.be.at.least(second.totalTime);
    expect(result.laps).to.have.lengthOf(2);
    expect(result.laps[0].label).to.equal('setup');
    expect(result.laps[1].label).to.equal('work');
  });

  it('laps the default timer and labels laps when no label is given', async () => {
    perf.start();
    await sleep(20);
    const labelled = perf.lap(undefined, 'halfway');
    const auto = perf.lap();
    const result = perf.stop();

    expect(labelled.name).to.equal('default');
    expect(labelled.label).to.equal('halfway');
    expect(auto.label).to.equal('lap 2');
    expect(result.laps).to.have.lengthOf(2);
  });

  it('restarting a timer clears its laps', async () => {
    perf.start('again');
    perf.lap('again', 'old');
    perf.start('again');
    await sleep(10);
    const result = perf.stop('again');
    expect(result.laps).to.have.lengthOf(0);
  });

  it('throws for a timer that was never started', () => {
    expect(() => perf.lap('never-started')).to.throw(/doesnt exist/);
  });
});

describe('measure', () => {
  it('times an async function and returns its result', async () => {
    const outcome = await perf.measure(async () => {
      await sleep(40);
      return 'done';
    });
    expect(outcome.result).to.equal('done');
    expect(outcome.time).to.be.above(30);
    expect(outcome.words).to.be.ok();
    expect(outcome.preciseWords).to.be.ok();
    expect(outcome.verboseWords).to.be.ok();
    expect(outcome.laps).to.have.lengthOf(0);
  });

  it('times a sync function under a name', async () => {
    const outcome = await perf.measure('syncJob', () => 42);
    expect(outcome.name).to.equal('syncJob');
    expect(outcome.result).to.equal(42);
    expect(outcome.time).to.be.at.least(0);
  });

  it('keeps laps recorded while measuring', async () => {
    const outcome = await perf.measure('withLaps', async () => {
      await sleep(20);
      perf.lap('withLaps', 'middle');
      await sleep(20);
      return true;
    });
    expect(outcome.result).to.equal(true);
    expect(outcome.laps).to.have.lengthOf(1);
    expect(outcome.laps[0].label).to.equal('middle');
  });

  it('rethrows errors with the timing attached', async () => {
    const boom = new Error('boom');
    let caught;
    try {
      await perf.measure(async () => {
        await sleep(20);
        throw boom;
      });
    } catch (err) {
      caught = err;
    }
    expect(caught).to.equal(boom);
    expect(caught.executionTime.time).to.be.above(10);
    expect(caught.executionTime.words).to.be.ok();
  });

  it('runs concurrent unnamed measures without mixing them up', async () => {
    const [slow, fast] = await Promise.all([
      perf.measure(async () => { await sleep(60); return 'slow'; }),
      perf.measure(async () => { await sleep(20); return 'fast'; }),
    ]);
    expect(slow.result).to.equal('slow');
    expect(fast.result).to.equal('fast');
    expect(slow.time).to.be.above(fast.time);
    expect(slow.name).to.not.equal(fast.name);
  });

  it('does not touch a caller timer named like an internal one', async () => {
    perf.start('measure');
    perf.lap('measure', 'before');
    await perf.measure(async () => { await sleep(10); });
    perf.lap('measure', 'after');
    const results = perf.stop('measure');
    expect(results.laps.map((l) => l.label)).to.deep.equal(['before', 'after']);
  });

  it('supports __proto__ as a timer name', async () => {
    const first = await perf.measure('__proto__', () => 1);
    const second = await perf.measure('__proto__', () => 2);
    expect(first.result).to.equal(1);
    expect(second.result).to.equal(2);
  });

  it('rejects laps on a stopped timer', () => {
    perf.start('stopped-lap');
    perf.stop('stopped-lap');
    expect(() => perf.lap('stopped-lap')).to.throw(
      'Namespace: stopped-lap is not running'
    );
  });

  it('wraps a thrown string so the timing is not lost', async () => {
    let caught;
    try {
      await perf.measure(() => { throw 'boom'; });
    } catch (err) {
      caught = err;
    }
    expect(caught).to.be.an.instanceof(Error);
    expect(caught.cause).to.equal('boom');
    expect(caught.executionTime.time).to.be.at.least(0);
  });

  it('wraps a frozen error instead of replacing it', async () => {
    const frozen = Object.freeze(new Error('frozen'));
    let caught;
    try {
      await perf.measure(() => { throw frozen; });
    } catch (err) {
      caught = err;
    }
    expect(caught.cause).to.equal(frozen);
    expect(caught.executionTime.time).to.be.at.least(0);
  });

  it('treats an empty name as the default timer', async () => {
    const outcome = await perf.measure('', () => 7);
    expect(outcome.name).to.equal('default');
    expect(outcome.result).to.equal(7);
  });

  it('rejects when there is no function to time', async () => {
    let caught;
    try {
      await perf.measure('nothing');
    } catch (err) {
      caught = err;
    }
    expect(caught).to.be.an.instanceof(TypeError);
  });
});
