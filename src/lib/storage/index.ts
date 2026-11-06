import {
  S3Client,
  PutObjectCommand,
  GetObjectCommand,
  DeleteObjectCommand,
  HeadObjectCommand,
  NotFound,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

const SIGNED_URL_EXPIRY_SECONDS = 60 * 60; // 1 hour
const UPLOAD_URL_EXPIRY_SECONDS = 15 * 60; // 15 minutes

function getEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} is not set. Cloudflare R2 storage is not configured yet.`);
  }
  return value;
}

function getClient() {
  const accountId = getEnv("R2_ACCOUNT_ID");
  return new S3Client({
    region: "auto",
    endpoint: `https://${accountId}.r2.cloudflarestorage.com`,
    credentials: {
      accessKeyId: getEnv("R2_ACCESS_KEY_ID"),
      secretAccessKey: getEnv("R2_SECRET_ACCESS_KEY"),
    },
  });
}

/**
 * Uploads a file to the R2 bucket and returns the object key (not a URL —
 * callers store the key and resolve it to a URL via getDownloadUrl when needed).
 */
export async function uploadFile(
  key: string,
  body: Buffer | Uint8Array,
  contentType?: string
): Promise<string> {
  const client = getClient();
  const bucket = getEnv("R2_BUCKET_NAME");

  await client.send(
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      Body: body,
      ContentType: contentType,
    })
  );

  return key;
}

/**
 * Returns a time-limited signed URL for downloading/viewing a stored file.
 * Submissions are private (only the owning student, their project's teacher,
 * and admin should ever see them), so this always signs rather than assuming
 * a public bucket.
 */
export async function getDownloadUrl(key: string): Promise<string> {
  const client = getClient();
  const bucket = getEnv("R2_BUCKET_NAME");

  return getSignedUrl(client, new GetObjectCommand({ Bucket: bucket, Key: key }), {
    expiresIn: SIGNED_URL_EXPIRY_SECONDS,
  });
}

/**
 * Returns a time-limited signed URL the browser can PUT a file to directly,
 * so large uploads never pass through our server (Server Actions cap request
 * bodies at 1MB, Vercel functions at 4.5MB). ContentLength and ContentType are
 * part of the signature, so R2 rejects an upload that doesn't match what the
 * server approved.
 */
export async function getUploadUrl(
  key: string,
  contentType: string,
  contentLength: number
): Promise<string> {
  const client = getClient();
  const bucket = getEnv("R2_BUCKET_NAME");

  return getSignedUrl(
    client,
    new PutObjectCommand({
      Bucket: bucket,
      Key: key,
      ContentType: contentType,
      ContentLength: contentLength,
    }),
    {
      expiresIn: UPLOAD_URL_EXPIRY_SECONDS,
      signableHeaders: new Set(["content-type", "content-length"]),
    }
  );
}

export async function fileExists(key: string): Promise<boolean> {
  const client = getClient();
  const bucket = getEnv("R2_BUCKET_NAME");

  try {
    await client.send(new HeadObjectCommand({ Bucket: bucket, Key: key }));
    return true;
  } catch (e) {
    if (e instanceof NotFound) return false;
    throw e;
  }
}

export async function deleteFile(key: string): Promise<void> {
  const client = getClient();
  const bucket = getEnv("R2_BUCKET_NAME");

  await client.send(new DeleteObjectCommand({ Bucket: bucket, Key: key }));
}
