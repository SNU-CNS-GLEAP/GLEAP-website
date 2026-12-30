// Set an entry to true to publish the page in both languages.
const publicPageVisibility: Partial<Record<string, boolean>> = {
  "/about/dean": false,
  "/legal/privacy": false,
  "/legal/terms": false,
  "/legal/email-rejection": false,
  "/legal/copyright": false,
};

export function isPublicPageVisible(path: string) {
  return publicPageVisibility[path] ?? true;
}
