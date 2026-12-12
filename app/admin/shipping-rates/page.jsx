"use client";

import { useEffect, useRef, useState } from "react";
import { Plus, Save, Trash2 } from "lucide-react";
import { toast } from "react-hot-toast";
import { endPoints } from "@/config";
import { adminFetch } from "@/lib/adminFetch";

export default function ShippingRatesPage() {
  const [rates, setRates] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const nextRateId = useRef(0);

  useEffect(() => {
    let active = true;

    const loadRates = async () => {
      try {
        const response = await adminFetch(endPoints.shippingRates);
        const result = await response.json();
        if (!response.ok || !result.successful) {
          throw new Error(result.msg || "تعذر تحميل رسوم التوصيل");
        }

        if (active) {
          setRates((Array.isArray(result.data) ? result.data : []).map((rate) => ({
            id: nextRateId.current++,
            governorate: rate.governorate,
            fee: String(rate.fee),
          })));
        }
      } catch (loadError) {
        if (active) setError(loadError.message || "تعذر تحميل رسوم التوصيل");
      } finally {
        if (active) setLoading(false);
      }
    };

    loadRates();
    return () => {
      active = false;
    };
  }, []);

  const updateRate = (index, field, value) => {
    setRates((current) => current.map((rate, rateIndex) => (
      rateIndex === index ? { ...rate, [field]: value } : rate
    )));
  };

  const handleSave = async (event) => {
    event.preventDefault();

    const normalizedRates = rates.map((rate) => ({
      governorate: rate.governorate.trim(),
      fee: Number(rate.fee),
    }));

    if (rates.some((rate, index) => (
      !normalizedRates[index].governorate ||
      rate.fee.trim() === "" ||
      !Number.isFinite(normalizedRates[index].fee) ||
      normalizedRates[index].fee < 0 ||
      normalizedRates[index].fee > 100000
    ))) {
      setError("أدخل اسم كل محافظة ورسماً صحيحاً بين 0 و100000 جنيه.");
      return;
    }

    const names = normalizedRates.map((rate) => rate.governorate.toLocaleLowerCase());
    if (new Set(names).size !== names.length) {
      setError("لا يمكن إضافة المحافظة أكثر من مرة.");
      return;
    }

    setSaving(true);
    setError("");
    try {
      const response = await adminFetch(endPoints.adminShippingRates, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rates: normalizedRates }),
      });
      const result = await response.json();
      if (!response.ok || !result.successful) {
        throw new Error(result.msg || "تعذر حفظ رسوم التوصيل");
      }

      setRates(result.data.map((rate) => ({
        id: nextRateId.current++,
        governorate: rate.governorate,
        fee: String(rate.fee),
      })));
      toast.success("تم حفظ رسوم التوصيل");
    } catch (saveError) {
      setError(saveError.message || "تعذر حفظ رسوم التوصيل");
    } finally {
      setSaving(false);
    }
  };

  return (
    <section className="max-w-4xl mx-auto">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-gray-800">رسوم التوصيل</h1>
        <p className="mt-2 text-sm text-gray-600">
          أضف المحافظات وحدد رسومها المتوقعة. يمكنك تعديل الرسوم أو المناطق في أي وقت.
        </p>
      </div>

      {error && (
        <p role="alert" className="mb-5 rounded-lg bg-red-50 p-4 text-red-700">
          {error}
        </p>
      )}

      {loading ? (
        <p className="rounded-lg bg-white p-6 text-gray-600">جاري تحميل رسوم التوصيل...</p>
      ) : (
        <form onSubmit={handleSave} className="space-y-5">
          <div className="space-y-4">
            {rates.length === 0 && (
              <p className="rounded-lg bg-white p-6 text-gray-600">
                لم تتم إضافة مناطق توصيل بعد. أضف منطقة لعرضها للعملاء.
              </p>
            )}

            {rates.map((rate, index) => (
              <div
                key={rate.id}
                className="grid grid-cols-1 sm:grid-cols-[1fr_1fr_auto] items-end gap-4 rounded-lg bg-white p-4 shadow-sm"
              >
                <label className="flex flex-col gap-2 text-sm font-medium text-gray-700">
                  المحافظة / المنطقة
                  <input
                    required
                    maxLength={80}
                    value={rate.governorate}
                    onChange={(event) => updateRate(index, "governorate", event.target.value)}
                    className="rounded-lg border border-gray-300 px-3 py-2"
                  />
                </label>

                <label className="flex flex-col gap-2 text-sm font-medium text-gray-700">
                  رسوم التوصيل المتوقعة (جنيه)
                  <input
                    required
                    type="number"
                    min="0"
                    max="100000"
                    step="0.01"
                    value={rate.fee}
                    onChange={(event) => updateRate(index, "fee", event.target.value)}
                    className="rounded-lg border border-gray-300 px-3 py-2"
                  />
                </label>

                <button
                  type="button"
                  onClick={() => setRates((current) => current.filter((_, rateIndex) => rateIndex !== index))}
                  aria-label={`حذف ${rate.governorate || "المنطقة"}`}
                  className="inline-flex h-10 items-center justify-center rounded-lg border border-red-200 px-3 text-red-600 hover:bg-red-50"
                >
                  <Trash2 size={18} />
                </button>
              </div>
            ))}
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => {
                const newRate = {
                  id: nextRateId.current++,
                  governorate: "",
                  fee: "",
                };
                setRates((current) => [...current, newRate]);
              }}
              disabled={rates.length >= 100 || saving}
              className="inline-flex items-center gap-2 rounded-lg border border-emerald-700 px-4 py-2 font-medium text-emerald-700 hover:bg-emerald-50 disabled:opacity-50"
            >
              <Plus size={18} />
              إضافة منطقة
            </button>
            <button
              type="submit"
              disabled={saving || loading}
              className="inline-flex items-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 font-medium text-white hover:bg-emerald-800 disabled:opacity-50"
            >
              <Save size={18} />
              {saving ? "جاري الحفظ..." : "حفظ الرسوم"}
            </button>
          </div>
        </form>
      )}
    </section>
  );
}
