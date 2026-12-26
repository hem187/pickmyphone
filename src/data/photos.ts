import raw from "./photos.json";

/** `site` is only needed when the photo is not from PHOTO_SITE. */
export interface PhotoSource { page: string; original: string; site?: string }

/** Where each file in public/phones/ came from. Keep an entry in step with its picture when you swap one. */
const PHOTOS = raw as Record<string, PhotoSource>;

export const PHOTO_SITE = "Beebom Gadgets";
export const photoUrl = (id: string): string | undefined => (PHOTOS[id] ? `/phones/${id}.webp` : undefined);
export const photoSource = (id: string): PhotoSource | undefined => PHOTOS[id];
