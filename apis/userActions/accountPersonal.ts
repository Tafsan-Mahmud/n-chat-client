import { uriUser } from "@/public/apiuri/uri";

type PersonalPayload = {
    name: string;
    title: string;
    bio: string;
    image: File | string | null; // File = uploaded photo, string = avatar URL, null = no change
};

// ── Security: validate image magic bytes on the client ──────────────────────
// This prevents a renamed malicious file (e.g., evil.php renamed to evil.jpg)
// from slipping through. We read the first 4 bytes and confirm the real format.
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

// ── API call ─────────────────────────────────────────────────────────────────
// Strategy used by large apps (Instagram, Twitter, etc.):
//   • Send ALL profile fields every time (PUT / full replace).
//   • Only the image field switches between FormData vs JSON depending on
//     whether the user actually chose a new image.
// Why send all fields?  It's simpler, avoids subtle merge bugs, and the
// payload is tiny.  If you prefer PATCH (only changed fields), see the
// comment at the bottom of this file.
export async function personalChange(
    data: PersonalPayload
): Promise<{ success: boolean; message: string }> {
    try {
        let res: Response;

        if (data.image instanceof File) {
            // ── Case 1: User uploaded a real photo → multipart/form-data ─────────
            // Never send a raw file as base64 JSON — it's larger and riskier.
            // FormData lets the server stream the file directly.
            const form = new FormData();
            form.append("name", data.name.trim());
            form.append("title", data.title.trim());
            form.append("bio", data.bio.trim());
            form.append("image", data.image, data.image.name);
            // Note: do NOT set Content-Type header manually — the browser sets it
            // automatically with the correct multipart boundary.
            res = await fetch(`${uriUser}/account/change-personal`, {
                method: "POST",
                body: form,
                credentials: "include",
            });
        } else {
            // ── Case 2: Avatar URL (string) or no image change (null) → JSON ─────
            const body: Record<string, string | null> = {
                name: data.name.trim(),
                title: data.title.trim(),
                bio: data.bio.trim(),
                avatarUrl: typeof data.image === "string" ? data.image : null,
            };

            res = await fetch(`${uriUser}/account/change-personal`, {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(body),
                credentials: "include",
            });
        }

        // ── Rate-limit passthrough ────────────────────────────────────────────
        if (res.status === 429) {
            const d = await res.json();
            return { success: false, message: d.message || "Too many requests. Try again later." };
        }

        // ── Parse response ────────────────────────────────────────────────────
        const result = await res.json();

        if (!res.ok) {
            return { success: false, message: result.message || "Update failed. Please try again." };
        }

        return { success: true, message: result.message || "Profile updated successfully." };

    } catch (err) {
        // Network error, server offline, JSON parse failure, etc.
        const message =
            err instanceof TypeError && err.message.includes("fetch")
                ? "Cannot reach the server. Check your connection."
                : "Something went wrong. Please try again.";
        return { success: false, message };
    }
}

// ─────────────────────────────────────────────────────────────────────────────
// HOW BIG APPS HANDLE PARTIAL UPDATES — quick reference
// ─────────────────────────────────────────────────────────────────────────────
// Option A — PUT (send everything, replace all):
//   Simple, stateless, no merge logic needed. Used when the payload is small
//   (text fields + image).  This is what we do above.
//
// Option B — PATCH (send only changed fields):
//   Track an "initialData" snapshot on mount. On submit, diff against current
//   state and build a payload containing only the changed keys.
//
//   Example diff helper:
//
//   function getDirtyFields<T extends Record<string, unknown>>(
//     initial: T,
//     current: T
//   ): Partial<T> {
//     return Object.keys(current).reduce((acc, key) => {
//       if (current[key] !== initial[key]) acc[key as keyof T] = current[key];
//       return acc;
//     }, {} as Partial<T>);
//   }
//
//   const dirty = getDirtyFields(initialPersonalData, personalData);
//   // dirty = { bio: "new bio" }  ← only what changed
//
//   Then PATCH /account/change-personal with `dirty`.
//   Your backend merges it into the DB record (UPDATE … SET name=$1 WHERE …).
//
// For image files, always use Case 1 (FormData) regardless of strategy,
// because binary data cannot go in a JSON PATCH body cleanly.
// ─────────────────────────────────────────────────────────────────────────────