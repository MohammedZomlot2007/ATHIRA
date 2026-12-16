// Optical coefficients are RGB attenuation per unit of reservoir depth.
export const editions = [
  {
    name: "Gold",
    ar: "ذهب",
    notes: "Bergamot · Jasmine · Amber",
    arabic: "برغموت · ياسمين · عنبر",
    hex: "#eeb361",
    ink: "#ffe0a1",
    dye: [1, 0.383, 0.045],
    loss: [0.13, 0.77, 2.35],
    metal: [1, 0.765, 0.399],
    cap: [1.07, 0.95, 0.83],
  },
  {
    name: "Ocean",
    ar: "محيط",
    notes: "Sea salt · Neroli · Driftwood",
    arabic: "ملح البحر · زهر النارنج · خشب طافٍ",
    hex: "#48bcea",
    ink: "#c9f3ff",
    dye: [0.024, 0.433, 1],
    loss: [2.12, 0.49, 0.105],
    metal: [0.76, 0.912, 1],
    cap: [0.23, 0.83, 1.66],
  },
  {
    name: "Rose",
    ar: "ورد",
    notes: "Lychee · Damask rose · Musk",
    arabic: "ليتشي · ورد دمشقي · مسك",
    hex: "#ff82a0",
    ink: "#ffcfcd",
    dye: [1, 0.092, 0.216],
    loss: [0.077, 1.32, 0.825],
    metal: [1, 0.677, 0.58],
    cap: [1.83, 0.58, 0.76],
  },
  {
    name: "Emerald",
    ar: "زمرّد",
    notes: "Bergamot · Fig leaf · Vetiver",
    arabic: "برغموت · ورق التين · نجيل الهند",
    hex: "#4ecd98",
    ink: "#c2ffda",
    dye: [0.021, 0.565, 0.248],
    loss: [2, 0.212, 0.777],
    metal: [0.955, 0.838, 0.578],
    cap: [0.26, 1.45, 0.91],
  },
  {
    name: "Noir",
    ar: "ليل",
    notes: "Black pepper · Iris · Oud",
    arabic: "فلفل أسود · سوسن · عود",
    hex: "#a084df",
    ink: "#e0cbff",
    dye: [0.276, 0.083, 0.631],
    loss: [0.825, 1.77, 0.28],
    metal: [0.838, 0.738, 1],
    cap: [0.96, 0.58, 1.4],
  },
];
import { dives as crossings } from "./flight.ts";
export { crossings };
export function journey(t: number) {
  let x = 0;
  for (const mid of crossings) {
    const f = Math.min(1, Math.max(0, (t - mid + 0.019) / 0.038));
    x += f * f * (3 - 2 * f);
  }
  return x;
}
export const editionAt = (t: number) => Math.round(journey(t));
