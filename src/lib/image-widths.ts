// Responsive widths served by the custom image loader (`name-<width>.webp`).
// next.config.ts and the admin upload resizer both read these, so they stay in sync.
export const DEVICE_SIZES = [320, 480, 768, 1024, 1440, 1920];
export const IMAGE_SIZES = [96, 160, 240];
export const ALL_IMAGE_WIDTHS = [...IMAGE_SIZES, ...DEVICE_SIZES];
