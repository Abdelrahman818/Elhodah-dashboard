"use client";

import { useCallback, useState, useEffect, useRef } from "react";
import Image from "next/image";
import {
  Trash2,
  Edit,
  Plus,
  Upload,
  X,
  Save,
  Eye,
  ImagePlus,
  MoreVertical,
} from "lucide-react";
import { createPortal } from "react-dom";
import { endPoints } from "@/config";
import { toast } from "react-hot-toast";
import { CATALOG_IMAGE_FALLBACK, getImageUrl } from "@/lib/imageUrl";
import { adminFetch, readAdminResponse } from "@/lib/adminFetch";
import {
  createCustomProductColor,
  getProductColorLabel,
  getProductColorValue,
  normalizeProductColors,
  parseCustomProductColor,
  PRODUCT_COLORS,
  toggleProductColor,
} from "@/lib/productColors.mjs";
import { useConfirmation } from "@/components/ConfirmationDialog";

const DEFAULT_PRODUCT_SIZES = ["100cm", "120cm", "160cm", "180cm"];

function getSizes(value) {
  return [...new Set(
    String(value || "")
      .split(",")
      .map((size) => size.trim())
      .filter(Boolean),
  )];
}

function updateSizeOptions(product, sizesValue) {
  const sizes = getSizes(sizesValue);
  const sizePrices = Object.fromEntries(
    sizes.map((size) => [
      size,
      product.sizePrices?.[size] ?? product.price ?? "",
    ]),
  );
  const defaultSize = sizes.length === 1
    ? sizes[0]
    : sizes.includes(product.defaultSize)
      ? product.defaultSize
      : "";
  return { sizes: sizesValue, sizePrices, defaultSize };
}

function getSizePriceMap(product) {
  if (Array.isArray(product.sizePrices) && product.sizePrices.length > 0) {
    return Object.fromEntries(
      product.sizePrices.map(({ size, price }) => [size, String(price)]),
    );
  }
  return Object.fromEntries(
    (Array.isArray(product.size) ? product.size : []).map((size) => [
      size,
      String(product.salePrice ?? product.price ?? ""),
    ]),
  );
}

function getDefaultPrice(product) {
  const sizes = getSizes(product.sizes);
  if (!sizes.length) return product.price;
  const sizePrices = product.sizePrices || {};
  return sizePrices[product.defaultSize] ?? product.price;
}

function isValidPrice(value) {
  return String(value ?? "").trim() !== "" &&
    Number.isFinite(Number(value)) &&
    Number(value) >= 0;
}

function getProductShowcaseUrl(productId) {
  return `https://elhodah.shop/shop/item/${encodeURIComponent(String(productId))}`;
}

function ProductActionsMenu({
  product,
  onToggleProductFlag,
  onEdit,
  onDelete,
}) {
  const [menuPosition, setMenuPosition] = useState(null);
  const buttonRef = useRef(null);
  const menuRef = useRef(null);

  useEffect(() => {
    if (!menuPosition) return undefined;

    const closeOnOutsideClick = (event) => {
      if (
        menuRef.current?.contains(event.target) ||
        buttonRef.current?.contains(event.target)
      ) return;
      setMenuPosition(null);
    };
    const closeOnEscape = (event) => {
      if (event.key !== "Escape") return;
      setMenuPosition(null);
      buttonRef.current?.focus();
    };
    const closeOnViewportChange = () => setMenuPosition(null);

    document.addEventListener("pointerdown", closeOnOutsideClick);
    document.addEventListener("keydown", closeOnEscape);
    window.addEventListener("resize", closeOnViewportChange);
    window.addEventListener("scroll", closeOnViewportChange, true);
    return () => {
      document.removeEventListener("pointerdown", closeOnOutsideClick);
      document.removeEventListener("keydown", closeOnEscape);
      window.removeEventListener("resize", closeOnViewportChange);
      window.removeEventListener("scroll", closeOnViewportChange, true);
    };
  }, [menuPosition]);

  const toggleMenu = (event) => {
    event.stopPropagation();
    if (menuPosition) {
      setMenuPosition(null);
      return;
    }

    const bounds = event.currentTarget.getBoundingClientRect();
    const menuWidth = Math.min(208, window.innerWidth - 16);
    const menuHeight = Math.min(220, window.innerHeight - 16);
    const below = bounds.bottom + 4;
    const preferredTop = below + menuHeight <= window.innerHeight - 8
      ? below
      : bounds.top - menuHeight - 4;
    const top = Math.min(
      Math.max(8, preferredTop),
      window.innerHeight - menuHeight - 8,
    );
    const right = Math.min(
      Math.max(8, window.innerWidth - bounds.right),
      window.innerWidth - menuWidth - 8,
    );
    setMenuPosition({
      top,
      right,
      width: menuWidth,
      maxHeight: menuHeight,
    });
  };

  const runAction = (action) => {
    setMenuPosition(null);
    action();
  };

  return (
    <>
      <button
        ref={buttonRef}
        type="button"
        aria-label={`إجراءات ${product.title}`}
        aria-haspopup="menu"
        aria-expanded={Boolean(menuPosition)}
        onClick={toggleMenu}
        className="flex h-9 w-9 items-center justify-center rounded-lg border border-gray-200 bg-white text-gray-600 transition hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-800 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
      >
        <MoreVertical size={18} aria-hidden="true" />
      </button>
      {menuPosition && typeof document !== "undefined" && createPortal(
        <div
          ref={menuRef}
          role="menu"
          aria-label={`إجراءات ${product.title}`}
          className="fixed z-[100] overflow-y-auto rounded-xl border border-gray-200 bg-white p-1.5 shadow-xl"
          style={{
            top: menuPosition.top,
            right: menuPosition.right,
            width: menuPosition.width,
            maxHeight: menuPosition.maxHeight,
          }}
        >
          <a
            href={getProductShowcaseUrl(product._id)}
            role="menuitem"
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-right text-sm text-gray-700 transition hover:bg-gray-100 focus:bg-gray-100 focus:outline-none"
          >
            <Eye size={15} aria-hidden="true" />
            عرض صفحة المنتج
          </a>
          <div className="my-1 border-t border-gray-100" />
          <button
            type="button"
            role="menuitem"
            onClick={() => runAction(() => onToggleProductFlag(product, "isActive"))}
            className="w-full rounded-lg px-3 py-2 text-right text-sm text-gray-700 transition hover:bg-gray-100 focus:bg-gray-100 focus:outline-none"
          >
            {product.isActive === false ? "تفعيل المنتج" : "تعطيل المنتج"}
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => runAction(() => onToggleProductFlag(product, "stock"))}
            className="w-full rounded-lg px-3 py-2 text-right text-sm text-gray-700 transition hover:bg-gray-100 focus:bg-gray-100 focus:outline-none"
          >
            {product.stock === false ? "إعادة التوفر" : "تحديد كغير متوفر"}
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => runAction(() => onEdit(product))}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-right text-sm text-gray-700 transition hover:bg-gray-100 focus:bg-gray-100 focus:outline-none"
          >
            <Edit size={15} aria-hidden="true" />
            تعديل المنتج
          </button>
          <button
            type="button"
            role="menuitem"
            onClick={() => runAction(() => onDelete(product._id))}
            className="flex w-full items-center gap-2 rounded-lg px-3 py-2 text-right text-sm text-red-700 transition hover:bg-red-50 focus:bg-red-50 focus:outline-none"
          >
            <Trash2 size={15} aria-hidden="true" />
            حذف المنتج
          </button>
        </div>,
        document.body,
      )}
    </>
  );
}

