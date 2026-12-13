export type ProductId = 'name_tee' | 'photo_tee' | 'womens_jacket' | 'varsity';

export interface Product {
  id: ProductId;
  name: string;
  price: number;    // ₹ total
  advance: number;  // ₹ 50% now
  note: string;
  jacket: boolean;
  /** Semi-custom: name/number press only, no photo upload and no AI styles. */
  semi?: boolean;
}

export const PRODUCTS: Product[] = [
  { id: 'name_tee',      name: 'Name & Number Tee',       price: 399,  advance: 200, note: 'Your name or number, pressed on', jacket: false, semi: true },
  { id: 'photo_tee',     name: 'Full Custom Photo Tee',   price: 499,  advance: 250, note: 'Your photo, restyled live',       jacket: false },
  { id: 'womens_jacket', name: "Women's Jacket",          price: 899,  advance: 450, note: 'Cropped fit',                     jacket: true  },
  { id: 'varsity',       name: 'Varsity or Denim Jacket', price: 1299, advance: 650, note: 'Unisex, heavyweight',             jacket: true  },
];

export const COLORS = [
  { id: 'black',    name: 'Jet Black',   hex: '#141414', ring: '#141414' },
  { id: 'white',    name: 'Crisp White', hex: '#FFFFFF', ring: '#111111' },
  { id: 'lavender', name: 'Lavender',    hex: '#C9C3E6', ring: '#111111' },
  { id: 'beige',    name: 'Sand Beige',  hex: '#DCCFBC', ring: '#111111' },
] as const;

export const SIZES = ['S', 'M', 'L', 'XL'] as const;
export const QTYS = [1, 2, 3] as const;

export type StyleId =
  | 'anime' | 'cutify' | 'glorify' | 'negative' | 'sketch'
  | 'graffiti' | 'retro' | 'y2k' | 'comic' | 'noir';

export const AI_STYLES: { id: StyleId; label: string; prompt: string }[] = [
  { id: 'anime',    label: 'Anime',
    prompt: 'clean cel-shaded Japanese anime illustration, crisp print-ready linework, bold flat colour, white background' },
  { id: 'cutify',   label: 'Cutify',
    prompt: 'minimal kawaii chibi character art, clean vector-like outlines, soft pastel palette, sticker aesthetic' },
  { id: 'glorify',  label: 'Glorify',
    prompt: 'editorial golden-hour poster portrait, high-contrast studio lighting, rich filmic colour, magazine cover grade' },
  { id: 'negative', label: 'Negative',
    prompt: 'inverted monochrome cyber halftone graphic art, high contrast duotone, screenprint texture, dark background' },
  { id: 'sketch',   label: 'Sketch',
    prompt: 'hand-drawn pen and ink portrait, confident hatching, pure black line art on white, print-ready' },
  { id: 'graffiti', label: 'Graffiti',
    prompt: 'street graffiti stencil portrait, spray paint texture, bold two-tone cut-out, wheatpaste poster energy' },
  { id: 'retro',    label: 'Retro',
    prompt: 'nineties risograph print, limited three-colour palette, visible halftone dots, slight misregistration, grainy paper' },
  { id: 'y2k',      label: 'Y2K',
    prompt: 'year two thousand chrome aesthetic, liquid metal shine, bubble lettering shapes, glossy highlights, bright cyan and magenta' },
  { id: 'comic',    label: 'Comic',
    prompt: 'bold comic book panel art, heavy black outlines, ben-day dot shading, saturated primary colours, action framing' },
  { id: 'noir',     label: 'Noir',
    prompt: 'high contrast black and white noir portrait, deep shadows, hard key light, film grain, dramatic silhouette' },
];

/** Styles are free to browse; each AI generation costs us money, so tries are capped. */
export const MAX_PREVIEWS = 3;

/** Analytics buckets, one per order. */
export const DESIGN_CATEGORIES = [
  'anime', 'cutify', 'glorify', 'negative', 'sketch', 'graffiti',
  'retro', 'y2k', 'comic', 'noir', 'custom_photo', 'name_number',
] as const;
export type DesignCategory = (typeof DESIGN_CATEGORIES)[number];

export const STAGES = [
  { n: 1, key: 'photo_downloaded', title: 'Artwork in',            sub: 'You are in the queue' },
  { n: 2, key: 'printer_heating',  title: 'Press heating',         sub: 'Getting to 175°C' },
  { n: 3, key: 'almost_there',     title: 'Pressing',              sub: 'Your design is going on now' },
  { n: 4, key: 'packaging',        title: 'Folding it up',         sub: 'Checked and bagged' },
  { n: 5, key: 'done',             title: 'Ready',                 sub: 'Grab it at the pickup window' },
] as const;

export const MINS_PER_ORDER = 2.5;
export const BASE_MINS = 2;

export const ADDONS = [
  { name: 'Custom Photo Diary', price: 349, note: 'Your photos, bound' },
  { name: 'Minimal Desk Plaque', price: 399, note: 'Name or quote' },
  { name: 'Story Tag Offer',     price: 100, note: '₹100 off next drop', offer: true },
];
