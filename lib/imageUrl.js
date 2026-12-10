import { BASE_API_URL } from "@/config";

export const CATALOG_IMAGE_FALLBACK = "/catalog-image-fallback.svg";

export function getImageUrl(image, width = 600) {
  const imageUrl = Array.isArray(image) ? image[0] : image;
  if (!imageUrl) return "";

  const source = /^https?:\/\//i.test(imageUrl) || imageUrl.startsWith("blob:")
    ? imageUrl
    : `${BASE_API_URL}/${imageUrl.replace(/^\/+/, "")}`;

  if (!source.includes("res.cloudinary.com/") || !source.includes("/image/upload/")) {
    return source;
  }

  const transformation = `f_auto,q_auto,c_limit,w_${Math.max(1, Math.round(width))}`;
  return source.replace("/image/upload/", `/image/upload/${transformation}/`);
}
