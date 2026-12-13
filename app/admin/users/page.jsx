'use client';

import { useCallback, useEffect, useRef, useState } from "react";
import { User, Loader2, Search, Ban, UserRoundCheck } from "lucide-react";
import { endPoints } from "@/config";
import { toast } from "react-hot-toast";
import { adminFetch } from "@/lib/adminFetch";
import { useConfirmation } from "@/components/ConfirmationDialog";
import { useUser } from "@/context/UserContext";

export default function UsersAdmin() {
  const { requestConfirmation, confirmationDialog } = useConfirmation();
  const { user: currentUser } = useUser();
  const isSuperAdmin = currentUser?.isSuperAdmin === true;
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const latestRequest = useRef(0);
  const [newUser, setNewUser] = useState({
    name: "",
    email: "",
    password: "",
  });
  const [creating, setCreating] = useState(false);

  const fetchUsers = useCallback(async (pageToLoad) => {
    const requestId = ++latestRequest.current;
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: String(pageToLoad),
        limit: "25",
      });
      if (debouncedSearch) params.set("search", debouncedSearch);
      if (roleFilter !== "all") params.set("roleFilter", roleFilter);
      if (statusFilter !== "all") params.set("statusFilter", statusFilter);

      const res = await adminFetch(`${endPoints.users}?${params}`, {
        credentials: 'include',
      });
      const json = await res.json();
      if (!res.ok || !json.successful) {
        throw new Error(json.msg || "فشل تحميل المستخدمين");
      }
      if (requestId === latestRequest.current) {
        setUsers(json.data);
        setHasMore(json.pagination?.hasMore === true);
      }
    } catch (err) {
      if (requestId === latestRequest.current) {
        console.error("Fetch users error:", err);
        toast.error(err.message || "حدث خطأ ما");
      }
    } finally {
      if (requestId === latestRequest.current) setLoading(false);
    }
  }, [debouncedSearch, roleFilter, statusFilter]);

  useEffect(() => {
    Promise.resolve().then(() => fetchUsers(page));
  }, [fetchUsers, page]);

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [search]);

  const handleCreateUser = async (event) => {
    event.preventDefault();
    setCreating(true);
    try {
      const res = await adminFetch(endPoints.users, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newUser.name,
          email: newUser.email,
          password: newUser.password,
          role: "admin",
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.successful) {
        throw new Error(json.msg || "فشل إنشاء الحساب");
      }

      toast.success("تم إنشاء الحساب");
      setNewUser({ name: "", email: "", password: "" });
      setPage(1);
      await fetchUsers(1);
    } catch (error) {
      console.error("Create user error:", error);
      toast.error(error.message || "تعذر إنشاء الحساب");
    } finally {
      setCreating(false);
    }
  };

  const handleRoleChange = async (user, role) => {
    const roleName = role === "admin" ? "مسؤول" : "عميل";
    const confirmed = await requestConfirmation({
      title: "تأكيد تغيير الصلاحية",
      message: `هل تريد تغيير صلاحية هذا المستخدم إلى ${roleName}؟`,
      confirmLabel: "تأكيد",
      cancelLabel: "إلغاء",
    });
    if (!confirmed) return;

    try {
      const res = await adminFetch(`${endPoints.users}/${user._id}/role`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ role }),
      });
      const json = await res.json();
      if (!json.successful) {
        toast.error(json.msg || "فشل تحديث الصلاحية");
        await fetchUsers(page);
        return;
      }

      setUsers((current) => current.map((item) => (
        item._id === user._id
          ? { ...item, role: json.data.role, isAdmin: json.data.isAdmin }
          : item
      )));
      toast.success("تم تحديث الصلاحية وتسجيل التغيير");
    } catch (err) {
      toast.error("تعذر تحديث الصلاحية. أعد تحميل القائمة للتحقق من الحالة.");
      await fetchUsers(page);
    }
  };

  const handleStatusChange = async (user) => {
    const nextStatus = user.isActive === false ? "active" : "suspended";
    const action = nextStatus === "active" ? "إعادة تفعيل" : "إيقاف";
    const confirmed = await requestConfirmation({
      title: `تأكيد ${action} الحساب`,
      message: `هل تريد ${action} حساب ${user.name || user.email}؟`,
      confirmLabel: action,
      cancelLabel: "إلغاء",
      variant: nextStatus === "suspended" ? "danger" : "default",
    });
    if (!confirmed) return;
    try {
      const res = await adminFetch(`${endPoints.users}/${user._id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ status: nextStatus }),
      });
      const json = await res.json();
      if (!res.ok || !json.successful) {
        throw new Error(json.msg || "تعذر تحديث حالة الحساب");
      }
      toast.success(nextStatus === "active" ? "تمت إعادة تفعيل الحساب" : "تم إيقاف الحساب");
      await fetchUsers(page);
    } catch (err) {
      console.error("Update user status error:", err);
      toast.error(err.message || "تعذر تحديث حالة الحساب");
    }
  };

  return (
    <>
      <div className="mb-6">
        <h1 className="text-2xl font-bold">إدارة المستخدمين</h1>
        <p className="mt-2 text-sm text-gray-600">
          الأدوار: مدير عام، مسؤول، عميل. حساب المدير العام مهيأ من متغيرات البيئة ولا يظهر في القائمة.
        </p>
      </div>

      {isSuperAdmin && <form onSubmit={handleCreateUser} className="mb-6 grid gap-4 rounded-xl bg-white p-6 shadow-md md:grid-cols-2">
        <h2 className="text-lg font-semibold md:col-span-2">إنشاء حساب جديد</h2>
        <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
          اسم المستخدم
          <input
            type="text"
            value={newUser.name}
            onChange={(event) => setNewUser({ ...newUser, name: event.target.value })}
            maxLength={120}
            required
            className="rounded-lg border border-gray-300 px-3 py-2"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
          البريد الإلكتروني
          <input
            type="email"
            value={newUser.email}
            onChange={(event) => setNewUser({ ...newUser, email: event.target.value })}
            maxLength={254}
            required
            className="rounded-lg border border-gray-300 px-3 py-2"
          />
        </label>
        <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
          كلمة المرور
          <input
            type="password"
            value={newUser.password}
            onChange={(event) => setNewUser({ ...newUser, password: event.target.value })}
            minLength={8}
            maxLength={72}
            autoComplete="new-password"
            required
            className="rounded-lg border border-gray-300 px-3 py-2"
          />
        </label>
        <p className="self-center text-sm text-gray-600">
          سيتم إنشاء حساب مسؤول. العملاء ينشئون حساباتهم من صفحة التسجيل.
        </p>
        <button
          type="submit"
          disabled={creating}
          className="rounded-lg bg-emerald-700 px-4 py-2 text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50 md:col-span-2"
        >
          {creating ? "جارٍ إنشاء الحساب..." : "إنشاء الحساب"}
        </button>
      </form>}

      <div className="mb-4 flex flex-col gap-3 rounded-xl bg-white p-4 shadow-md sm:flex-row">
        <label className="relative flex-1">
          <span className="sr-only">ابحث بالاسم أو البريد الإلكتروني</span>
          <Search
            size={18}
            aria-hidden="true"
            className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400"
          />
          <input
            type="search"
            maxLength={100}
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(1);
            }}
            placeholder="ابحث بالاسم أو البريد الإلكتروني"
            className="w-full rounded-lg border border-gray-300 py-2 pl-3 pr-10"
          />
        </label>
        <label className="flex items-center gap-2 text-sm text-gray-700">
          تصفية حسب الدور
          <select
            value={roleFilter}
            onChange={(event) => {
              setRoleFilter(event.target.value);
              setPage(1);
            }}
            className="rounded-lg border border-gray-300 px-3 py-2"
          >
            <option value="all">كل الحسابات</option>
              <option value="client">العملاء</option>
              <option value="admin">المسؤولون</option>
          </select>
        </label>
        <label className="flex items-center gap-2 text-sm text-gray-700">
            تصفية حسب الحالة
            <select
              value={statusFilter}
              onChange={(event) => {
                setStatusFilter(event.target.value);
                setPage(1);
              }}
              className="rounded-lg border border-gray-300 px-3 py-2"
            >
              <option value="all">كل الحالات</option>
              <option value="active">نشط</option>
              <option value="suspended">موقوف</option>
            </select>
        </label>
      </div>

      <div className="bg-white shadow-md rounded-xl p-6 overflow-x-auto">
        {loading ? (
          <div className="flex justify-center p-10">
            <Loader2 className="animate-spin text-emerald-700" size={32} />
          </div>
        ) : (
          <table className="min-w-full border border-gray-200">
            <thead>
              <tr className="bg-gray-100 text-gray-700">
                <th className="py-2 px-4 text-left">الاسم</th>
                <th className="py-2 px-4 text-left">البريد الإلكتروني</th>
                <th className="py-2 px-4 text-left">الصلاحية</th>
                <th className="py-2 px-4 text-left">الحالة</th>
                <th className="py-2 px-4 text-left">الإجراءات</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user._id} className="border-b hover:bg-gray-50">
                  <td className="py-2 px-4 flex items-center gap-2">
                    <User className="text-emerald-700" />
                    {user.name}
                  </td>
                  <td className="py-2 px-4">
                    {user.email}
                  </td>
                  <td className="py-2 px-4">
                    {isSuperAdmin ? (
                      <select
                        aria-label={`صلاحية ${user.name || user.email}`}
                        value={user.role || (user.isAdmin ? "admin" : "client")}
                        onChange={(event) =>
                          handleRoleChange(user, event.target.value)
                        }
                        className="border border-gray-300 rounded-lg px-2 py-1 focus:outline-none focus:ring-2 focus:ring-emerald-600 w-full"
                      >
                        <option value="client">عميل</option>
                        <option value="admin">مسؤول</option>
                      </select>
                    ) : (
                      <span>{user.role === "admin" || user.isAdmin ? "مسؤول" : "عميل"}</span>
                    )}
                  </td>
                  <td className="py-2 px-4">
                    <span className={`rounded-full px-2 py-1 text-xs ${
                      user.isActive === false
                        ? "bg-red-100 text-red-800"
                        : "bg-emerald-100 text-emerald-800"
                    }`}>
                      {user.isActive === false ? "موقوف" : "نشط"}
                    </span>
                  </td>
                  <td className="py-2 px-4">
                    <div className="flex gap-2">
                      {(isSuperAdmin || user.role !== "admin") && (
                        <button
                          type="button"
                          onClick={() => handleStatusChange(user)}
                          className={`rounded-lg px-3 py-1 text-sm transition flex items-center gap-1 ${
                            user.isActive === false
                              ? "bg-emerald-100 text-emerald-900 hover:bg-emerald-200"
                              : "bg-amber-100 text-amber-900 hover:bg-amber-200"
                          }`}
                        >
                          {user.isActive === false
                            ? <><UserRoundCheck size={16} /> تفعيل</>
                            : <><Ban size={16} /> إيقاف</>}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {users.length === 0 && (
                <tr>
                  <td colSpan="5" className="py-4 text-center text-gray-500">
                    لا يوجد مستخدمين
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        )}
        {!loading && (
          <div className="mt-4 flex items-center justify-between">
            <button
              type="button"
              onClick={() => setPage((current) => Math.max(1, current - 1))}
              disabled={page === 1}
              className="rounded border px-3 py-2 disabled:cursor-not-allowed disabled:opacity-50"
            >
              السابق
            </button>
            <span>الصفحة {page}</span>
            <button
              type="button"
              onClick={() => setPage((current) => current + 1)}
              disabled={!hasMore}
              className="rounded border px-3 py-2 disabled:cursor-not-allowed disabled:opacity-50"
            >
              التالي
            </button>
          </div>
        )}
      </div>
      {confirmationDialog}
    </>
  );
}
