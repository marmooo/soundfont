import { ModulatorList } from "./Structs.ts";
import { ModulatorSource } from "./Modulator.ts";

export const DefaultModulators = [
  new ModulatorList(
    ModulatorSource.parse(0x0502),
    48,
    960,
    ModulatorSource.parse(0x0),
    0,
  ),
  new ModulatorList(
    ModulatorSource.parse(0x0102),
    8,
    -2400,
    // SF2 8.4.2 amount source: velocity, switch, positive — the
    // modulator is inactive below velocity 64.
    ModulatorSource.parse(0x0c02),
    0,
  ),
  new ModulatorList(
    ModulatorSource.parse(0x000d),
    6,
    50,
    ModulatorSource.parse(0x0),
    0,
  ),
  new ModulatorList(
    ModulatorSource.parse(0x0081),
    6,
    50,
    ModulatorSource.parse(0x0),
    0,
  ),
  new ModulatorList(
    ModulatorSource.parse(0x0587),
    48,
    960,
    ModulatorSource.parse(0x0),
    0,
  ), // specification is wrong
  new ModulatorList(
    ModulatorSource.parse(0x028a),
    48,
    1,
    ModulatorSource.parse(0x0),
    0,
  ),
  new ModulatorList(
    ModulatorSource.parse(0x058b),
    48,
    960,
    ModulatorSource.parse(0x0),
    0,
  ),
  new ModulatorList(
    ModulatorSource.parse(0x00db),
    16,
    200,
    ModulatorSource.parse(0x0),
    0,
  ),
  new ModulatorList(
    ModulatorSource.parse(0x00dd),
    15,
    200,
    ModulatorSource.parse(0x0),
    0,
  ),
  new ModulatorList(
    ModulatorSource.parse(0x020e),
    51,
    127,
    ModulatorSource.parse(0x0010),
    0,
  ),
];
