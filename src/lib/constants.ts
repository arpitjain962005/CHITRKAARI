export type ProductId = 'ai_tee' | 'graphic_tee' | 'cropped_jacket' | 'varsity';

export interface Product {
  id: ProductId;
  name: string;
  price: number;    // ₹ total
  advance: number;  // ₹ 50% now
  note: string;
  jacket: boolean;
}

export const PRODUCTS: Product[] = [
  { id: 'ai_tee',         name: 'Live AI Custom Tee',      price: 499,  advance: 250, note: 'Your photo, restyled live', jacket: false },
  { id: 'graphic_tee',    name: 'Ready Street Graphic Tee',price: 399,  advance: 200, note: 'Pick a ready graphic',      jacket: false },
  { id: 'cropped_jacket', name: "Women's Cropped Jacket",  price: 999,  advance: 500, note: 'Cropped fit',               jacket: true  },
  { id: 'varsity',        name: 'Unisex Varsity Jacket',   price: 1199, advance: 600, note: 'Heavyweight',               jacket: true  },
];

export const COLORS = [
  { id: 'black',    name: 'Jet Black',   hex: '#141414', ring: '#141414' },
  { id: 'white',    name: 'Crisp White', hex: '#FFFFFF', ring: '#111111' },
  { id: 'lavender', name: 'Lavender',    hex: '#C9C3E6', ring: '#111111' },
  { id: 'beige',    name: 'Sand Beige',  hex: '#DCCFBC', ring: '#111111' },
] as const;

export const SIZES = ['S', 'M', 'L', 'XL'] as const;
export const QTYS = [1, 2, 3] as const;

export type StyleId = 'anime' | 'cutify' | 'glorify' | 'negative';

export const AI_STYLES: { id: StyleId; label: string; prompt: string }[] = [
  { id: 'anime',    label: 'Anime',
    prompt: 'clean cel-shaded Japanese anime illustration, crisp print-ready linework, bold flat colour, white background' },
  { id: 'cutify',   label: 'Cutify',
    prompt: 'minimal kawaii chibi character art, clean vector-like outlines, soft pastel palette, sticker aesthetic' },
  { id: 'glorify',  label: 'Glorify',
    prompt: 'editorial golden-hour poster portrait, high-contrast studio lighting, rich filmic colour, magazine cover grade' },
  { id: 'negative', label: 'Negative',
    prompt: 'inverted monochrome cyber halftone graphic art, high contrast duotone, screenprint texture, dark background' },
];

export const MAX_PREVIEWS = 3;

/** Analytics buckets — one per order. */
export const DESIGN_CATEGORIES = [
  'anime', 'cutify', 'glorify', 'negative', 'custom_photo', 'ready_graphic',
] as const;
export type DesignCategory = (typeof DESIGN_CATEGORIES)[number];

export const STAGES = [
  { n: 1, key: 'photo_downloaded', title: 'Photo downloaded',      sub: 'Artwork queued' },
  { n: 2, key: 'printer_heating',  title: 'Printer heating',       sub: 'Press warming to 175°C' },
  { n: 3, key: 'almost_there',     title: 'Almost there',          sub: 'Pressing your garment' },
  { n: 4, key: 'packaging',        title: 'Packaging with affection', sub: 'Quality check & folding' },
  { n: 5, key: 'done',             title: 'Done',                  sub: 'Ready at the pickup counter' },
] as const;

export const MINS_PER_ORDER = 2.5;
export const BASE_MINS = 2;

export const ADDONS = [
  { name: 'Custom Photo Diary', price: 349, note: 'Your photos, bound' },
  { name: 'Minimal Desk Plaque', price: 399, note: 'Name or quote' },
  { name: 'Story Tag Offer',     price: 100, note: '₹100 off next drop', offer: true },
];
