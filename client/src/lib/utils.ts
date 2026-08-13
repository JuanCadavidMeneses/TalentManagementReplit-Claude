/**
 * Returns the lowercased file extension (without the dot) or "" if none.
 */
export function getFileExtension(name: string): string {
  const idx = name.lastIndexOf(".");
  if (idx < 0 || idx === name.length - 1) return "";
  return name.slice(idx + 1).toLowerCase();
}

/**
 * Returns true if the filename has an image extension.
 */
export function isImageFile(name: string): boolean {
  const ext = getFileExtension(name);
  return ["png", "jpg", "jpeg", "gif", "bmp", "webp", "svg", "tiff", "tif"].includes(ext);
}

/**
 * Returns true if the filename has a PDF extension.
 */
export function isPdfFile(name: string): boolean {
  return getFileExtension(name) === "pdf";
}

/**
 * Formats a byte count into a human-readable string (e.g. "1.2 MB", "340 KB").
 */
export function formatFileSize(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  }
  if (bytes >= 1024) {
    return `${Math.round(bytes / 1024)} KB`;
  }
  return `${bytes} B`;
}