function SizePriceFields({
  sizesValue,
  sizePrices,
  defaultSize,
  onSizesChange,
  onPriceChange,
  onDefaultChange,
}) {
  const sizes = getSizes(sizesValue);
  const selectedSizes = new Set(sizes);
  const customSizes = sizes.filter((size) => !DEFAULT_PRODUCT_SIZES.includes(size));
  const [customSize, setCustomSize] = useState("");

  const toggleSize = (size) => {
    const nextSizes = selectedSizes.has(size)
      ? sizes.filter((selectedSize) => selectedSize !== size)
      : [...sizes, size];
    onSizesChange(nextSizes.join(", "));
  };

  const addCustomSize = () => {
    const normalizedSize = customSize.trim();
    if (
      !normalizedSize ||
      sizes.some((size) => size.toLowerCase() === normalizedSize.toLowerCase())
    ) return;

    onSizesChange([...sizes, normalizedSize].join(", "));
    setCustomSize("");
  };
  const hasDuplicateSize = customSize.trim() &&
    sizes.some((size) => size.toLowerCase() === customSize.trim().toLowerCase());

  return (
    <div className="md:col-span-2 space-y-3">
      <fieldset className="rounded-lg border border-gray-200 bg-white p-3">
        <legend className="px-1 text-sm font-semibold text-gray-700">المقاسات المتاحة</legend>
        <div className="flex flex-wrap gap-2">
          {DEFAULT_PRODUCT_SIZES.map((size) => {
            const selected = selectedSizes.has(size);
            return (
              <button
                key={size}
                type="button"
                aria-pressed={selected}
                onClick={() => toggleSize(size)}
                className={`rounded-full border px-3 py-1.5 text-sm transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 ${
                  selected
                    ? "border-emerald-700 bg-emerald-50 text-emerald-900"
                    : "border-gray-200 text-gray-700 hover:border-gray-400"
                }`}
              >
                {size}
              </button>
            );
          })}
          {customSizes.map((size) => (
            <button
              key={size}
              type="button"
              aria-pressed="true"
              aria-label={`إزالة المقاس المخصص ${size}`}
              onClick={() => toggleSize(size)}
              className="rounded-full border border-emerald-700 bg-emerald-50 px-3 py-1.5 text-sm text-emerald-900 transition hover:bg-red-50 hover:text-red-700 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700"
              title="اضغط لإزالة المقاس"
            >
              {size} ×
            </button>
          ))}
        </div>
        <div className="mt-3 flex flex-wrap items-end gap-2">
          <label className="flex min-w-40 flex-1 flex-col gap-1 text-xs text-gray-600">
            مقاس مخصص جديد
            <input
              type="text"
              value={customSize}
              maxLength={40}
              onChange={(event) => setCustomSize(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  addCustomSize();
                }
              }}
              placeholder="مثال: 140cm"
              className="rounded-md border border-gray-300 px-3 py-2 text-sm text-gray-900"
            />
          </label>
          <button
            type="button"
            onClick={addCustomSize}
            disabled={!customSize.trim() || Boolean(hasDuplicateSize)}
            className="inline-flex h-9 items-center gap-1 rounded-md bg-emerald-700 px-3 text-xs font-medium text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <Plus size={14} aria-hidden="true" />
            إضافة مقاس
          </button>
        </div>
        {hasDuplicateSize && (
          <p role="status" className="mb-0 mt-1 text-xs text-amber-700">
            هذا المقاس موجود بالفعل
          </p>
        )}
      </fieldset>
      {sizes.length > 0 && (
        <fieldset className="rounded-lg border border-gray-200 p-3">
          <legend className="px-1 text-sm font-semibold text-gray-700">
            سعر كل مقاس — حدّد المقاس الافتراضي
          </legend>
          <div className="space-y-2">
            {sizes.map((size) => (
              <div key={size} className="flex flex-wrap items-center gap-3">
                <label className="flex min-w-32 flex-1 items-center gap-2 text-sm text-gray-700">
                  <input
                    type="radio"
                    name={`default-size-${sizesValue}`}
                    value={size}
                    checked={defaultSize === size}
                    onChange={() => onDefaultChange(size)}
                    aria-label={`المقاس الافتراضي ${size}`}
                    className="accent-emerald-700"
                  />
                  {size}
                </label>
                <label className="flex items-center gap-2 text-sm text-gray-600">
                  <span className="sr-only">سعر مقاس {size}</span>
                  <input
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={sizePrices?.[size] ?? ""}
                    onChange={(event) => onPriceChange(size, event.target.value)}
                    aria-label={`سعر مقاس ${size}`}
                    className="w-36 rounded-md border border-gray-300 px-3 py-2 text-gray-900"
                  />
                  جنيه
                </label>
              </div>
            ))}
          </div>
          {sizes.length > 1 && !defaultSize && (
            <p className="mt-2 text-xs text-amber-700">اختر المقاس الافتراضي لعرض سعره في بطاقات المنتجات.</p>
          )}
        </fieldset>
      )}
    </div>
  );
}

