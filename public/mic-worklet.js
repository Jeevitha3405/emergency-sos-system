// Turns microphone audio into the 16 kHz, 16-bit sound Gemini expects.
const TARGET_RATE = 16000;
const CHUNK_SAMPLES = 800; // 50 ms

class MicProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.step = sampleRate / TARGET_RATE;
    this.position = 0;
    this.sum = 0;
    this.count = 0;
    this.chunk = new Int16Array(CHUNK_SAMPLES);
    this.filled = 0;
  }

  process(inputs) {
    const input = inputs[0][0];
    if (!input) return true;

    for (const sample of input) {
      this.sum += sample;
      this.count += 1;
      this.position += 1;

      if (this.position >= this.step) {
        this.position -= this.step;
        const value = Math.max(-1, Math.min(1, this.sum / this.count));
        this.chunk[this.filled++] = value * 32767;
        this.sum = 0;
        this.count = 0;

        if (this.filled === CHUNK_SAMPLES) {
          this.port.postMessage(this.chunk.slice().buffer);
          this.filled = 0;
        }
      }
    }

    return true;
  }
}

registerProcessor("mic-processor", MicProcessor);
