export class ModulatorSource {
  constructor(
    public type: number,
    public polarity: number,
    public direction: number,
    public cc: number,
    public index: number,
  ) {}

  get controllerType() {
    return this.cc << 7 | this.index;
  }

  static parse(sourceOper: number) {
    const type = sourceOper >> 10 & 63;
    const index = sourceOper & 127;
    const cc = sourceOper >> 7 & 1;
    const direction = sourceOper >> 8 & 1;
    const polarity = sourceOper >> 9 & 1;
    return new ModulatorSource(type, polarity, direction, cc, index);
  }

  toValue(): number {
    return (this.type & 63) << 10 |
      (this.polarity & 1) << 9 |
      (this.direction & 1) << 8 |
      (this.cc & 1) << 7 |
      (this.index & 127);
  }

  map(normalizedValue: number): number {
    let v = normalizedValue; // [0, 1]
    // polarity (0: unipolar, 1: bipolar)
    if (this.polarity === 1) {
      v = (v - 0.5) * 2; // [-1, 1]
      if (this.direction === 1) {
        v *= -1;
      }
    } else if (this.direction === 1) {
      v = 1 - v;
    }
    switch (this.type) {
      case 0: // linear
        break;
      case 1: { // concave
        const absV = Math.abs(v);
        if (absV <= 0) {
          v = 0;
        } else if (absV >= 1) {
          v = Math.sign(v) * 1;
        } else {
          // SF2.01 pictures (p.73): concave reaches 1 at x=1 with the
          // 400/960 scale (EMU velocity response is quadratic in
          // amplitude); the spec text's 20/96 is half of that.
          const concave = -(400 / 960) * Math.log10(1 - absV);
          v = Math.sign(v) * concave;
        }
        break;
      }
      case 2: { // convex
        const absV = Math.abs(v);
        if (absV <= 0) {
          v = 0;
        } else if (absV >= 1) {
          v = Math.sign(v) * 1;
        } else {
          v = Math.sign(v) * (1.0 + (400 / 960) * Math.log10(absV));
        }
        break;
      }
      case 3: // switch
        v = v >= 0.5 ? 1 : 0;
        break;
      default: // treat as linear
        console.warn(`unexpected type: ${this.type}`);
        break;
    }
    return v;
  }
}