function ColorPalette({ colors, onChange, label, compact = false }) {
  const [customColors, setCustomColors] = useState(() =>
    normalizeProductColors(colors).filter(parseCustomProductColor),
  );
  const [customColorName, setCustomColorName] = useState("");
  const [customColorValue, setCustomColorValue] = useState("#C3A56A");
  const additionalColors = [
    ...new Set([
      ...customColors,
      ...colors.filter(
        (color) =>
          !PRODUCT_COLORS.some(
            (option) => option.name.toLowerCase() === color.toLowerCase(),
          ),
      ),
    ]),
  ].map((name) => ({
    name,
    labelAr: getProductColorLabel(name),
    value: getProductColorValue(name),
  }));
  const options = [...PRODUCT_COLORS, ...additionalColors];
  const createdColor = createCustomProductColor(customColorName, customColorValue);
  const normalizedCustomName = customColorName.trim().toLowerCase();
  const hasDuplicateName = options.some(
    (color) => {
      const customColor = parseCustomProductColor(color.name);
      const optionNames = [customColor?.name ?? color.name, color.labelAr].filter(Boolean);
      return optionNames.some((name) => name.toLowerCase() === normalizedCustomName);
    },
  );

  const toggleColor = (name) => {
    onChange(toggleProductColor(colors, name));
  };

  const addCustomColor = () => {
    if (!createdColor || hasDuplicateName) return;

    setCustomColors((current) => [...current, createdColor]);
    onChange(toggleProductColor(colors, createdColor));
    setCustomColorName("");
  };

  return (
    <fieldset
      className={`min-w-0 rounded-lg border border-gray-200 bg-white p-3 ${
        compact ? "max-w-sm" : "md:col-span-2"
      }`}
    >
      <legend className="px-1 text-sm font-semibold text-gray-700">{label}</legend>
      <div className="flex flex-wrap gap-2">
        {options.map((color) => {
          const selected = colors.some(
            (value) => value.toLowerCase() === color.name.toLowerCase(),
          );
          return (
            <button
              key={color.name}
              type="button"
              aria-label={`${color.labelAr ?? color.name}${selected ? " (محدد)" : ""}`}
              aria-pressed={selected}
              title={color.labelAr ?? color.name}
              onClick={() => toggleColor(color.name)}
              className={`inline-flex items-center gap-1.5 rounded-full border px-2 py-1 text-xs transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 ${
                selected
                  ? "border-emerald-700 bg-emerald-50 text-emerald-900"
                  : "border-gray-200 text-gray-700 hover:border-gray-400"
              }`}
            >
              <span
                aria-hidden="true"
                className="h-5 w-5 shrink-0 rounded-full border border-black/15"
                style={{ backgroundColor: color.value }}
              />
              {color.labelAr ?? color.name}
            </button>
          );
        })}
      </div>
      <div className="mt-3 flex flex-wrap items-end gap-2">
        <label className="flex min-w-36 flex-1 flex-col gap-1 text-xs text-gray-600">
          اسم اللون الجديد
          <input
            type="text"
            value={customColorName}
            maxLength={60}
            onChange={(event) => setCustomColorName(event.target.value)}
            placeholder="مثال: أزرق سماوي"
            className="min-w-0 rounded-md border border-gray-300 px-2 py-1.5 text-sm text-gray-900"
          />
        </label>
        <label className="flex flex-col gap-1 text-xs text-gray-600">
          اختر اللون
          <input
            type="color"
            value={customColorValue}
            onChange={(event) => setCustomColorValue(event.target.value)}
            aria-label="قيمة اللون الجديد"
            className="h-9 w-12 cursor-pointer rounded border border-gray-300 bg-white p-1"
          />
        </label>
        <button
          type="button"
          onClick={addCustomColor}
          disabled={!createdColor || hasDuplicateName}
          className="inline-flex h-9 items-center gap-1 rounded-md bg-emerald-700 px-3 text-xs font-medium text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus size={14} aria-hidden="true" />
          إضافة
        </button>
      </div>
      {hasDuplicateName && customColorName.trim() && (
        <p role="status" className="mb-0 mt-1 text-xs text-amber-700">
          يوجد لون بهذا الاسم بالفعل
        </p>
      )}
      <p className="mb-0 mt-2 text-xs text-gray-500">
        اختر لوناً أو أكثر، أو أنشئ لوناً باسم مخصص
      </p>
    </fieldset>
  );
}

