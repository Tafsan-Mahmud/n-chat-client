import { uriUser } from "@/public/apiuri/uri";

async function validateMagicBytes(file: File): Promise<boolean> {
    return new Promise((resolve) => {
        const reader = new FileReader();
        reader.onload = (e) => {
            const buf = new Uint8Array(e.target?.result as ArrayBuffer);
            const isJPEG = buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff;
            const isPNG =
                buf[0] === 0x89 &&
                buf[1] === 0x50 &&
                buf[2] === 0x4e &&
                buf[3] === 0x47;
            resolve(isJPEG || isPNG);
        };
        reader.onerror = () => resolve(false);
        reader.readAsArrayBuffer(file.slice(0, 4));
    });
}

// ── Client-side image validation (runs before any network call) ─────────────
export async function validateImageFile(
    file: File
): Promise<{ valid: boolean; error: string }> {
    const MAX_SIZE_MB = 5;
    const ALLOWED_MIME = ["image/jpeg", "image/jpg", "image/png"];

    // 1. MIME type check (can be spoofed, so we also do magic bytes below)
    if (!ALLOWED_MIME.includes(file.type)) {
        return { valid: false, error: "Only JPG, JPEG, and PNG images are allowed." };
    }

    // 2. Extension check — reject anything with a suspicious double extension
    const name = file.name.toLowerCase();
    if (/\.(php|js|html|exe|sh|py|rb|asp|jsp|xml|svg)(\.|$)/.test(name)) {
        return { valid: false, error: "Invalid file name. Suspicious extension detected." };
    }

    // 3. File size
    if (file.size > MAX_SIZE_MB * 1024 * 1024) {
        return { valid: false, error: `Image must be smaller than ${MAX_SIZE_MB} MB.` };
    }

    // 4. Magic bytes — the strongest client-side check
    const realImage = await validateMagicBytes(file);
    if (!realImage) {
        return { valid: false, error: "File content does not match an image. Upload aborted." };
    }

    return { valid: true, error: "" };
}

export async function updateUserProfile(data: FormData) {
  try {
    const res = await fetch(`${uriUser}/update-profile`, {
      method: 'PUT',
      body: data,
      credentials: 'include',
    });

    const result = await res.json();

    if (!res.ok) {
      throw new Error(result.message || 'Profile update failed');
    }

    return result; 

  } catch (error: unknown) {
    const err = error as Error;
    throw new Error(err.message || 'Network error occurred');
  }
}