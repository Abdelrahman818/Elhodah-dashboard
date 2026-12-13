"use client";

import { useState } from "react";
import { ShieldPlus } from "lucide-react";
import { toast } from "react-hot-toast";
import { endPoints } from "@/config";
import { adminFetch } from "@/lib/adminFetch";

export default function AdminAccountsPage() {
  const [form, setForm] = useState({ name: "", email: "", password: "" });
  const [creating, setCreating] = useState(false);

  const handleSubmit = async (event) => {
    event.preventDefault();
    setCreating(true);
    try {
      const response = await adminFetch(endPoints.adminAdmins, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const result = await response.json();
      if (!response.ok || !result.successful) {
        throw new Error(result.msg || "تعذر إنشاء حساب المسؤول");
      }

      toast.success("تم إنشاء حساب المسؤول");
      setForm({ name: "", email: "", password: "" });
    } catch (error) {
      console.error("Admin account creation failed:", error);
      toast.error(error.message || "تعذر إنشاء حساب المسؤول");
    } finally {
      setCreating(false);
    }
  };

  return (
    <section className="mx-auto max-w-3xl">
      <header className="mb-6">
        <h1 className="text-2xl font-bold text-gray-900">إنشاء حساب مسؤول</h1>
        <p className="mt-2 text-sm leading-6 text-gray-600">
          تُنشأ حسابات المسؤولين بشكل منفصل عن حسابات العملاء. لا يمكن ترقية عميل إلى مسؤول أو تخفيض مسؤول إلى عميل بعد إنشاء الحساب.
        </p>
      </header>

      <form onSubmit={handleSubmit} className="grid gap-5 rounded-xl bg-white p-6 shadow-md">
        <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
          اسم المسؤول
          <input
            type="text"
            value={form.name}
            onChange={(event) => setForm((current) => ({ ...current, name: event.target.value }))}
            maxLength={120}
            autoComplete="name"
            required
            className="rounded-lg border border-gray-300 px-3 py-2"
          />
        </label>

        <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
          البريد الإلكتروني
          <input
            type="email"
            value={form.email}
            onChange={(event) => setForm((current) => ({ ...current, email: event.target.value }))}
            maxLength={254}
            autoComplete="email"
            required
            className="rounded-lg border border-gray-300 px-3 py-2"
          />
        </label>

        <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
          كلمة المرور المؤقتة
          <input
            type="password"
            value={form.password}
            onChange={(event) => setForm((current) => ({ ...current, password: event.target.value }))}
            minLength={8}
            maxLength={72}
            autoComplete="new-password"
            required
            className="rounded-lg border border-gray-300 px-3 py-2"
          />
        </label>

        <button
          type="submit"
          disabled={creating}
          className="inline-flex items-center justify-center gap-2 rounded-lg bg-emerald-700 px-4 py-3 font-medium text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <ShieldPlus size={18} aria-hidden="true" />
          {creating ? "جارٍ إنشاء الحساب..." : "إنشاء حساب مسؤول"}
        </button>
      </form>
    </section>
  );
}
