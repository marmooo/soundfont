import { assertAlmostEquals, assertEquals, assertNotEquals } from "@std/assert";
import { parse } from "./Parser.ts";
import { timecentToSecond } from "./Voice.ts";
import { createInstrumentGeneratorStore } from "./Generator.ts";

const tolerance = 5e-3;
const input = Deno.readFileSync("./fixtures/TestSoundFont.sf2");
const soundFont = parse(input);

Deno.test("should create Preset Zone", () => {
  const zone = soundFont.getPresetGenerators(0);
  assertNotEquals(zone, null);
});
Deno.test("should create Instrument Zone", () => {
  const bag = soundFont.getInstrumentGenerators(1);

  const globalZone = createInstrumentGeneratorStore(bag[0]);
  assertEquals(globalZone.has("sampleID"), false);
  assertAlmostEquals(
    timecentToSecond(globalZone.get("attackVolEnv") || 0),
    0.123,
    tolerance,
    "attackVolEnv",
  );
  assertAlmostEquals(
    timecentToSecond(globalZone.get("decayVolEnv") || 0),
    0.234,
    tolerance,
    "decayVolEnv",
  );

  const instrumentZone = createInstrumentGeneratorStore(bag[1]);
  assertEquals(instrumentZone.has("sampleID"), true);
});
Deno.test("should create Voice", () => {
  const voice = soundFont.getVoice(0, 0, 40, 100)!;
  const params = voice.getAllParams(new Float32Array(256));
  assertNotEquals(params, null);
  assertEquals(params.sampleHeader.sampleName, "crash");

  const g = params.generators;
  assertAlmostEquals(
    timecentToSecond(g.get("attackVolEnv")),
    0.2,
    tolerance,
    "attackVolEnv",
  );
  assertAlmostEquals(
    timecentToSecond(g.get("decayVolEnv")),
    0.4,
    tolerance,
    "decayVolEnv",
  );
  assertAlmostEquals(
    timecentToSecond(g.get("releaseVolEnv")),
    0.6,
    tolerance,
    "releaseVolEnv",
  );

  assertAlmostEquals(
    timecentToSecond(g.get("attackModEnv")),
    0.2,
    tolerance,
    "attackModEnv",
  );
  assertAlmostEquals(
    timecentToSecond(g.get("decayModEnv")),
    0.4,
    tolerance,
    "decayModEnv",
  );
  assertAlmostEquals(g.get("sustainModEnv"), 5, tolerance, "sustainModEnv");
  assertAlmostEquals(
    timecentToSecond(g.get("releaseModEnv")),
    0.6,
    tolerance,
    "releaseModEnv",
  );
  assertAlmostEquals(g.get("modEnvToPitch"), 1, tolerance, "modEnvToPitch");
  assertAlmostEquals(
    g.get("modEnvToFilterFc"),
    2,
    tolerance,
    "modEnvToFilterFc",
  );
});
Deno.test("should apply Global Instrument Zone", () => {
  const voice = soundFont.getVoice(0, 1, 40, 100)!;
  const params = voice.getAllParams(new Float32Array(256));
  const g = params.generators;
  // global zone values
  assertAlmostEquals(
    timecentToSecond(g.get("attackVolEnv")),
    0.123,
    tolerance,
  );
  assertAlmostEquals(
    timecentToSecond(g.get("decayVolEnv")),
    0.345,
    tolerance,
  );
});

