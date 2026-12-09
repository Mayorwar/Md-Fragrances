import { v2 as cloudinary } from "cloudinary";

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true,
});

export interface UploadResult {
  url: string;
  publicId: string;
  width?: number;
  height?: number;
  format?: string;
}

/**
 * Upload an image (base64 string or data URI) to Cloudinary with automatic optimization
 */
export async function uploadToCloudinary(
  fileBase64OrUrl: string,
  folder = "md-store/products"
): Promise<UploadResult> {
  const isCloudinaryConfigured = Boolean(
    process.env.CLOUDINARY_CLOUD_NAME &&
      process.env.CLOUDINARY_API_KEY &&
      process.env.CLOUDINARY_API_SECRET
  );

  if (!isCloudinaryConfigured) {
    console.warn("Cloudinary credentials not detected in .env. Returning file string or placeholder.");
    return {
      url: fileBase64OrUrl.startsWith("http")
        ? fileBase64OrUrl
        : "/placeholder.svg",
      publicId: `mock_${Date.now()}`,
    };
  }

  try {
    const uploadResponse = await cloudinary.uploader.upload(fileBase64OrUrl, {
      folder,
      resource_type: "image",
      transformation: [
        { quality: "auto:good" },
        { fetch_format: "auto" },
        { width: 1200, crop: "limit" },
      ],
    });

    return {
      url: uploadResponse.secure_url,
      publicId: uploadResponse.public_id,
      width: uploadResponse.width,
      height: uploadResponse.height,
      format: uploadResponse.format,
    };
  } catch (error) {
    console.error("Cloudinary upload failed:", error);
    throw new Error(
      error instanceof Error ? error.message : "Failed to upload image to Cloudinary"
    );
  }
}

export default cloudinary;

export async function uploadBufferToCloudinary(
  buffer: Buffer,
  mimeType: string,
  folder: string,
  resourceType: "image" | "video"
): Promise<UploadResult> {
  const response = await cloudinary.uploader.upload(
    `data:${mimeType};base64,${buffer.toString("base64")}`,
    {
      folder,
      resource_type: resourceType,
      ...(resourceType === "image"
        ? { transformation: [{ quality: "auto:good" }, { fetch_format: "auto" }, { width: 1600, crop: "limit" }] }
        : { eager: [{ quality: "auto:good", fetch_format: "mp4", width: 1600, crop: "limit" }], eager_async: false }),
    }
  );
  return {
    url: response.secure_url,
    publicId: response.public_id,
    width: response.width,
    height: response.height,
    format: response.format,
  };
}
