export const MAX_SHOP_IMAGES = 8;
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const IMAGE_ACCEPT = "image/jpeg,image/png,image/webp";

const ALLOWED_EXTENSIONS = [".jpg", ".jpeg", ".png", ".webp"];
const ALLOWED_MIME_TYPES = ["image/jpeg", "image/jpg", "image/png", "image/webp"];

export function validateImageFileClient(file) {
  if (!file) return "Choose an image file.";
  const name = String(file.name || "This file");
  const match = name.toLowerCase().match(/\.[a-z0-9]+$/);
  const extension = match ? match[0] : "";
  const type = String(file.type || "").toLowerCase();
  if (!ALLOWED_EXTENSIONS.includes(extension) || !ALLOWED_MIME_TYPES.includes(type)) {
    return `${name} must be a JPG, JPEG, PNG, or WEBP image.`;
  }
  if (!Number.isFinite(file.size) || file.size <= 0) {
    return `${name} is empty. Choose another image.`;
  }
  if (file.size > MAX_IMAGE_BYTES) {
    return `${name} is larger than 5 MB. Choose a smaller image.`;
  }
  return "";
}

export function formatFileSize(bytes) {
  const size = Number(bytes) || 0;
  if (size < 1024) return `${size} B`;
  if (size < 1024 * 1024) return `${(size / 1024).toFixed(1)} KB`;
  return `${(size / (1024 * 1024)).toFixed(1)} MB`;
}