// Minimal SF2 builder for modulator replacement tests: one preset,
// one instrument, one sample. `instMods`/`presetMods` are
// [src, dest, amount, amtSrc, trans] records.
function buildModTestSf2(
  instMods: number[][],
  presetMods: number[][],
): Uint8Array {
  const sr = 22050, total = 4096;
  const smpl = new Int16Array(total);
  for (let i = 0; i < total; i++) {
    smpl[i] = Math.round(9000 * Math.sin(2 * Math.PI * 440 * i / sr));
  }
  const u16 = (v: number) => {
    const b = new Uint8Array(2);
    new DataView(b.buffer).setUint16(0, v, true);
    return b;
  };
  const i16 = (v: number) => {
    const b = new Uint8Array(2);
    new DataView(b.buffer).setInt16(0, v, true);
    return b;
  };
  const u32 = (v: number) => {
    const b = new Uint8Array(4);
    new DataView(b.buffer).setUint32(0, v, true);
    return b;
  };
  const str = (s: string, n: number) => {
    const b = new Uint8Array(n);
    for (let i = 0; i < Math.min(s.length, n - 1); i++) b[i] = s.charCodeAt(i);
    return b;
  };
  const id4 = (s: string) => {
    const b = new Uint8Array(4);
    for (let i = 0; i < 4; i++) b[i] = s.charCodeAt(i);
    return b;
  };
  const cat = (...a: Uint8Array[]) => {
    const o = new Uint8Array(a.reduce((s, x) => s + x.length, 0));
    let p = 0;
    for (const x of a) {
      o.set(x, p);
      p += x.length;
    }
    return o;
  };
  const even = (b: Uint8Array) => b.length % 2 ? cat(b, new Uint8Array(1)) : b;
  const chunk = (id: string, data: Uint8Array) =>
    cat(id4(id), u32(data.length), even(data));
  const list = (type: string, ...subs: Uint8Array[]) =>
    chunk("LIST", cat(id4(type), ...subs));
  const gen = (op: number, amt: number) => cat(u16(op), i16(amt));
  const mod = (m: number[]) =>
    cat(u16(m[0]), u16(m[1]), i16(m[2]), u16(m[3]), u16(m[4]));
  const bag = (g: number, m: number) => cat(u16(g), u16(m));
  const igen = cat(gen(54, 1), gen(53, 0));
  const imod = cat(...instMods.map(mod), mod([0, 0, 0, 0, 0]));
  const ibag = cat(bag(0, 0), bag(0, 0), bag(2, instMods.length));
  const inst = cat(str("inst", 20), u16(0), str("EOI", 20), u16(2));
  const shdr = cat(
    str("smp", 20),
    u32(0),
    u32(total),
    u32(total - 1024),
    u32(total),
    u32(sr),
    new Uint8Array([69, 0]),
    u16(0),
    u16(1),
    str("EOS", 20),
    u32(0),
    u32(0),
    u32(0),
    u32(0),
    u32(0),
    new Uint8Array([0, 0]),
    u16(0),
    u16(0),
  );
  const pgen = cat(gen(41, 0));
  const pmod = cat(...presetMods.map(mod), mod([0, 0, 0, 0, 0]));
  const pbag = cat(bag(0, 0), bag(1, presetMods.length));
  const phdr = cat(
    str("preset", 20),
    u16(0),
    u16(0),
    u16(0),
    u32(0),
    u32(0),
    u32(0),
    str("EOP", 20),
    u16(0),
    u16(0),
    u16(1),
    u32(0),
    u32(0),
    u32(0),
  );
  const info = list(
    "INFO",
    chunk("ifil", cat(u16(2), u16(1))),
    chunk("isng", str("EMU8000", 9)),
    chunk("INAM", str("t", 2)),
  );
  const sdta = list("sdta", chunk("smpl", new Uint8Array(smpl.buffer)));
  const pdta = list(
    "pdta",
    chunk("phdr", phdr),
    chunk("pbag", pbag),
    chunk("pmod", pmod),
    chunk("pgen", pgen),
    chunk("inst", inst),
    chunk("ibag", ibag),
    chunk("imod", imod),
    chunk("igen", igen),
    chunk("shdr", shdr),
  );
  const body = cat(id4("sfbk"), info, sdta, pdta);
  return cat(id4("RIFF"), u32(body.length), body);
}

function attenuationAt(sf: ReturnType<typeof parse>, vel: number): number {
  const voice = sf.getVoice(0, 0, 69, vel)!;
  const state = new Float32Array(256);
  state[2] = vel / 127;
  state[3] = 69 / 127;
  state[128 + 7] = 100 / 127;
  state[128 + 11] = 1;
  return voice.transformAllParams(state).get("initialAttenuation");
}

Deno.test("instrument modulator replaces the default modulator", () => {
  // Same source/destination as the velocity->attenuation default,
  // amount 480 instead of 960: SF2 8.4 replacement, not addition.
  // Expected: 480 * concave(40/127) + CC7 default mod (41.5 cB).
  const sf = parse(buildModTestSf2([[1282, 48, 480, 0, 0]], []));
  assertAlmostEquals(attenuationAt(sf, 40), 141.9, 2);
});

Deno.test("preset modulator adds to the default modulator", () => {
  const sf = parse(buildModTestSf2([], [[1282, 48, 480, 0, 0]]));
  assertAlmostEquals(attenuationAt(sf, 40), 342.6, 2);
});

Deno.test("default velocity attenuation follows the EMU curve", () => {
  const sf = parse(buildModTestSf2([], []));
  assertAlmostEquals(attenuationAt(sf, 40), 242.2, 2);
  assertAlmostEquals(attenuationAt(sf, 100), 83.0, 2);
});
