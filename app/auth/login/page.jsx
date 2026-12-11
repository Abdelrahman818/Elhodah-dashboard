"use client";

import { useState } from "react";
import { toast } from "react-hot-toast";
import { GoogleAuthProvider, signInWithPopup } from "firebase/auth";
import { endPoints } from "@/config";
import { useRouter } from "next/navigation";
import { useUser } from "@/context/UserContext";
import { getFirebaseAuth } from "@/lib/firebase";

export default function LoginPage() {
  const router = useRouter();
  const { establishSession } = useUser();
  const [form, setForm] = useState({
    email: "",
    password: "",
  });

  const [loading, setLoading] = useState(false);

  const handleGoogleLogin = async () => {
    setLoading(true);
    try {
      const auth = getFirebaseAuth();
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });
      const credential = await signInWithPopup(auth, provider);
      const idToken = await credential.user.getIdToken(true);
      const response = await fetch(endPoints.adminFirebase, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ idToken }),
      });
      const result = await response.json();
      if (!response.ok || !result.successful || !result.data?.token) {
        throw new Error(result.msg || "This Google account is not authorized for administration");
      }

      const roleResponse = await fetch(endPoints.getRole, {
        headers: { Authorization: `Bearer ${result.data.token}` },
      });
      const roleResult = await roleResponse.json();
      if (!roleResponse.ok || !roleResult.successful || !roleResult.isAdmin) {
        throw new Error("This account is not authorized for administration");
      }
      const profile = await establishSession(result.data.token);
      if (!profile?.isAdmin) throw new Error("Unable to load the admin account");

      toast.success("تم تسجيل الدخول باستخدام Google");
      router.push("/admin");
      router.refresh();
    } catch (error) {
      console.error("Google admin login error:", error);
      toast.error(error.message || "Unable to sign in with Google");
    } finally {
      setLoading(false);
    }
  };

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleEmailLogin = async (e) => {
    e.preventDefault();
    if (!form.email || !form.password) {
      toast.error("يرجى ملء جميع الحقول ❌");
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
    <main className="min-h-screen flex items-center justify-center bg-gray-50 px-4">
      <div className="w-full max-w-md bg-white rounded-xl shadow-md p-8">

        <h1 className="text-3xl font-bold text-center mb-2">
          دخول الإدارة
        </h1>
        <p className="text-center text-gray-500 mb-8">
          تسجيل دخول مخصص لفريق الإدارة
        </p>

        <button
          type="button"
          onClick={handleGoogleLogin}
          disabled={loading}
          className={`mb-5 flex w-full items-center justify-center gap-3 rounded-lg border border-gray-300 py-3 font-medium text-gray-800 transition hover:bg-gray-50 ${loading ? "cursor-not-allowed opacity-50" : ""}`}
        >
          <GoogleIcon />
          {loading ? "جارٍ تسجيل الدخول..." : "المتابعة باستخدام Google"}
        </button>
        <div className="mb-5 flex items-center gap-3 text-sm text-gray-400">
          <span className="h-px flex-1 bg-gray-200" />
          <span>أو الدخول بالبريد الإلكتروني</span>
          <span className="h-px flex-1 bg-gray-200" />
        </div>

        <form onSubmit={handleEmailLogin} className="space-y-4">
          <Input
            label="البريد الإلكتروني"
            type="email"
            name="email"
            value={form.email}
            placeholder=""
            onChange={handleChange}
          />

          <Input
            label="كلمة المرور"
            type="password"
            name="password"
            value={form.password}
            placeholder=""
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

function GoogleIcon() {
  return (
    <svg aria-hidden="true" viewBox="0 0 48 48" className="h-5 w-5">
      <path fill="#4285F4" d="M43.6 24.5c0-1.4-.1-2.8-.4-4.1H24v7.8h11a9.4 9.4 0 0 1-4.1 6.2v5.1h6.6c3.9-3.6 6.1-8.8 6.1-15Z" />
      <path fill="#34A853" d="M24 44c5.5 0 10.1-1.8 13.5-4.9l-6.6-5.1c-1.8 1.2-4.1 1.9-6.9 1.9-5.3 0-9.8-3.6-11.4-8.4H5.8v5.3A20 20 0 0 0 24 44Z" />
      <path fill="#FBBC05" d="M12.6 27.5a12 12 0 0 1 0-7v-5.3H5.8a20 20 0 0 0 0 17.6l6.8-5.3Z" />
      <path fill="#EA4335" d="M24 12.1c3 0 5.7 1 7.8 3.1l5.8-5.8A19.4 19.4 0 0 0 24 4 20 20 0 0 0 5.8 15.2l6.8 5.3c1.6-4.8 6.1-8.4 11.4-8.4Z" />
    </svg>
  );
}

function Input({ label, ...props }) {
  return (
    <div className="flex flex-col">
      <label className="mb-1 text-sm font-medium text-gray-700">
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
