"use client";

import { useState } from "react";
import { LoaderCircle, Save } from "lucide-react";
import { toast } from "react-hot-toast";
import { endPoints } from "@/config";
import { adminFetch } from "@/lib/adminFetch";
import { useUser } from "@/context/UserContext";

export default function AdminProfilePage() {
  const { user, refreshUser } = useUser();
  const [profile, setProfile] = useState(() => ({
    name: user?.name || "",
    phone: user?.phone || "",
    address: user?.address || "",
    governorate: user?.governorate || "",
  }));
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setSaving(true);
    try {
      const response = await adminFetch(`${endPoints.users}/profile`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: profile.name.trim(),
          phone: profile.phone.trim() || null,
          address: profile.address.trim() || null,
          governorate: profile.governorate.trim() || null,
        }),
      });
      const result = await response.json();
      if (!response.ok || !result.successful) {
        throw new Error(result.msg || "تعذر حفظ البيانات");
      }

      const refreshedUser = await refreshUser();
      if (!refreshedUser) throw new Error("تعذر تحديث بيانات الحساب");
      setProfile({
        name: refreshedUser.name || "",
        phone: refreshedUser.phone || "",
        address: refreshedUser.address || "",
        governorate: refreshedUser.governorate || "",
      });
      toast.success("تم تحديث بيانات حسابك");
    } catch (error) {
      toast.error(error.message || "تعذر حفظ البيانات");
    } finally {
      setSaving(false);
    }
  };

  const updateField = (field) => (event) => {
    setProfile((current) => ({ ...current, [field]: event.target.value }));
  };

  return (
    <section className="mx-auto max-w-3xl">
      <header className="mb-6">
        <p className="text-sm font-medium text-emerald-800">الحساب الشخصي</p>
        <h1 className="mt-1 text-2xl font-bold text-gray-900">ملفي الشخصي</h1>
        <p className="mt-2 text-sm text-gray-600">
          يمكنك تعديل بيانات حسابك فقط. البريد الإلكتروني لا يمكن تغييره من هنا.
        </p>
      </header>

      <form onSubmit={handleSubmit} className="grid gap-4 rounded-xl bg-white p-6 shadow-md md:grid-cols-2">
        <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
          الاسم
          <input
            type="text"
            value={profile.name}
            onChange={updateField("name")}
            maxLength={120}
            required
            className="rounded-lg border border-gray-300 px-3 py-2"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
          البريد الإلكتروني
          <input
            type="email"
            value={user?.email || ""}
            readOnly
            className="rounded-lg border border-gray-200 bg-gray-50 px-3 py-2 text-gray-500"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
          رقم الهاتف
          <input
            type="tel"
            value={profile.phone}
            onChange={updateField("phone")}
            maxLength={40}
            className="rounded-lg border border-gray-300 px-3 py-2"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
          المحافظة
          <input
            type="text"
            value={profile.governorate}
            onChange={updateField("governorate")}
            maxLength={80}
            className="rounded-lg border border-gray-300 px-3 py-2"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium text-gray-700 md:col-span-2">
          العنوان
          <textarea
            value={profile.address}
            onChange={updateField("address")}
            maxLength={1000}
            rows={3}
            className="rounded-lg border border-gray-300 px-3 py-2"
          />
        </label>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-2 font-semibold text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-60 md:col-span-2"
        >
          {saving ? <LoaderCircle size={18} className="animate-spin" /> : <Save size={18} />}
          {saving ? "جارٍ الحفظ..." : "حفظ بياناتي"}
        </button>
      </form>
    </section>
  );
}
