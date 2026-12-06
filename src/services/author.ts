/** In-memory display name of the signed-in user, set by the app shell after sign-in. */
let authorName = "You";
export function setAuthorName(name: string) {
  authorName = name || "You";
}
export function getAuthorName() {
  return authorName;
}
