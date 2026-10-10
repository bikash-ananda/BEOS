import raw from "./images.json";

export type SiteImage = {
  file: string;
  small: string;
  width: number;
  height: number;
  alt: string;
  color: string;
  photographer: string;
  photographerUrl: string;
  photoUrl: string;
};

export type ImageKey =
  | "hero"
  | "electrical"
  | "electronics"
  | "iot"
  | "mechanical"
  | "civil"
  | "architecture"
  | "research"
  | "global"
  | "solar"
  | "team"
  | "pokhara"
  | "workshop";

export const IMAGES = raw as unknown as Record<string, SiteImage>;

export function image(key: ImageKey): SiteImage {
  const value = IMAGES[key];
  if (!value) {
    throw new Error(
      `Missing site image "${key}". Run scripts/fetch-site-images.ps1`,
    );
  }
  return value;
}