// Deliver overlapping windows so a word spanning a boundary has context.
class Listener extends AudioWorkletProcessor {
  constructor() {
    super();
    this.samples = new Float32Array(Math.round(sampleRate * 3.2));
    this.position = 0;
  }
  process(inputs) {
    const input = inputs[0][0];
    if (!input) return true;
    if (this.start == null) {
      this.start = currentTime;
      this.port.postMessage({ start: this.start });
    }
    for (const sample of input) {
      this.samples[this.position++] = sample;
      if (this.position === this.samples.length) {
        this.port.postMessage({ samples: this.samples });
        this.samples.copyWithin(0, sampleRate * 2);
        this.position -= sampleRate * 2;
      }
    }
    return true;
  }
}
registerProcessor('listener', Listener);
