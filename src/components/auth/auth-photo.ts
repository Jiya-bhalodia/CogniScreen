/**
 * SWAP THE SIGN-IN PHOTO HERE.
 * Put your own photo in src/assets/ (e.g. src/assets/my-photo.jpg) and change the import below.
 * Used by the Sign in, Create account and Forgot password pages.
 */
import photo from "@/assets/sign-in-portrait.jpg.asset.json";

export const AUTH_PHOTO = photo.url;
export const AUTH_PHOTO_ALT =
  "An older woman smiling by a window, holding a cup of tea, with a family member's hand on her shoulder";
/** Which part of the photo stays in view when it is cropped (CSS object-position). */
export const AUTH_PHOTO_FOCUS = "50% 30%";
