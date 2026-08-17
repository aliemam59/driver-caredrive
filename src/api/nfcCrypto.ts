/**
 * Reproduces src/lib/nfcCrypto.js from the source web app exactly: the
 * backend's processNfcTap function validates tap submissions against an
 * HMAC-SHA256 signature computed with this fixed shared secret. Changing
 * the secret or the signed payload shape (`${uid}:${challenge}`) will make
 * the backend reject every scan.
 */
const SHARED_SECRET = "T4pS3cur3_NFC_Ch4ll3nge_K3y_2024!@#";

function toHex(buffer: ArrayBuffer): string {
  return Array.from(new Uint8Array(buffer))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function signNfcTap(uid: string, challenge: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(SHARED_SECRET),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign("HMAC", key, enc.encode(`${uid}:${challenge}`));
  return toHex(signature);
}
