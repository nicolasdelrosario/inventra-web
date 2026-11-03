const MAX_FILE_SIZE = 10 * 1024 * 1024;

const signatures = {
  "application/pdf": (bytes: Uint8Array) =>
    startsWith(bytes, [0x25, 0x50, 0x44, 0x46, 0x2d]) &&
    contains(bytes, [0x25, 0x25, 0x45, 0x4f, 0x46]),
  "image/png": (bytes: Uint8Array) =>
    startsWith(bytes, [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]) &&
    hasPngEnd(bytes),
  "image/jpeg": (bytes: Uint8Array) =>
    startsWith(bytes, [0xff, 0xd8, 0xff]) &&
    bytes.length >= 4 &&
    bytes[bytes.length - 2] === 0xff &&
    bytes[bytes.length - 1] === 0xd9,
} satisfies Record<string, (bytes: Uint8Array) => boolean>;

export type AttachmentFileValidation =
  | { valid: true; mimeType: keyof typeof signatures }
  | { valid: false; reason: "empty" | "too_large" | "unsupported_type" | "signature_mismatch" };

export function validateAttachmentFile(
  bytes: Uint8Array,
  declaredMimeType: string
): AttachmentFileValidation {
  if (bytes.length === 0) return { valid: false, reason: "empty" };
  if (bytes.length > MAX_FILE_SIZE) return { valid: false, reason: "too_large" };
  if (!Object.hasOwn(signatures, declaredMimeType)) {
    return { valid: false, reason: "unsupported_type" };
  }

  const mimeType = declaredMimeType as keyof typeof signatures;
  return signatures[mimeType](bytes)
    ? { valid: true, mimeType }
    : { valid: false, reason: "signature_mismatch" };
}

function startsWith(bytes: Uint8Array, signature: number[]): boolean {
  return signature.every((byte, index) => bytes[index] === byte);
}

function contains(bytes: Uint8Array, sequence: number[]): boolean {
  return bytes.some((_, index) => sequence.every((byte, offset) => bytes[index + offset] === byte));
}

function hasPngEnd(bytes: Uint8Array): boolean {
  let offset = 8;
  let hasHeader = false;
  let hasImageData = false;
  while (offset + 12 <= bytes.length) {
    const length =
      bytes[offset]! * 0x1000000 +
      bytes[offset + 1]! * 0x10000 +
      bytes[offset + 2]! * 0x100 +
      bytes[offset + 3]!;
    const type = String.fromCharCode(...bytes.subarray(offset + 4, offset + 8));
    const next = offset + 12 + length;
    if (next > bytes.length) return false;
    if (type === "IHDR") {
      if (offset !== 8 || length !== 13) return false;
      hasHeader = true;
    }
    if (type === "IDAT") hasImageData = true;
    if (type === "IEND") return hasHeader && hasImageData && length === 0 && next === bytes.length;
    offset = next;
  }
  return false;
}
