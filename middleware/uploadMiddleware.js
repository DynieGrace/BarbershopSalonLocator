import multer from "multer";
import path from "path";
import fs from "fs";
import crypto from "crypto";
import { fileURLToPath } from "url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

export const uploadsRoot = path.resolve(__dirname, "..", "uploads");
export const MAX_SHOP_IMAGES = 8;
export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

ensureUploadsReady();

function ensureUploadsReady() {
  fs.mkdirSync(path.join(uploadsRoot, "shops"), { recursive: true });
  fs.mkdirSync(path.join(uploadsRoot, "profiles"), { recursive: true });
}

const allowedMimes = {
  ".jpg": ["image/jpeg", "image/jpg"],
  ".jpeg": ["image/jpeg", "image/jpg"],
  ".png": ["image/png"],
  ".webp": ["image/webp"]
};

function ensureDir(directory) {
  fs.mkdirSync(directory, { recursive: true });
}

function createStorage(subdir) {
  return multer.diskStorage({
    destination(req, file, callback) {
      try {
        const directory = path.join(uploadsRoot, subdir);
        ensureDir(directory);
        callback(null, directory);
      } catch (error) {
        callback(error);
      }
    },
    filename(req, file, callback) {
      const extension = path.extname(file.originalname || "").toLowerCase();
      callback(null, `${subdir}-${Date.now()}-${crypto.randomUUID()}${extension}`);
    }
  });
}

function imageFileFilter(req, file, callback) {
  const extension = path.extname(file.originalname || "").toLowerCase();
  const mime = String(file.mimetype || "").toLowerCase();
  const validMimes = allowedMimes[extension];
  if (!validMimes || !validMimes.includes(mime)) {
    return callback(Object.assign(
      new Error("Only JPG, JPEG, PNG, and WEBP images are allowed."),
      { status: 400, expose: true }
    ));
  }
  callback(null, true);
}

const limits = { fileSize: MAX_IMAGE_BYTES, files: MAX_SHOP_IMAGES, fields: 5 };

const shopImagesMulter = multer({
  storage: createStorage("shops"),
  limits,
  fileFilter: imageFileFilter
}).array("images", MAX_SHOP_IMAGES);

const singleShopImageMulter = multer({
  storage: createStorage("shops"),
  limits,
  fileFilter: imageFileFilter
}).single("image");

const profileImageMulter = multer({
  storage: createStorage("profiles"),
  limits,
  fileFilter: imageFileFilter
}).single("avatar");

function isInsideUploads(absolutePath) {
  const relative = path.relative(uploadsRoot, absolutePath);
  return Boolean(relative) && !relative.startsWith("..") && !path.isAbsolute(relative);
}

export function uploadedImageUrl(file, subdir) {
  return `/uploads/${subdir}/${file.filename}`;
}

export async function validateUploadedImage(file) {
  if (!file?.path) return "Choose an image to upload.";
  let handle;
  try {
    handle = await fs.promises.open(file.path, "r");
    const header = Buffer.alloc(12);
    await handle.read(header, 0, 12, 0);
    const extension = path.extname(file.originalname || "").toLowerCase();
    let valid = false;
    if (extension === ".jpg" || extension === ".jpeg") {
      valid = header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff;
    } else if (extension === ".png") {
      valid = header.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]));
    } else if (extension === ".webp") {
      valid = header.subarray(0, 4).toString("ascii") === "RIFF" &&
        header.subarray(8, 12).toString("ascii") === "WEBP";
    }
    return valid ? "" : "The selected file is not a valid JPG, PNG, or WEBP image.";
  } catch (error) {
    return "The uploaded image could not be read.";
  } finally {
    if (handle) await handle.close().catch(() => {});
  }
}

export function removeUploadedFiles(files = []) {
  for (const file of files) {
    if (file?.path) fs.promises.unlink(file.path).catch(() => {});
  }
}

export async function deleteStoredUpload(imagePath) {
  if (typeof imagePath !== "string" || !imagePath.startsWith("/uploads/")) return;
  const rawRelative = imagePath.slice("/uploads/".length).split(/[?#]/)[0];
  let relative;
  try {
    relative = decodeURIComponent(rawRelative);
  } catch (error) {
    relative = rawRelative;
  }
  const absolute = path.resolve(uploadsRoot, relative);
  if (!isInsideUploads(absolute)) return;
  await fs.promises.unlink(absolute).catch(() => {});
}

function requestFiles(req) {
  return [
    ...(Array.isArray(req.files) ? req.files : []),
    ...(req.file ? [req.file] : [])
  ];
}

function handleUpload(middleware) {
  return (req, res, next) => {
    middleware(req, res, (error) => {
      if (!error) return next();
      removeUploadedFiles(requestFiles(req));
      if (error instanceof multer.MulterError) {
        let message = "Please choose a valid JPG, JPEG, PNG, or WEBP image.";
        if (error.code === "LIMIT_FILE_SIZE") message = "Each image must be 5 MB or smaller.";
        else if (error.code === "LIMIT_FILE_COUNT") message = `You can upload up to ${MAX_SHOP_IMAGES} shop photos.`;
        else if (error.code === "LIMIT_UNEXPECTED_FILE") message = "Use the provided image upload button and choose a JPG, JPEG, PNG, or WEBP image.";
        return res.status(400).json({ error: message });
      }
      if (error.status === 400) return res.status(400).json({ error: error.message });
      return next(error);
    });
  };
}

export const handleShopImagesUpload = handleUpload(shopImagesMulter);
export const handleShopImageReplace = handleUpload(singleShopImageMulter);
export const handleProfileImageUpload = handleUpload(profileImageMulter);
