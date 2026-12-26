export type Lens = [cx: number, cy: number, r: number];
export interface Back { island?: { x: number; y: number; w: number; h: number; r: number }; arcs?: string[]; lenses: Lens[]; flash?: [number, number] }

/** Phone body inside the 120 x 240 drawing. The 3D model uses the same measurements. */
export const BODY = { x: 10.5, y: 6.5, w: 98, h: 227, r: 19.5 };
const disc = (cx: number, cy: number, r: number) => ({ x: cx - r, y: cy - r, w: r * 2, h: r * 2, r });

/** Camera layouts loosely follow each brand's house style so phones can be told apart. They are not exact drawings of a model. */
export function phoneBack(brand = ""): Back {
  switch (brand.toLowerCase()) {
    case "apple": return { island: { x: 18, y: 14, w: 56, h: 58, r: 17 }, lenses: [[34, 31, 10.5], [34, 55, 10.5], [57, 43, 10.5]], flash: [58, 24] };
    case "google": return { island: { x: 16, y: 36, w: 88, h: 27, r: 13.5 }, lenses: [[33, 49.5, 9], [55, 49.5, 9]], flash: [90, 49.5] };
    case "samsung": return { lenses: [[31, 30, 10], [31, 55, 10], [31, 80, 10]], flash: [51, 30] };
    case "nothing": case "cmf": return { arcs: ["M58 22a34 34 0 0 1 34 34", "M92 74a34 34 0 0 1-22 20", "M46 96a34 34 0 0 1-18-14"], lenses: [[32, 32, 10], [32, 57, 10]], flash: [50, 32] };
    case "oneplus": case "realme": return { island: disc(45, 50, 31), lenses: [[34, 39, 8.5], [56, 39, 8.5], [34, 61, 8.5]], flash: [56, 61] };
    case "vivo": case "oppo": case "xiaomi": case "honor": return { island: disc(60, 54, 36), lenses: [[47, 41, 9.5], [73, 41, 9.5], [47, 67, 9.5]], flash: [73, 67] };
    case "motorola": return { island: { x: 18, y: 15, w: 54, h: 54, r: 15 }, lenses: [[33, 30, 8.5], [57, 30, 8.5], [33, 54, 8.5]], flash: [57, 54] };
    case "poco": case "infinix": case "tecno": return { island: { x: 16, y: 15, w: 88, h: 42, r: 13 }, lenses: [[36, 36, 11], [64, 36, 11]], flash: [90, 36] };
    default: return { island: { x: 18, y: 15, w: 34, h: 68, r: 17 }, lenses: [[35, 33, 10], [35, 64, 10]], flash: [62, 25] };
  }
}
