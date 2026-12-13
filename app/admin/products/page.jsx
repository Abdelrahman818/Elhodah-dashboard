"use client";

import { useCallback, useState, useEffect, useRef } from "react";
import { Trash2, Edit, Plus, Upload, X } from "lucide-react";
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
      } else {
        setNewImages([...newImages, ...files]);
        setNewImagesPreview([...newImagesPreview, ...previews]);
      }
    }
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
  };

  const handleReplacementImageChange = (event, index) => {
    const file = event.target.files?.[0];
    if (file) {
      setReplacementImage(file);
      setReplacementImageIndex(index);
    }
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
        if (replacementImageIndex === index) {
          setReplacementImage(null);
          setReplacementImageIndex(null);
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
    if (!newProduct.title || !newProduct.price || !newProduct.category) {
      toast.error("Please fill in all required fields");
      return;
    }

    try {
      const formData = new FormData();
      formData.append("title", newProduct.title);
      formData.append("price", newProduct.price);
      formData.append("category", newProduct.category);
      formData.append("desc", newProduct.desc || "");
      formData.append("isFeatured", newProduct.isFeatured);

      // Handle arrays for sizes and colors
      const sizesArray = newProduct.sizes ? newProduct.sizes.split(",").map(s => s.trim()) : [];
      const colorsArray = normalizeProductColors(newProduct.colors);

      formData.append("sizes", JSON.stringify(sizesArray));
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
    setEditingId(product._id);
    setEditingProduct({
      ...product,
      sizes: Array.isArray(product.size) ? product.size.join(", ") : product.size,
      colors: normalizeProductColors(product.colors),
    });
    setEditingImages([]);
    setEditingImagesPreview([]);
    setReplacementImage(null);
    setReplacementImageIndex(null);
  };

  // Cancel Editing
  const handleCancelEdit = () => {
    editingImagesPreview.forEach(revokePreviewUrl);
    setEditingId(null);
    setEditingProduct(null);
    setEditingImages([]);
    setEditingImagesPreview([]);
    setReplacementImage(null);
    setReplacementImageIndex(null);
  };

  // Update Product
  const handleUpdate = async () => {
    try {
      const formData = new FormData();
      formData.append("title", editingProduct.title);
      formData.append("price", editingProduct.price);
      formData.append("category", editingProduct.category);
      formData.append("desc", editingProduct.desc || "");
      formData.append("isFeatured", editingProduct.isFeatured);

      // Handle arrays for sizes and colors
      const sizesArray = editingProduct.sizes ? editingProduct.sizes.split(",").map(s => s.trim()) : [];
      const colorsArray = normalizeProductColors(editingProduct.colors);

      formData.append("sizes", JSON.stringify(sizesArray));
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
          <input
            type="number"
            placeholder="السعر"
            className="border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            value={newProduct.price}
            onChange={(e) => setNewProduct({ ...newProduct, price: e.target.value })}
          />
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
          <input
            type="text"
            placeholder="المقاسات (مفصولة بفاصلة)"
            className="border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-600"
            value={newProduct.sizes}
            onChange={(e) => setNewProduct({ ...newProduct, sizes: e.target.value })}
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

      {/* Products Table */}
      <div className="bg-white shadow-md rounded-xl p-6 overflow-x-auto">
        <table className="min-w-full border border-gray-200">
          <thead>
            <tr className="bg-gray-100 text-gray-700">
              <th className="py-2 px-4 text-left">الصورة</th>
              <th className="py-2 px-4 text-left">الاسم</th>
              <th className="py-2 px-4 text-left">السعر</th>
              <th className="py-2 px-4 text-left">التصنيف</th>
              <th className="py-2 px-4 text-left">الألوان</th>
              <th className="py-2 px-4 text-left">الحالة</th>
              <th className="py-2 px-4 text-left">الإجراءات</th>
            </tr>
          </thead>
          <tbody>
            {products.map((prod) => (
              <tr key={prod._id} className="border-b hover:bg-gray-50">
                <td className="py-2 px-4">
                  {prod.images && prod.images.length > 0 ? (
                    <img
                      src={getImageUrl(prod.images[0], 96) || CATALOG_IMAGE_FALLBACK}
                      alt={prod.title}
                      className="w-12 h-12 object-cover rounded-lg border"
                      onError={(event) => { event.currentTarget.src = CATALOG_IMAGE_FALLBACK; }}
                    />
                  ) : (
                    <div className="w-12 h-12 bg-gray-200 rounded-lg flex items-center justify-center text-xs text-gray-500">No Img</div>
                  )}
                </td>
                <td className="py-2 px-4">
                  {editingId === prod._id ? (
                    <input
                      type="text"
                      value={editingProduct.title}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, title: e.target.value })
                      }
                      className="border border-gray-300 rounded-lg px-2 py-1 focus:outline-none focus:ring-2 focus:ring-emerald-600 w-full"
                    />
                  ) : (
                    prod.title
                  )}
                </td>
                <td className="py-2 px-4">
                  {editingId === prod._id ? (
                    <input
                      type="number"
                      value={editingProduct.price}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, price: e.target.value })
                      }
                      className="border border-gray-300 rounded-lg px-2 py-1 focus:outline-none focus:ring-2 focus:ring-emerald-600 w-full"
                    />
                  ) : (
                    prod.price + " جنيه"
                  )}
                </td>
                <td className="py-2 px-4">
                  {editingId === prod._id ? (
                    <select
                      value={editingProduct.category}
                      onChange={(e) =>
                        setEditingProduct({ ...editingProduct, category: e.target.value })
                      }
                      className="border border-gray-300 rounded-lg px-2 py-1 focus:outline-none focus:ring-2 focus:ring-emerald-600 w-full"
                    >
                      <option value="">اختر التصنيف</option>
                      {categories.map((cat) => (
                        <option key={cat._id} value={cat.name}>{cat.name}</option>
                      ))}
                    </select>
                  ) : (
                    prod.category
                  )}
                </td>
                <td className="py-2 px-4">
                  {editingId === prod._id ? (
                    <ColorPalette
                      key={editingId}
                      label="الألوان"
                      colors={editingProduct.colors}
                      onChange={(colors) =>
                        setEditingProduct({ ...editingProduct, colors })
                      }
                      compact
                    />
                  ) : (
                    <div className="flex min-w-32 flex-wrap gap-1.5">
                      {normalizeProductColors(prod.colors).map((color) => (
                        <span
                          key={color}
                          className="inline-flex items-center gap-1 rounded-full border border-gray-200 px-2 py-1 text-xs"
                        >
                          <span
                            aria-hidden="true"
                            className="h-3.5 w-3.5 rounded-full border border-black/15"
                            style={{ backgroundColor: getProductColorValue(color) }}
                          />
                          {getProductColorLabel(color)}
                        </span>
                      ))}
                    </div>
                  )}
                </td>
                <td className="py-2 px-4">
                  <div className="flex min-w-32 flex-col gap-1">
                    <span className={`w-fit rounded-full px-2 py-1 text-xs ${
                      prod.isActive === false
                        ? "bg-gray-100 text-gray-700"
                        : "bg-emerald-100 text-emerald-800"
                    }`}>
                      {prod.isActive === false ? "معطل" : "نشط"}
                    </span>
                    <span className={`w-fit rounded-full px-2 py-1 text-xs ${
                      prod.stock === false
                        ? "bg-red-100 text-red-800"
                        : "bg-blue-100 text-blue-800"
                    }`}>
                      {prod.stock === false ? "نفد المخزون" : "متوفر"}
                    </span>
                  </div>
                </td>
                <td className="py-2 px-4">
                  {editingId === prod._id ? (
                    <div className="flex flex-col gap-2">
                      <div className="flex gap-2">
                        <button
                          onClick={handleUpdate}
                          className="bg-green-600 text-white px-3 py-1 rounded-lg hover:bg-green-700 transition text-sm"
                        >
                          حفظ
                        </button>
                        <button
                          onClick={handleCancelEdit}
                          className="bg-gray-500 text-white px-3 py-1 rounded-lg hover:bg-gray-600 transition text-sm"
                        >
                          إلغاء
                        </button>
                      </div>

                      {/* Edit Images Section */}
                      <div className="mt-2">
                        <label className="text-xs font-semibold block mb-1">إضافة صور جديدة:</label>
                        <input
                          type="file"
                          multiple
                          accept="image/jpeg,image/png,image/webp"
                          onChange={(e) => handleImageChange(e, true)}
                          className="text-xs w-full"
                        />
                        {editingImagesPreview.length > 0 && (
                          <div className="flex gap-1 mt-1 overflow-x-auto">
                            {editingImagesPreview.map((src, idx) => (
                              <img key={idx} src={src} alt={`New product image ${idx + 1}`} className="w-8 h-8 object-cover rounded border" />
                            ))}
                          </div>
                        )}
                        {editingProduct.images?.length > 0 && (
                          <div className="mt-2">
                            <label className="text-xs font-semibold block mb-1">الصور الحالية:</label>
                            <div className="flex gap-2 overflow-x-auto pb-1">
                              {editingProduct.images.map((image, index) => (
                                <div key={`${image}-${index}`} className="flex flex-col items-center gap-1 shrink-0">
                                  <img
                                    src={getImageUrl(image, 96) || CATALOG_IMAGE_FALLBACK}
                                    alt={`${editingProduct.title} ${index + 1}`}
                                    className="w-12 h-12 object-cover rounded border"
                                    onError={(event) => { event.currentTarget.src = CATALOG_IMAGE_FALLBACK; }}
                                  />
                                  <label className="text-[10px] text-emerald-700 cursor-pointer">
                                    {replacementImageIndex === index ? "جاهز للاستبدال" : "استبدال"}
                                    <input
                                      type="file"
                                      accept="image/jpeg,image/png,image/webp"
                                      className="hidden"
                                      onChange={(event) => handleReplacementImageChange(event, index)}
                                    />
                                  </label>
                                  <button
                                    type="button"
                                    onClick={() => handleDeleteImage(prod._id, index)}
                                    className="text-red-600 text-[10px]"
                                  >
                                    حذف
                                  </button>
                                </div>
                              ))}
                            </div>
                          </div>
                        )}
                      </div>
                    </div>
                  ) : (
                    <div className="flex min-w-52 flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => handleToggleProductFlag(prod, "isActive")}
                        className={`rounded-lg px-3 py-1 text-sm transition ${
                          prod.isActive === false
                            ? "bg-emerald-100 text-emerald-900 hover:bg-emerald-200"
                            : "bg-amber-100 text-amber-900 hover:bg-amber-200"
                        }`}
                      >
                        {prod.isActive === false ? "تفعيل" : "تعطيل"}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleProductFlag(prod, "stock")}
                        className={`rounded-lg px-3 py-1 text-sm transition ${
                          prod.stock === false
                            ? "bg-blue-100 text-blue-900 hover:bg-blue-200"
                            : "bg-red-100 text-red-900 hover:bg-red-200"
                        }`}
                      >
                        {prod.stock === false ? "إعادة التوفر" : "نفد المخزون"}
                      </button>
                      <button
                        onClick={() => handleEdit(prod)}
                        className="bg-yellow-400 text-white px-3 py-1 rounded-lg hover:bg-yellow-500 transition flex items-center gap-1 text-sm"
                      >
                        <Edit size={14} /> تعديل
                      </button>
                      <button
                        onClick={() => handleDelete(prod._id)}
                        className="bg-red-500 text-white px-3 py-1 rounded-lg hover:bg-red-600 transition flex items-center gap-1 text-sm"
                      >
                        <Trash2 size={14} /> حذف
                      </button>
                    </div>
                  )}
                </td>
              </tr>
            ))}
            {products.length === 0 && (
              <tr>
                <td colSpan="7" className="text-center py-8 text-gray-500">
                  لا توجد منتجات حالياً
                </td>
              </tr>
            )}
          </tbody>
        </table>
        <p className="mt-4 text-sm text-gray-500">إجمالي المنتجات: {products.length}</p>
      </div>
      {confirmationDialog}
    </>
  );
}
