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
                    <span>{user.role === "admin" || user.isAdmin ? "مسؤول" : "عميل"}</span>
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
                      {(isSuperAdmin || user.isAdmin !== true) && (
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