export default function ProductsAdmin() {
  const { requestConfirmation, confirmationDialog } = useConfirmation();
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showCreateForm, setShowCreateForm] = useState(false);

  const [newProduct, setNewProduct] = useState({
    title: "",
    price: "",
    category: "",
    desc: "",
    sizes: "",
    sizePrices: {},
    defaultSize: "",
    colors: [],
    isFeatured: false,
  });
  const [newImages, setNewImages] = useState([]);
  const [newImagesPreview, setNewImagesPreview] = useState([]);

  const [editingId, setEditingId] = useState(null);
  const [editingProduct, setEditingProduct] = useState(null);
  const [editingImages, setEditingImages] = useState([]);
  const [editingImagesPreview, setEditingImagesPreview] = useState([]);
  const [replacementImage, setReplacementImage] = useState(null);
  const [replacementImageIndex, setReplacementImageIndex] = useState(null);
  const [replacementImagePreview, setReplacementImagePreview] = useState("");
  const [editingPreviewIndex, setEditingPreviewIndex] = useState(0);
  const [isUpdating, setIsUpdating] = useState(false);
  const activePreviewUrls = useRef(new Set());

  const createPreviewUrl = (file) => {
    const url = URL.createObjectURL(file);
    activePreviewUrls.current.add(url);
    return url;
  };

  const revokePreviewUrl = (url) => {
    if (!url || !activePreviewUrls.current.has(url)) return;
    URL.revokeObjectURL(url);
    activePreviewUrls.current.delete(url);
  };

  useEffect(() => () => {
    activePreviewUrls.current.forEach((url) => URL.revokeObjectURL(url));
    activePreviewUrls.current.clear();
  }, []);

  // Fetch products and categories
  const fetchData = useCallback(async () => {
    setError(null);
    try {
      setLoading(true);
      const allProducts = [];
      let pageToLoad = 1;
      let hasMore = true;
      while (hasMore) {
        const productsRes = await adminFetch(
          `${endPoints.products}?page=${pageToLoad}&limit=100`,
        );
        const productsJson = await readAdminResponse(productsRes);
        if (!productsRes.ok || !productsJson.successful || !Array.isArray(productsJson.data)) {
          throw new Error(productsJson.msg || "Failed to fetch products");
        }
        allProducts.push(...productsJson.data);
        hasMore = productsJson.pagination?.hasMore === true;
        pageToLoad += 1;
      }

      const categoriesRes = await adminFetch(endPoints.categories());
      const categoriesJson = await readAdminResponse(categoriesRes);
      if (!categoriesRes.ok || !categoriesJson.successful || !Array.isArray(categoriesJson.data)) {
        throw new Error(categoriesJson.msg || "Failed to fetch categories");
      }

      setProducts(allProducts);
      setCategories(categoriesJson.data);
    } catch (err) {
      console.error(err);
      setError(err.message || "Failed to fetch data");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(fetchData);
  }, [fetchData]);

  // Handle Image Selection
  const handleImageChange = (e, isEditing = false) => {
    const files = Array.from(e.target.files);
    if (files.length > 0) {
      const previews = files.map(createPreviewUrl);
      if (isEditing) {
        setEditingImages([...editingImages, ...files]);
        setEditingImagesPreview([...editingImagesPreview, ...previews]);
        if ((editingProduct.images?.length || 0) === 0 && editingImages.length === 0) {
          setEditingPreviewIndex(0);
        }
      } else {
        setNewImages([...newImages, ...files]);
        setNewImagesPreview([...newImagesPreview, ...previews]);
      }
    }
    e.target.value = "";
  };

  const removeNewImage = (index) => {
    revokePreviewUrl(newImagesPreview[index]);
    const updatedImages = [...newImages];
    updatedImages.splice(index, 1);
    setNewImages(updatedImages);

    const updatedPreviews = [...newImagesPreview];
    updatedPreviews.splice(index, 1);
    setNewImagesPreview(updatedPreviews);
  };

  const removeEditingImage = (index) => {
    revokePreviewUrl(editingImagesPreview[index]);
    const updatedImages = [...editingImages];
    updatedImages.splice(index, 1);
    setEditingImages(updatedImages);

    const updatedPreviews = [...editingImagesPreview];
    updatedPreviews.splice(index, 1);
    setEditingImagesPreview(updatedPreviews);
    const removedPreviewIndex = (editingProduct.images?.length || 0) + index;
    setEditingPreviewIndex((current) => (
      current === removedPreviewIndex
        ? Math.max(0, removedPreviewIndex - 1)
        : current > removedPreviewIndex
          ? current - 1
          : current
    ));
  };

  const handleReplacementImageChange = (event, index) => {
    const file = event.target.files?.[0];
    if (file) {
      revokePreviewUrl(replacementImagePreview);
      setReplacementImagePreview(createPreviewUrl(file));
      setReplacementImage(file);
      setReplacementImageIndex(index);
      setEditingPreviewIndex(index);
    }
    event.target.value = "";
  };

  const handleDeleteImage = async (productId, index) => {
    const confirmed = await requestConfirmation({
      title: "Delete product image?",
      message: "Are you sure you want to delete this product image?",
      confirmLabel: "Delete",
      cancelLabel: "Cancel",
      variant: "danger",
    });
    if (!confirmed) return;

    try {
      const response = await adminFetch(`${endPoints.products}/${productId}/images/${index}`, {
        method: "DELETE",
        credentials: "include",
      });
      const json = await response.json();
      if (!json.successful) {
        toast.error(json.msg || "Failed to delete product image");
        return;
      }

      setProducts((current) => current.map((product) => (
        product._id === productId ? json.data : product
      )));
      if (editingId === productId) {
        setEditingProduct((current) => ({ ...current, ...json.data }));
        setEditingPreviewIndex((current) => (
          current === index ? Math.max(0, index - 1) : current > index ? current - 1 : current
        ));
        if (replacementImageIndex === index) {
          revokePreviewUrl(replacementImagePreview);
          setReplacementImage(null);
          setReplacementImageIndex(null);
          setReplacementImagePreview("");
        } else if (replacementImageIndex > index) {
          setReplacementImageIndex(replacementImageIndex - 1);
        }
      }
      toast.success(json.cleanupPending
        ? "Image removed; Cloudinary cleanup is pending"
        : "Image deleted successfully");
    } catch (err) {
      console.error(err);
      toast.error("An error occurred");
    }
  };

  // Add Product
  const handleAdd = async () => {
    const sizesArray = getSizes(newProduct.sizes);
    const defaultPrice = getDefaultPrice(newProduct);
    if (
      !newProduct.title.trim() ||
      !newProduct.category ||
      (sizesArray.length
        ? !newProduct.defaultSize ||
          sizesArray.some((size) => !isValidPrice(newProduct.sizePrices[size]))
        : !isValidPrice(newProduct.price))
    ) {
      toast.error("يرجى إدخال بيانات المنتج وسعر صالح لكل مقاس واختيار المقاس الافتراضي");
      return;
    }

    try {
      const formData = new FormData();
      formData.append("title", newProduct.title);
      formData.append("price", defaultPrice);
      formData.append("category", newProduct.category);
      formData.append("desc", newProduct.desc || "");
      formData.append("isFeatured", newProduct.isFeatured);

      // Handle arrays for sizes and colors
      const colorsArray = normalizeProductColors(newProduct.colors);

      formData.append("sizes", JSON.stringify(sizesArray));
      formData.append("sizePrices", JSON.stringify(
        sizesArray.map((size) => ({ size, price: Number(newProduct.sizePrices[size]) })),
      ));
      formData.append("defaultSize", newProduct.defaultSize);
      formData.append("colors", JSON.stringify(colorsArray));

      newImages.forEach((image) => {
        formData.append("images", image);
      });

      const res = await adminFetch(endPoints.products, {
        method: "POST",
        body: formData,
        credentials: "include",
      });

      const json = await res.json();

      if (json.successful) {
        setNewProduct({
          title: "",
          price: "",
          category: "",
          desc: "",
          sizes: "",
          sizePrices: {},
          defaultSize: "",
          colors: [],
          isFeatured: false,
        });
        setShowCreateForm(false);
        newImagesPreview.forEach(revokePreviewUrl);
        setNewImages([]);
        setNewImagesPreview([]);
        fetchData();
        toast.success("Product added successfully");
      } else {
        toast.error(json.msg || "Failed to add product");
      }
    } catch (err) {
      console.error(err);
      toast.error("An error occurred");
    }
  };

  // Start Editing
  const handleEdit = (product) => {
    editingImagesPreview.forEach(revokePreviewUrl);
    revokePreviewUrl(replacementImagePreview);
    setEditingId(product._id);
    setEditingProduct({
      ...product,
      sizes: Array.isArray(product.size) ? product.size.join(", ") : product.size,
      sizePrices: getSizePriceMap(product),
      defaultSize: product.defaultSize || product.size?.[0] || "",
      colors: normalizeProductColors(product.colors),
    });
    setEditingImages([]);
    setEditingImagesPreview([]);
    setReplacementImage(null);
    setReplacementImageIndex(null);
    setReplacementImagePreview("");
    setEditingPreviewIndex(0);
  };

  // Cancel Editing
  const handleCancelEdit = () => {
    editingImagesPreview.forEach(revokePreviewUrl);
    revokePreviewUrl(replacementImagePreview);
    setEditingId(null);
    setEditingProduct(null);
    setEditingImages([]);
    setEditingImagesPreview([]);
    setReplacementImage(null);
    setReplacementImageIndex(null);
    setReplacementImagePreview("");
    setEditingPreviewIndex(0);
  };

  // Update Product
  const handleUpdate = async () => {
    if (!editingProduct || isUpdating) return;
    const sizesArray = getSizes(editingProduct.sizes);
    if (
      !editingProduct.title?.trim() ||
      !editingProduct.category ||
      (sizesArray.length
        ? !editingProduct.defaultSize ||
          sizesArray.some((size) => !isValidPrice(editingProduct.sizePrices[size]))
        : !isValidPrice(editingProduct.price))
    ) {
      toast.error("يرجى إدخال اسم المنتج والتصنيف وسعر صالح لكل مقاس واختيار المقاس الافتراضي");
      return;
    }
    setIsUpdating(true);
    try {
      const formData = new FormData();
      formData.append("title", editingProduct.title);
      formData.append("price", getDefaultPrice(editingProduct));
      formData.append("category", editingProduct.category);
      formData.append("desc", editingProduct.desc || "");
      formData.append("isFeatured", editingProduct.isFeatured);

      // Handle arrays for sizes and colors
      const colorsArray = normalizeProductColors(editingProduct.colors);

      formData.append("sizes", JSON.stringify(sizesArray));
      formData.append("sizePrices", JSON.stringify(
        sizesArray.map((size) => ({ size, price: Number(editingProduct.sizePrices[size]) })),
      ));
      formData.append("defaultSize", editingProduct.defaultSize);
      formData.append("colors", JSON.stringify(colorsArray));

      if (replacementImage) {
        formData.append("replaceImageIndex", replacementImageIndex);
        formData.append("images", replacementImage);
      }
      editingImages.forEach((image) => {
        formData.append("images", image);
      });

      const res = await adminFetch(endPoints.products + `/${editingId}`, {
        method: "PATCH",
        body: formData,
        credentials: "include",
      });

      const json = await res.json();

      if (json.successful) {
        handleCancelEdit();
        fetchData();
        toast.success(json.cleanupPending
          ? "Product updated; Cloudinary cleanup is pending"
          : "Product updated successfully");
      } else {
        toast.error(json.msg || "Failed to update product");
      }
    } catch (err) {
      console.error(err);
      toast.error("An error occurred");
    } finally {
      setIsUpdating(false);
    }
  };

  const handleToggleProductFlag = async (product, field) => {
    const nextValue = !product[field];
    const formData = new FormData();
    formData.append(field, String(nextValue));
    try {
      const response = await adminFetch(`${endPoints.products}/${product._id}`, {
        method: "PATCH",
        body: formData,
        credentials: "include",
      });
      const json = await response.json();
      if (!response.ok || !json.successful) {
        throw new Error(json.msg || "Failed to update product status");
      }
      setProducts((current) => current.map((item) => (
        item._id === product._id ? json.data : item
      )));
      const message = field === "stock"
        ? (nextValue ? "Product marked in stock" : "Product marked sold out")
        : (nextValue ? "Product enabled" : "Product disabled");
      toast.success(message);
    } catch (err) {
      console.error(err);
      toast.error(err.message || "Unable to update product status");
    }
  };

  // Delete Product
  const handleDelete = async (id) => {
    const confirmed = await requestConfirmation({
      title: "Delete product?",
      message: "Are you sure you want to delete this product?",
      confirmLabel: "Delete",
      cancelLabel: "Cancel",
      variant: "danger",
    });
    if (!confirmed) return;

    try {
      const res = await adminFetch(endPoints.products + `/${id}`, {
        method: "DELETE",
        credentials: "include",
      });

      const json = await res.json();

      if (json.successful) {
        setProducts((current) => current.filter((product) => product._id !== id));
        await fetchData();
        toast.success(json.cleanupPending
          ? "Product deleted; Cloudinary cleanup is pending"
          : "Product deleted successfully");
      } else {
        toast.error(json.msg || "Failed to delete product");
      }
    } catch (err) {
      console.error(err);
      toast.error("An error occurred");
    }
  };

  const editingPreviewImages = editingProduct
    ? [
        ...(editingProduct.images || []).map((image, index) => (
          replacementImageIndex === index && replacementImagePreview
            ? replacementImagePreview
            : getImageUrl(image, 720) || CATALOG_IMAGE_FALLBACK
        )),
        ...editingImagesPreview,
      ]
    : [];
  const selectedEditingPreview = editingPreviewImages[editingPreviewIndex]
    || editingPreviewImages[0]
    || CATALOG_IMAGE_FALLBACK;

  if (loading) return <div className="p-6">Loading...</div>;

  return (
    <>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold">إدارة المنتجات</h1>
        <button
          type="button"
          onClick={() => setShowCreateForm((open) => !open)}
          aria-expanded={showCreateForm}
          className="flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 text-white transition hover:bg-emerald-800"
        >
          {showCreateForm ? <X size={16} /> : <Plus size={16} />}
          {showCreateForm ? "إلغاء" : "إضافة منتج"}
        </button>
      </div>

      {error && (
        <div className="admin-error-banner" role="alert">
          <span>{error}</span>
          <button type="button" onClick={fetchData}>إعادة المحاولة</button>
        </div>
      )}

      {/* Add Product Form */}
      {showCreateForm && <div className="bg-white p-6 rounded-xl shadow-md mb-6">
        <h2 className="text-lg font-semibold mb-4">أضف منتج جديد</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
          <input
            type="text"
            placeholder="اسم المنتج"
            className="border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            value={newProduct.title}
            onChange={(e) => setNewProduct({ ...newProduct, title: e.target.value })}
          />
          {getSizes(newProduct.sizes).length === 0 && (
            <label className="flex flex-col gap-1 text-sm text-gray-700">
              السعر
              <input
                type="number"
                min="0"
                step="0.01"
                value={newProduct.price}
                onChange={(event) => setNewProduct({ ...newProduct, price: event.target.value })}
                className="rounded-lg border border-gray-300 px-4 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-600"
              />
            </label>
          )}
          <select
            className="border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            value={newProduct.category}
            onChange={(e) => setNewProduct({ ...newProduct, category: e.target.value })}
          >
            <option value="">اختر التصنيف</option>
            {categories.filter((cat) => cat.isActive !== false).map((cat) => (
              <option key={cat._id} value={cat.name}>{cat.name}</option>
            ))}
          </select>
          <SizePriceFields
            sizesValue={newProduct.sizes}
            sizePrices={newProduct.sizePrices}
            defaultSize={newProduct.defaultSize}
            onSizesChange={(sizes) => setNewProduct((current) => ({
              ...current,
              ...updateSizeOptions(current, sizes),
            }))}
            onPriceChange={(size, price) => setNewProduct((current) => ({
              ...current,
              sizePrices: { ...current.sizePrices, [size]: price },
              ...(current.defaultSize === size ? { price } : {}),
            }))}
            onDefaultChange={(defaultSize) => setNewProduct((current) => ({
              ...current,
              defaultSize,
              price: current.sizePrices[defaultSize] ?? current.price,
            }))}
          />
          <ColorPalette
            label="الألوان المتاحة"
            colors={newProduct.colors}
            onChange={(colors) => setNewProduct({ ...newProduct, colors })}
          />
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="isFeatured"
              checked={newProduct.isFeatured}
              onChange={(e) => setNewProduct({ ...newProduct, isFeatured: e.target.checked })}
              className="w-5 h-5"
            />
            <label htmlFor="isFeatured">منتج مميز</label>
          </div>
        </div>
        <textarea
          placeholder="وصف المنتج"
          className="w-full border border-gray-300 rounded-lg px-4 py-2 mb-4 focus:outline-none focus:ring-2 focus:ring-emerald-600"
          value={newProduct.desc}
          onChange={(e) => setNewProduct({ ...newProduct, desc: e.target.value })}
          rows="3"
        ></textarea>

        <div className="mb-4">
          <div className="relative inline-block">
            <input
              type="file"
              id="new-prod-images"
              className="hidden"
              accept="image/jpeg,image/png,image/webp"
              multiple
              onChange={(e) => handleImageChange(e, false)}
            />
            <label
              htmlFor="new-prod-images"
              className="cursor-pointer flex items-center gap-2 bg-gray-100 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-200 transition border border-gray-300"
            >
              <Upload size={16} />
              رفع صور
            </label>
          </div>

          {newImagesPreview.length > 0 && (
            <div className="flex gap-2 mt-2 overflow-x-auto pb-2">
              {newImagesPreview.map((src, index) => (
                <div key={index} className="relative shrink-0">
                  <img
                    src={src}
                    alt={`Preview ${index}`}
                    className="h-20 w-20 object-cover rounded-lg border border-gray-200"
                  />
                  <button
                    onClick={() => removeNewImage(index)}
                    className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600"
                  >
                    <X size={12} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        <button
          onClick={handleAdd}
          className="flex items-center gap-2 bg-emerald-700 text-white px-6 py-2 rounded-lg hover:bg-emerald-800 transition"
        >
          <Plus size={16} />
          إضافة المنتج
        </button>
      </div>}

      {editingProduct && (
        <div className="fixed inset-0 z-[70] overflow-y-auto bg-slate-950/60 p-3 backdrop-blur-sm sm:p-6">
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-product-title"
            dir="rtl"
            className="mx-auto max-w-7xl overflow-hidden rounded-2xl bg-gray-50 shadow-2xl"
          >
            <header className="flex items-center justify-between gap-4 border-b border-gray-200 bg-white px-5 py-4 sm:px-7">
              <div className="min-w-0">
                <p className="mb-1 text-xs font-semibold tracking-wide text-emerald-700">إدارة المنتجات / تعديل</p>
                <h2 id="edit-product-title" className="truncate text-xl font-bold text-gray-900 sm:text-2xl">
                  تعديل بيانات المنتج
                </h2>
                <p className="mt-1 truncate text-sm text-gray-500">{editingProduct.title || "منتج جديد"}</p>
              </div>
              <button
                type="button"
                onClick={handleCancelEdit}
                disabled={isUpdating}
                aria-label="إغلاق محرر المنتج"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-gray-200 text-gray-500 transition hover:bg-gray-100 hover:text-gray-900 disabled:opacity-50"
              >
                <X size={20} aria-hidden="true" />
              </button>
            </header>

            <div className="grid gap-5 p-4 sm:p-6 lg:grid-cols-[minmax(0,1fr)_minmax(360px,0.9fr)]">
              <aside className="order-1 min-w-0 rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
                <div className="mb-4 flex items-center gap-2">
                  <Eye size={18} className="text-emerald-700" aria-hidden="true" />
                  <div>
                    <h3 className="font-bold text-gray-900">معاينة العميل</h3>
                    <p className="text-xs text-gray-500">تتحدث مباشرة مع تغييراتك</p>
                  </div>
                </div>

                <div className="overflow-hidden rounded-xl border border-gray-100 bg-white">
                  <div className="relative aspect-[4/3] bg-gray-50">
                    <Image
                      src={selectedEditingPreview}
                      alt={editingProduct.title || "معاينة المنتج"}
                      fill
                      sizes="(max-width: 1024px) 100vw, 45vw"
                      unoptimized
                      className="object-contain"
                      onError={(event) => { event.currentTarget.src = CATALOG_IMAGE_FALLBACK; }}
                    />
                    {editingProduct.isFeatured && (
                      <span className="absolute right-3 top-3 rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-900">
                        منتج مميز
                      </span>
                    )}
                  </div>
                  {editingPreviewImages.length > 1 && (
                    <div className="flex gap-2 overflow-x-auto border-t border-gray-100 p-3">
                      {editingPreviewImages.map((src, index) => (
                        <button
                          key={`${src}-${index}`}
                          type="button"
                          onClick={() => setEditingPreviewIndex(index)}
                          aria-label={`معاينة الصورة ${index + 1}`}
                          aria-pressed={editingPreviewIndex === index}
                          className={`relative h-14 w-14 shrink-0 overflow-hidden rounded-lg border-2 bg-white transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-700 ${
                            editingPreviewIndex === index ? "border-emerald-700" : "border-gray-200"
                          }`}
                        >
                          <Image
                            src={src}
                            alt=""
                            fill
                            sizes="56px"
                            unoptimized
                            className="object-cover"
                            onError={(event) => { event.currentTarget.src = CATALOG_IMAGE_FALLBACK; }}
                          />
                        </button>
                      ))}
                    </div>
                  )}
                  <div className="space-y-3 p-4">
                    <p className="text-sm font-medium text-gray-500">{editingProduct.category || "التصنيف"}</p>
                    <h3 className="text-xl font-bold text-gray-900">
                      {editingProduct.title || "اسم المنتج"}
                    </h3>
                    <p className="line-clamp-4 whitespace-pre-wrap text-sm leading-6 text-gray-600">
                      {editingProduct.desc || "أضف وصفاً ليساعد العميل على معرفة تفاصيل المنتج."}
                    </p>
                    <p className="text-xl font-bold text-emerald-800">
                      {getDefaultPrice(editingProduct)
                        ? `${getDefaultPrice(editingProduct)} جنيه`
                        : "السعر"}
                    </p>
                    {editingProduct.sizes && (
                      <div className="flex flex-wrap gap-2">
                        {editingProduct.sizes.split(",").map((size) => size.trim()).filter(Boolean).map((size) => (
                          <span key={size} className="rounded-md border border-gray-200 px-2.5 py-1 text-xs text-gray-700">
                            {size}
                          </span>
                        ))}
                      </div>
                    )}
                    {editingProduct.colors?.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {editingProduct.colors.map((color) => (
                          <span
                            key={color}
                            title={getProductColorLabel(color)}
                            className="h-6 w-6 rounded-full border border-black/15"
                            style={{ backgroundColor: getProductColorValue(color) }}
                          />
                        ))}
                      </div>
                    )}
                    <div className="flex flex-wrap gap-2 border-t border-gray-100 pt-3">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                        editingProduct.isActive === false
                          ? "bg-gray-100 text-gray-700"
                          : "bg-emerald-100 text-emerald-800"
                      }`}>
                        {editingProduct.isActive === false ? "غير منشور" : "متاح للعرض"}
                      </span>
                      <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                        editingProduct.stock === false
                          ? "bg-red-100 text-red-800"
                          : "bg-blue-100 text-blue-800"
                      }`}>
                        {editingProduct.stock === false ? "نفد المخزون" : "متوفر"}
                      </span>
                    </div>
                  </div>
                </div>
              </aside>

              <div className="order-2 min-w-0 space-y-5">
                <section className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
                  <div className="mb-4">
                    <h3 className="font-bold text-gray-900">بيانات المنتج</h3>
                    <p className="mt-1 text-xs text-gray-500">عدّل المعلومات وشاهد أثرها في المعاينة مباشرة.</p>
                  </div>
                  <div className="grid gap-4 sm:grid-cols-2">
                    <label className="flex flex-col gap-1.5 text-sm font-medium text-gray-700">
                      اسم المنتج
                      <input
                        type="text"
                        required
                        value={editingProduct.title}
                        onChange={(event) => setEditingProduct({ ...editingProduct, title: event.target.value })}
                        className="rounded-lg border border-gray-300 px-3 py-2.5 text-gray-900 outline-none transition focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15"
                      />
                    </label>
                    {getSizes(editingProduct.sizes).length === 0 && (
                      <label className="flex flex-col gap-1.5 text-sm font-medium text-gray-700">
                        السعر
                        <div className="relative">
                          <input
                            type="number"
                            min="0"
                            step="0.01"
                            value={editingProduct.price}
                            onChange={(event) => setEditingProduct({ ...editingProduct, price: event.target.value })}
                            className="w-full rounded-lg border border-gray-300 px-3 py-2.5 pl-14 text-gray-900 outline-none transition focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15"
                          />
                          <span className="absolute left-3 top-1/2 -translate-y-1/2 text-xs text-gray-500">جنيه</span>
                        </div>
                      </label>
                    )}
                    <label className="flex flex-col gap-1.5 text-sm font-medium text-gray-700">
                      التصنيف
                      <select
                        required
                        value={editingProduct.category}
                        onChange={(event) => setEditingProduct({ ...editingProduct, category: event.target.value })}
                        className="rounded-lg border border-gray-300 bg-white px-3 py-2.5 text-gray-900 outline-none transition focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15"
                      >
                        <option value="">اختر التصنيف</option>
                        {categories.map((category) => (
                          <option key={category._id} value={category.name}>{category.name}</option>
                        ))}
                      </select>
                    </label>
                    <SizePriceFields
                      sizesValue={editingProduct.sizes || ""}
                      sizePrices={editingProduct.sizePrices}
                      defaultSize={editingProduct.defaultSize}
                      onSizesChange={(sizes) => setEditingProduct((current) => ({
                        ...current,
                        ...updateSizeOptions(current, sizes),
                      }))}
                      onPriceChange={(size, price) => setEditingProduct((current) => ({
                        ...current,
                        sizePrices: { ...current.sizePrices, [size]: price },
                        ...(current.defaultSize === size ? { price } : {}),
                      }))}
                      onDefaultChange={(defaultSize) => setEditingProduct((current) => ({
                        ...current,
                        defaultSize,
                        price: current.sizePrices[defaultSize] ?? current.price,
                      }))}
                    />
                    <label className="flex flex-col gap-1.5 text-sm font-medium text-gray-700 sm:col-span-2">
                      وصف المنتج
                      <textarea
                        rows={4}
                        value={editingProduct.desc || ""}
                        onChange={(event) => setEditingProduct({ ...editingProduct, desc: event.target.value })}
                        className="resize-y rounded-lg border border-gray-300 px-3 py-2.5 leading-6 text-gray-900 outline-none transition focus:border-emerald-700 focus:ring-2 focus:ring-emerald-700/15"
                      />
                    </label>
                    <div className="sm:col-span-2">
                      <ColorPalette
                        label="الألوان المتاحة"
                        colors={editingProduct.colors}
                        onChange={(colors) => setEditingProduct({ ...editingProduct, colors })}
                      />
                    </div>
                    <label className="inline-flex items-center gap-2 text-sm text-gray-700 sm:col-span-2">
                      <input
                        type="checkbox"
                        checked={Boolean(editingProduct.isFeatured)}
                        onChange={(event) => setEditingProduct({ ...editingProduct, isFeatured: event.target.checked })}
                        className="h-4 w-4 rounded border-gray-300 accent-emerald-700"
                      />
                      إظهار المنتج ضمن المنتجات المميزة
                    </label>
                  </div>
                </section>

                <section className="rounded-2xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5">
                  <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h3 className="font-bold text-gray-900">صور المنتج</h3>
                      <p className="mt-1 text-xs text-gray-500">استبدل الصور الحالية أو أضف صوراً جديدة.</p>
                    </div>
                    <label
                      htmlFor="edit-product-images"
                      className="inline-flex cursor-pointer items-center gap-2 rounded-lg border border-emerald-700 px-3 py-2 text-sm font-medium text-emerald-800 transition hover:bg-emerald-50"
                    >
                      <ImagePlus size={16} aria-hidden="true" />
                      إضافة صور
                    </label>
                    <input
                      id="edit-product-images"
                      type="file"
                      multiple
                      accept="image/jpeg,image/png,image/webp"
                      onChange={(event) => handleImageChange(event, true)}
                      className="sr-only"
                    />
                  </div>

                  {editingPreviewImages.length > 0 ? (
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                      {editingPreviewImages.map((src, index) => {
                        const isNewImage = index >= (editingProduct.images?.length || 0);
                        const newImageIndex = index - (editingProduct.images?.length || 0);
                        return (
                          <div
                            key={`${src}-${index}`}
                            className={`overflow-hidden rounded-xl border bg-white ${
                              editingPreviewIndex === index ? "border-emerald-700 ring-2 ring-emerald-700/15" : "border-gray-200"
                            }`}
                          >
                            <button
                              type="button"
                              onClick={() => setEditingPreviewIndex(index)}
                              aria-label={`اختيار الصورة ${index + 1} للمعاينة`}
                              aria-pressed={editingPreviewIndex === index}
                              className="relative block aspect-[4/3] w-full bg-gray-50"
                            >
                              <Image
                                src={src}
                                alt=""
                                fill
                                sizes="(max-width: 640px) 50vw, 33vw"
                                unoptimized
                                className="object-cover"
                                onError={(event) => { event.currentTarget.src = CATALOG_IMAGE_FALLBACK; }}
                              />
                              {replacementImageIndex === index && replacementImage && (
                                <span className="absolute bottom-2 right-2 rounded-full bg-emerald-800 px-2 py-1 text-[10px] font-medium text-white">
                                  صورة بديلة
                                </span>
                              )}
                              {isNewImage && (
                                <span className="absolute bottom-2 right-2 rounded-full bg-blue-800 px-2 py-1 text-[10px] font-medium text-white">
                                  صورة جديدة
                                </span>
                              )}
                            </button>
                            <div className="flex items-center justify-between gap-2 p-2">
                              <span className="truncate text-xs text-gray-600">صورة {index + 1}</span>
                              {isNewImage ? (
                                <button
                                  type="button"
                                  onClick={() => removeEditingImage(newImageIndex)}
                                  aria-label={`إزالة الصورة الجديدة ${newImageIndex + 1}`}
                                  className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-red-600 transition hover:bg-red-50"
                                >
                                  <X size={16} aria-hidden="true" />
                                </button>
                              ) : (
                                <div className="flex shrink-0 items-center gap-1">
                                  <label
                                    className="flex h-8 cursor-pointer items-center rounded-lg px-2 text-xs font-medium text-emerald-800 transition hover:bg-emerald-50"
                                    title="استبدال هذه الصورة"
                                  >
                                    استبدال
                                    <input
                                      type="file"
                                      accept="image/jpeg,image/png,image/webp"
                                      onChange={(event) => handleReplacementImageChange(event, index)}
                                      className="sr-only"
                                    />
                                  </label>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteImage(editingId, index)}
                                    aria-label={`حذف الصورة ${index + 1}`}
                                    className="flex h-8 w-8 items-center justify-center rounded-lg text-red-600 transition hover:bg-red-50"
                                  >
                                    <Trash2 size={15} aria-hidden="true" />
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <label
                      htmlFor="edit-product-images"
                      className="flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-gray-300 px-4 py-8 text-center transition hover:border-emerald-600 hover:bg-emerald-50/40"
                    >
                      <Upload size={24} className="mb-2 text-emerald-700" aria-hidden="true" />
                      <span className="text-sm font-semibold text-gray-800">ارفع صور المنتج</span>
                      <span className="mt-1 text-xs text-gray-500">JPEG أو PNG أو WebP</span>
                    </label>
                  )}
                </section>
              </div>
            </div>

            <footer className="sticky bottom-0 flex flex-wrap items-center justify-between gap-3 border-t border-gray-200 bg-white px-5 py-4 sm:px-7">
              <p className="text-xs text-gray-500">المعاينة تعرض الشكل المتوقع للعميل وتتحدث مباشرة.</p>
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleCancelEdit}
                  disabled={isUpdating}
                  className="rounded-lg border border-gray-300 px-4 py-2.5 text-sm font-medium text-gray-700 transition hover:bg-gray-50 disabled:opacity-50"
                >
                  إلغاء
                </button>
                <button
                  type="button"
                  onClick={handleUpdate}
                  disabled={isUpdating}
                  className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-wait disabled:opacity-60"
                >
                  <Save size={16} aria-hidden="true" />
                  {isUpdating ? "جارٍ الحفظ..." : "حفظ التعديلات"}
                </button>
              </div>
            </footer>
          </section>
        </div>
      )}

      <section
        aria-labelledby="products-table-title"
        className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm"
      >
        <header className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-200 px-5 py-4 sm:px-6">
          <div>
            <h2 id="products-table-title" className="text-lg font-bold text-gray-900">
              قائمة المنتجات
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              اضغط على صف المنتج لتعديله، أو افتح قائمة الإجراءات لعرضه في المتجر.
            </p>
          </div>
          <span className="rounded-full bg-gray-100 px-3 py-1 text-sm font-semibold text-gray-700">
            {products.length} منتج
          </span>
        </header>

        <div className="overflow-x-auto">
          <table dir="rtl" className="w-full min-w-[680px] border-collapse text-right text-sm">
            <caption className="sr-only">قائمة المنتجات مع السعر والحالة والإجراءات</caption>
            <thead className="sticky top-0 z-10 bg-gray-50 text-xs font-semibold text-gray-600">
              <tr>
                {["", "المنتج", "السعر الافتراضي", "الحالة", "الإجراءات"].map((heading, index) => (
                  <th
                    key={`${heading}-${index}`}
                    scope="col"
                    className="whitespace-nowrap border-b border-gray-200 px-4 py-3 first:pr-6 last:pl-6"
                  >
                    {heading || <span className="sr-only">الصورة</span>}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {products.map((prod) => (
                <tr
                  key={prod._id}
                  onClick={(event) => {
                    if (event.target.closest("button, a")) return;
                    handleEdit(prod);
                  }}
                  className="cursor-pointer transition-colors odd:bg-white even:bg-gray-50/60 hover:bg-emerald-50/60"
                >
                  <td className="px-4 py-2.5 first:pr-6">
                    {prod.images && prod.images.length > 0 ? (
                      <img
                        src={getImageUrl(prod.images[0], 96) || CATALOG_IMAGE_FALLBACK}
                        alt={prod.title}
                        className="h-11 w-11 rounded-lg border border-gray-200 bg-white object-cover shadow-sm"
                        onError={(event) => { event.currentTarget.src = CATALOG_IMAGE_FALLBACK; }}
                      />
                    ) : (
                      <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-dashed border-gray-300 bg-gray-50 text-[9px] text-gray-400">
                        —
                      </div>
                    )}
                  </td>
                  <th scope="row" className="max-w-72 px-4 py-2.5 font-semibold text-gray-900">
                    <span className="block truncate" title={prod.title}>
                      {prod.title}
                    </span>
                    <span className="mt-0.5 block truncate text-xs font-normal text-gray-500">
                      {prod.category || "بدون تصنيف"}
                    </span>
                  </th>
                  <td className="whitespace-nowrap px-4 py-2.5">
                    <span className="font-bold tabular-nums text-gray-900">{prod.price} جنيه</span>
                    {prod.defaultSize && (
                      <span className="mr-1.5 rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-medium text-emerald-700">
                        {prod.defaultSize}
                      </span>
                    )}
                  </td>
                  <td className="whitespace-nowrap px-4 py-2.5">
                    <div className="flex items-center gap-1.5">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                        prod.isActive === false
                          ? "bg-gray-100 text-gray-700"
                          : "bg-emerald-100 text-emerald-800"
                      }`}>
                        {prod.isActive === false ? "معطل" : "نشط"}
                      </span>
                      <span className={`rounded-full px-2.5 py-1 text-xs font-medium ${
                        prod.stock === false
                          ? "bg-red-100 text-red-800"
                          : "bg-blue-100 text-blue-800"
                      }`}>
                        {prod.stock === false ? "غير متوفر" : "متوفر"}
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-2.5 last:pl-6">
                    <div className="flex justify-center">
                      <ProductActionsMenu
                        product={prod}
                        onToggleProductFlag={handleToggleProductFlag}
                        onEdit={handleEdit}
                        onDelete={handleDelete}
                      />
                    </div>
                  </td>
                </tr>
              ))}
              {products.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-6 py-14 text-center">
                    <p className="font-semibold text-gray-700">لا توجد منتجات حالياً</p>
                    <p className="mt-1 text-sm text-gray-500">أضف منتجاً جديداً لعرضه في هذه القائمة.</p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
      {confirmationDialog}
    </>
  );
}
