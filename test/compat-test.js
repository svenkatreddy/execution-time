const { expect } = require('chai');
const executionTime = require('../');

// Backward compatibility contract. Many repos depend on this package,
// so the old start/stop behaviour must not move: same names, same
// result fields, same log line, same error for unknown timers.
// New fields may be added, old ones never change or disappear.
describe('backward compatibility', () => {
  it('keeps start and stop on the returned object', () => {
    const perf = executionTime();
    expect(perf.start).to.be.a('function');
    expect(perf.stop).to.be.a('function');
  });

  it('stop returns every field it always returned', () => {
    const perf = executionTime();
    perf.start('compat-fields');
    const result = perf.stop('compat-fields');
    expect(result.name).to.equal('compat-fields');
    expect(result.time).to.be.a('number');
    expect(result.words).to.be.a('string');
    expect(result.preciseWords).to.be.a('string');
    expect(result.verboseWords).to.be.a('string');
  });

  it('default timer works with no name, as before', () => {
    const perf = executionTime();
    perf.start();
    expect(perf.stop().name).to.equal('default');
  });

  it('logs Total Time exactly like before', () => {
    const logs = [];
    const perf = executionTime((msg) => logs.push(msg));
    perf.start('compat-log');
    perf.stop('compat-log');
    expect(logs).to.have.lengthOf(1);
    expect(logs[0]).to.match(/^Total Time:\d+(?:\.\d+)?$/);
  });

  it('unknown timer throws the same error as before', () => {
    const perf = executionTime();
    let caught;
    try {
      perf.stop('compat-missing');
    } catch (err) {
      caught = err;
    }
    expect(caught.message).to.equal('Namespace: compat-missing doesnt exist');
  });

  it('stop can be called twice, as before', () => {
    const perf = executionTime();
    perf.start('compat-twice');
    expect(perf.stop('compat-twice').time).to.be.a('number');
    expect(perf.stop('compat-twice').time).to.be.a('number');
  });

  it('restarting a timer resets it, as before', () => {
    const perf = executionTime();
    perf.start('compat-restart');
    perf.start('compat-restart');
    expect(perf.stop('compat-restart').time).to.be.a('number');
  });

  it('named timers stay independent', () => {
    const perf = executionTime();
    perf.start('compat-a');
    perf.start('compat-b');
    expect(perf.stop('compat-a').name).to.equal('compat-a');
    expect(perf.stop('compat-b').name).to.equal('compat-b');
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
    expect(caught.message).to.equal('Namespace: compat-measure already exists');
    // The original timer is untouched and still stoppable.
    expect(perf.stop('compat-measure').time).to.be.a('number');
  });
});
