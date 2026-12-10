import { createHash, createHmac } from "crypto";

const EXTENSIONS: Record<string, string> = {
  "image/jpeg": "jpg",
  "image/jpg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

const MAX_BYTES = 5 * 1024 * 1024;

type R2Config = {
  accountId: string;
  accessKeyId: string;
  secretAccessKey: string;
  bucket: string;
  publicUrl: string;
};

export function getR2Config(): R2Config | null {
  const accountId = process.env.R2_ACCOUNT_ID?.trim();
  const accessKeyId = process.env.R2_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY?.trim();
  const bucket = process.env.R2_BUCKET?.trim();
  const publicUrl = process.env.R2_PUBLIC_URL?.trim()?.replace(/\/+$/, "");

  if (!accountId || !accessKeyId || !secretAccessKey || !bucket || !publicUrl) {
    return null;
  }
  return { accountId, accessKeyId, secretAccessKey, bucket, publicUrl };
}

function sha256Hex(data: Buffer | string): string {
  return createHash("sha256").update(data).digest("hex");
}

function hmacSha256(key: Buffer | string, data: string): Buffer {
  return createHmac("sha256", key).update(data).digest();
}

function signR2Request(params: {
  config: R2Config;
  method: "PUT" | "DELETE";
  key: string;
  payload: Buffer;
  contentType?: string;
  cacheControl?: string;
}) {
  const now = new Date();
  const amzDate = now.toISOString().replace(/[:-]|\.\d{3}/g, "");
  const dateStamp = amzDate.slice(0, 8);
  const host = `${params.config.accountId}.r2.cloudflarestorage.com`;
  const canonicalUri = `/${params.config.bucket}/${params.key.split("/").map(encodeURIComponent).join("/")}`;
  const payloadHash = sha256Hex(params.payload);

  const headers: Record<string, string> = {
    host,
    "x-amz-content-sha256": payloadHash,
    "x-amz-date": amzDate,
  };
  if (params.contentType) headers["content-type"] = params.contentType;
  if (params.cacheControl) headers["cache-control"] = params.cacheControl;

  const sortedKeys = Object.keys(headers).sort();
  const canonicalHeaders = sortedKeys.map((k) => `${k}:${headers[k]}\n`).join("");
  const signedHeaders = sortedKeys.join(";");

  const canonicalRequest = [
    params.method,
    canonicalUri,
    "",
    canonicalHeaders,
    signedHeaders,
    payloadHash,
  ].join("\n");

  const credentialScope = `${dateStamp}/auto/s3/aws4_request`;
  const stringToSign = [
    "AWS4-HMAC-SHA256",
    amzDate,
    credentialScope,
    sha256Hex(canonicalRequest),
  ].join("\n");

  const kDate = hmacSha256(`AWS4${params.config.secretAccessKey}`, dateStamp);
  const kRegion = hmacSha256(kDate, "auto");
  const kService = hmacSha256(kRegion, "s3");
  const kSigning = hmacSha256(kService, "aws4_request");
  const signature = createHmac("sha256", kSigning).update(stringToSign).digest("hex");

  const authorization = `AWS4-HMAC-SHA256 Credential=${params.config.accessKeyId}/${credentialScope}, SignedHeaders=${signedHeaders}, Signature=${signature}`;

  return {
    url: `https://${host}${canonicalUri}`,
    headers: {
      ...headers,
      Authorization: authorization,
    },
  };
}

/**
 * Validates an uploaded image buffer and content-type against supported formats
 * and the 5 MB ceiling, returning the normalized MIME type and file extension.
 */
export function validateImagePayload(
  data: Buffer,
  contentType: string
): { mime: string; ext: string } {
  const normalizedType = contentType.split(";")[0].trim().toLowerCase();
  const ext = EXTENSIONS[normalizedType];
  if (!ext) {
    throw new Error("Unsupported image format. Use JPEG, PNG, or WebP.");
  }
  if (data.length === 0 || data.length > MAX_BYTES) {
    throw new Error("Image must be non-empty and 5 MB or smaller.");
  }
  return {
    mime: normalizedType === "image/jpg" ? "image/jpeg" : normalizedType,
    ext,
  };
}

/**
 * Uploads an image buffer to Cloudflare R2 under `<prefix>/<hash>.<ext>` and
 * returns the public CDN URL. Throws when R2 is unconfigured or invalid input.
 */
export async function uploadImageToR2(params: {
  prefix: string;
  data: Buffer;
  contentType: string;
}): Promise<string> {
  const config = getR2Config();
  if (!config) {
    throw new Error("Cloudflare R2 storage is not configured.");
  }

  const { mime, ext } = validateImagePayload(params.data, params.contentType);

  const hash = sha256Hex(params.data).slice(0, 16);
  const cleanPrefix = params.prefix.replace(/^\/+|\/+$/g, "");
  const key = `${cleanPrefix}/${hash}.${ext}`;
  const cacheControl = "public, max-age=31536000, immutable";

  const signed = signR2Request({
    config,
    method: "PUT",
    key,
    payload: params.data,
    contentType: mime,
    cacheControl,
  });

  const response = await fetch(signed.url, {
    method: "PUT",
    headers: signed.headers,
    body: new Uint8Array(params.data),
  });

  if (!response.ok) {
    throw new Error(`R2 upload failed (${response.status})`);
  }

  return `${config.publicUrl}/${key}`;
}

/**
 * Deletes an object from Cloudflare R2 when `url` belongs to the configured
 * `R2_PUBLIC_URL`. No-ops safely if R2 is not configured or URL is non-R2.
 */
export async function deleteImageFromR2ByUrl(url: string): Promise<void> {
  const config = getR2Config();
  if (!config) return;
  const prefix = `${config.publicUrl}/`;
  if (!url.startsWith(prefix)) return;

  const key = url.slice(prefix.length);
  if (!key) return;

  const signed = signR2Request({
    config,
    method: "DELETE",
    key,
    payload: Buffer.alloc(0),
  });

  await fetch(signed.url, {
    method: "DELETE",
    headers: signed.headers,
  }).catch(() => undefined);
}
