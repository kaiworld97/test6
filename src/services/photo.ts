import { documentFor, type InputError } from "../domain/documents";

export function fileError(files: File[]): InputError | null {
  if (!files.length) return "missing";
  if (files.length !== 1 || !["image/png", "image/jpeg"].includes(files[0].type)) return "format";
  return files[0].size > 5 * 1024 * 1024 ? "size" : null;
}

// The preview URL is owned by the input screen, including during decoding.
export async function verifyPhoto(file: File, preview: string): Promise<InputError | null> {
  try {
    const bytes = await file.arrayBuffer();
    const head = new Uint8Array(bytes);
    const magic = file.type === "image/png" ? [137, 80, 78, 71, 13, 10, 26, 10] : [255, 216, 255];
    if (!magic.every((value, i) => head[i] === value)) return "decode";
    const image = new Image();
    image.src = preview;
    try {
      await image.decode();
    } catch {
      return "decode";
    }
    const hash = await crypto.subtle.digest("SHA-256", bytes);
    const hex = Array.from(new Uint8Array(hash), value => value.toString(16).padStart(2, "0")).join("");
    return file.type === "image/png" && hex === documentFor("SYN-01")?.image?.sha256 ? null : "unsupported";
  } catch {
    return "permission";
  }
}
