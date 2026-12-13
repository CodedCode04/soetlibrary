type SharpModule = typeof import("sharp");

let sharpModulePromise: Promise<SharpModule> | null = null;

async function getSharp() {
  if (!sharpModulePromise) {
    sharpModulePromise = import("sharp").then((mod) => {
      const resolved = (mod as unknown as { default?: SharpModule }).default ?? mod;
      return resolved as SharpModule;
    });
  }
  return sharpModulePromise;
}

const IMAGE_CONFIGS = {
  cover: {
    maxWidth: 800,
    maxHeight: 1200,
    quality: 80,
  },
  index: {
    maxWidth: 900,
    maxHeight: 1200,
    quality: 75,
  },
  profile: {
    maxWidth: 400,
    maxHeight: 400,
    quality: 75,
  },
} as const;

type ImageType = keyof typeof IMAGE_CONFIGS;

function hasValidMagicBytes(buffer: Buffer): boolean {
  if (buffer.length < 12) return false;

  const b0 = buffer[0];
  const b1 = buffer[1];
  const b2 = buffer[2];
  const b3 = buffer[3];

  const isJpeg = b0 === 0xff && b1 === 0xd8 && b2 === 0xff;
  const isPng = b0 === 0x89 && b1 === 0x50 && b2 === 0x4e && b3 === 0x47;
  const isGif = buffer.slice(0, 6).toString("ascii") === "GIF87a"
    || buffer.slice(0, 6).toString("ascii") === "GIF89a";
  const isTiff = (b0 === 0x49 && b1 === 0x49 && b2 === 0x2a && b3 === 0x00)
    || (b0 === 0x4d && b1 === 0x4d && b2 === 0x00 && b3 === 0x2a);
  const isWebp = buffer.slice(0, 4).toString("ascii") === "RIFF"
    && buffer.slice(8, 12).toString("ascii") === "WEBP";

  const ftyp = buffer.slice(4, 8).toString("ascii") === "ftyp";
  const brand = buffer.slice(8, 12).toString("ascii");
  const isHeif = ftyp && ["heic", "heix", "hevc", "hevx", "mif1", "msf1", "heif"].includes(brand);

  return isJpeg || isPng || isGif || isTiff || isWebp || isHeif;
}

export async function processImage(
  fileBuffer: Buffer,
  type: ImageType,
): Promise<{ buffer: Buffer; mimeType: string; sizeKB: number }> {
  // Quick signature check before parsing with sharp.
  if (!hasValidMagicBytes(fileBuffer)) {
    throw new Error("Invalid image data.");
  }

  const config = IMAGE_CONFIGS[type];

  const sharp = await getSharp();
  const metadata = await sharp(fileBuffer).metadata();
  const allowedFormats = ["jpeg", "png", "webp", "tiff", "gif", "heif"];
  if (!metadata.format || !allowedFormats.includes(metadata.format)) {
    throw new Error("Invalid image format. Only JPEG, PNG, WebP, TIFF, GIF, HEIF are accepted.");
  }

  const processed = await sharp(fileBuffer)
    .resize(config.maxWidth, config.maxHeight, {
      fit: "inside",
      withoutEnlargement: true,
    })
    .webp({ quality: config.quality })
    .toBuffer();

  return {
    buffer: processed,
    mimeType: "image/webp",
    sizeKB: Math.round(processed.length / 1024),
  };
}

export async function generateBlurDataURL(fileBuffer: Buffer): Promise<string> {
  const sharp = await getSharp();
  const tiny = await sharp(fileBuffer)
    .resize(10, 10, { fit: "inside" })
    .webp({ quality: 20 })
    .toBuffer();
  return `data:image/webp;base64,${tiny.toString("base64")}`;
}
