export const PRODUCT_COLORS = [
  { name: "Black", labelAr: "أسود", value: "#1F2937" },
  { name: "White", labelAr: "أبيض", value: "#FFFFFF" },
  { name: "Gray", labelAr: "رمادي", value: "#808080" },
  { name: "Red", labelAr: "أحمر", value: "#DC2626" },
  { name: "Blue", labelAr: "أزرق", value: "#2563EB" },
  { name: "Green", labelAr: "أخضر", value: "#15803D" },
  { name: "Yellow", labelAr: "أصفر", value: "#FACC15" },
  { name: "Orange", labelAr: "برتقالي", value: "#EA580C" },
  { name: "Pink", labelAr: "وردي", value: "#DB2777" },
  { name: "Purple", labelAr: "بنفسجي", value: "#7E22CE" },
  { name: "Brown", labelAr: "بني", value: "#92400E" },
  { name: "Beige", labelAr: "بيج", value: "#E8DCCB" },
  { name: "Cream", labelAr: "كريمي", value: "#FFFDD0" },
  { name: "Navy", labelAr: "كحلي", value: "#1E3A8A" },
  { name: "Gold", labelAr: "ذهبي", value: "#C8A24D" },
  { name: "Silver", labelAr: "فضي", value: "#C0C0C0" },
  { name: "Olive", labelAr: "زيتي", value: "#697D18" },
  { name: "Teal", labelAr: "تركوازي", value: "#0F766E" },
];

export function parseCustomProductColor(color) {
  const value = String(color ?? "").trim();
  const separator = value.indexOf("|");
  if (separator < 0) return null;

  const hex = value.slice(0, separator);
  const name = value.slice(separator + 1).trim();
  if (!/^#[\da-f]{6}$/i.test(hex) || !name) return null;

  return { name, value: hex.toUpperCase() };
}

export function createCustomProductColor(name, value) {
  const normalizedName = String(name ?? "").trim();
  const normalizedValue = String(value ?? "").trim().toUpperCase();
  if (
    !normalizedName ||
    normalizedName.length > 60 ||
    !/^#[\da-f]{6}$/i.test(normalizedValue)
  ) {
    return null;
  }

  return `${normalizedValue}|${normalizedName}`;
}

export function normalizeProductColors(colors) {
  const values = Array.isArray(colors)
    ? colors
    : typeof colors === "string"
      ? colors.split(",")
      : [];
  return [
    ...new Set(
      values
        .filter((color) => typeof color === "string")
        .map((color) => color.trim())
        .filter(Boolean),
    ),
  ];
}

export function getProductColorValue(color) {
  const colorName = String(color ?? "").trim();
  const customColor = parseCustomProductColor(colorName);
  if (customColor) return customColor.value;

  const option = PRODUCT_COLORS.find(
    (item) => item.name.toLowerCase() === colorName.toLowerCase(),
  );
  return option?.value ?? colorName;
}

export function getProductColorLabel(color) {
  const colorName = String(color ?? "").trim();
  const customColor = parseCustomProductColor(colorName);
  if (customColor) return customColor.name;

  const option = PRODUCT_COLORS.find(
    (item) => item.name.toLowerCase() === colorName.toLowerCase(),
  );
  return option?.labelAr ?? colorName;
}

export function toggleProductColor(colors, colorName) {
  const currentColors = normalizeProductColors(colors);
  const normalizedName = colorName.toLowerCase();
  const isSelected = currentColors.some(
    (color) => color.toLowerCase() === normalizedName,
  );
  return isSelected
    ? currentColors.filter((color) => color.toLowerCase() !== normalizedName)
    : [...currentColors, colorName];
}
