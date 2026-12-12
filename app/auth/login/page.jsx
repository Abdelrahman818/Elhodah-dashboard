"use client";

import { useState } from "react";
import { toast } from "react-hot-toast";
import { endPoints } from "@/config";
import { useRouter } from "next/navigation";
import { useUser } from "@/context/UserContext";

export default function LoginPage() {
  const router = useRouter();
  const { establishSession } = useUser();
  const [form, setForm] = useState({
    email: "",
    password: "",
  });

  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleEmailLogin = async (e) => {
    e.preventDefault();
    if (!form.email || !form.password) {
      toast.error("يرجى ملء جميع الحقول");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch(endPoints.login, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: form.email,
          password: form.password,
        }),
      });
      const result = await response.json();
      if (!response.ok || !result.successful || !result.data?.token) {
        throw new Error(result.msg || "Unable to sign in");
      }

      const roleResponse = await fetch(endPoints.getRole, {
        headers: { Authorization: `Bearer ${result.data.token}` },
      });
      const roleResult = await roleResponse.json();
      if (!roleResponse.ok || !roleResult.successful || !roleResult.isAdmin) {
        throw new Error("This account is not authorized for administration");
      }
      const profile = await establishSession(result.data.token);
      if (!profile) throw new Error("Unable to load the admin account");

      toast.success("تم تسجيل دخول الإدارة بنجاح");
      router.push("/admin");
      router.refresh();
    } catch (error) {
      console.error("Login error:", error);
      toast.error(error.message || "تعذر تسجيل الدخول بهذه الصلاحيات");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="admin-login">
      <div className="admin-login-card">
        <div className="admin-login-brand">
          <span className="admin-brand-mark" aria-hidden="true">E</span>
          <strong>EL HODA</strong>
        </div>
        <p className="admin-login-kicker">إدارة المتجر</p>
        <h1>دخول الإدارة</h1>
        <p className="admin-login-description">
          سجّل الدخول باستخدام حساب إداري للوصول إلى لوحة المتجر.
        </p>

        <form onSubmit={handleEmailLogin} className="space-y-4">
          <Input
            label="البريد الإلكتروني"
            type="email"
            id="email"
            name="email"
            value={form.email}
            placeholder=""
            autoComplete="username"
            onChange={handleChange}
          />

          <Input
            label="كلمة المرور"
            type="password"
            id="password"
            name="password"
            value={form.password}
            placeholder=""
            autoComplete="current-password"
            onChange={handleChange}
          />

          <button
            type="submit"
            disabled={loading}
            className={`w-full bg-emerald-700 text-white py-3 rounded-lg hover:bg-emerald-800 transition ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}
          >
            {loading ? "جاري التحقق..." : "تسجيل الدخول"}
          </button>
        </form>
      </div>
    </main>
  );
}

function Input({ label, ...props }) {
  return (
    <div className="flex flex-col">
      <label htmlFor={props.id} className="mb-1 text-sm font-medium text-gray-700">
        {label}
      </label>
      <input
        {...props}
        required
        className="border border-gray-300 rounded-lg px-4 py-2 focus:outline-none focus:ring-2 focus:ring-emerald-600"
      />
    </div>
  );
}
