// ─────────────────────────────────────────────────────────────────────────────
// lib/validateImageFile.ts
//
// Central client-side image validation used across all upload surfaces.
// Import from here — never duplicate this logic in individual pages/APIs.
//
// Usage:
//   import { validateImageFile } from "@/lib/validateImageFile";
//   const { valid, error } = await validateImageFile(file);
// ─────────────────────────────────────────────────────────────────────────────

const MAX_SIZE_MB = 5;

const ALLOWED_MIME = [
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/heic",   // iPhone standard photo format (iOS 11+)
  "image/heif",   // HEIC container variant — same file, different MIME
] as const;

// Human-readable label shown in error messages
const ALLOWED_LABEL = "JPG, JPEG, PNG, or HEIC";

// ── Magic-byte signatures ─────────────────────────────────────────────────────
// We read the first 12 bytes to cover all formats including HEIC (which needs
// bytes 4-11 to identify the ftyp brand).
const MAGIC_BYTE_COUNT = 12;

function detectFormat(buf: Uint8Array): boolean {
  // JPEG: FF D8 FF
  const isJPEG = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  const isPNG =
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47;

  // HEIC / HEIF:
  // Bytes 0-3 = box size (variable, skip)
  // Bytes 4-7 = "ftyp"
  // Bytes 8-11 = brand identifier — one of: heic, heix, hevc, hevx, mif1, msf1, miaf, MiHE
  const ftypBrands = ["heic", "heix", "hevc", "hevx", "mif1", "msf1", "miaf", "MiHE"];
  const ftyp = String.fromCharCode(buf[4], buf[5], buf[6], buf[7]);
  const brand = String.fromCharCode(buf[8], buf[9], buf[10], buf[11]);
  const isHEIC = ftyp === "ftyp" && ftypBrands.includes(brand);

  return isJPEG || isPNG || isHEIC;
}

async function validateMagicBytes(file: File): Promise<boolean> {
  return new Promise((resolve) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const buf = new Uint8Array(e.target?.result as ArrayBuffer);
      resolve(detectFormat(buf));
    };
    reader.onerror = () => resolve(false);
    reader.readAsArrayBuffer(file.slice(0, MAGIC_BYTE_COUNT));
  });
}

// ── Suspicious double-extension pattern ──────────────────────────────────────
// Catches files like: evil.jpg.php  |  shell.png.sh  |  xss.heic.html
const DANGEROUS_EXTENSION_RE =
  /\.(php\d*|js|jsx|ts|tsx|html?|exe|sh|bash|py|rb|asp|aspx|jsp|xml|svg|cgi|pl|cmd|bat|ps1)(\.|$)/i;

// ── Main export ───────────────────────────────────────────────────────────────
export async function validateImageFile(
  file: File
): Promise<{ valid: boolean; error: string }> {

  // 1. MIME type — browser-reported, easy to spoof, so never the only check
  if (!ALLOWED_MIME.includes(file.type as typeof ALLOWED_MIME[number])) {
    return {
      valid: false,
      error: `Only ${ALLOWED_LABEL} images are allowed.`,
    };
  }

  // 2. Double / dangerous extension check
  const name = file.name.toLowerCase();
  if (DANGEROUS_EXTENSION_RE.test(name)) {
    return {
      valid: false,
      error: "Invalid file name. Suspicious extension detected.",
    };
  }

  // 3. File size
  if (file.size > MAX_SIZE_MB * 1024 * 1024) {
    return {
      valid: false,
      error: `Image must be smaller than ${MAX_SIZE_MB} MB.`,
    };
  }

  // 4. Magic bytes — strongest client-side check; reads actual binary content
  const realImage = await validateMagicBytes(file);
  if (!realImage) {
    return {
      valid: false,
      error: "File content does not match a supported image. Upload aborted.",
    };
  }

  return { valid: true, error: "" };
}