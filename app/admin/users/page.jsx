'use client';

import { useCallback, useEffect, useState } from "react";
import { Trash2, Edit, User, Loader2 } from "lucide-react";
import { endPoints } from "@/config";
import { toast } from "react-hot-toast";
import { adminFetch } from "@/lib/adminFetch";
import { useConfirmation } from "@/components/ConfirmationDialog";

export default function UsersAdmin() {
  const { requestConfirmation, confirmationDialog } = useConfirmation();
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [newUser, setNewUser] = useState({
    name: "",
    email: "",
    password: "",
    role: "customer",
  });
  const [creating, setCreating] = useState(false);

  const [editingId, setEditingId] = useState(null);
  const [editingUser, setEditingUser] = useState({ name: "", email: "" });

  const fetchUsers = useCallback(async (pageToLoad) => {
    try {
      setLoading(true);
      const res = await adminFetch(`${endPoints.users}?page=${pageToLoad}&limit=25`, {
        credentials: 'include',
      });
      const json = await res.json();
      if (json.successful) {
        setUsers(json.data);
        setHasMore(json.pagination?.hasMore === true);
      } else {
        toast.error(json.msg || "فشل تحميل المستخدمين");
      }
    } catch (err) {
      console.error("Fetch users error:", err);
      toast.error("حدث خطأ ما");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(() => fetchUsers(page));
  }, [fetchUsers, page]);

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
          isAdmin: newUser.role === "admin",
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.successful) {
        throw new Error(json.msg || "فشل إنشاء الحساب");
      }

      toast.success("تم إنشاء الحساب");
      setNewUser({ name: "", email: "", password: "", role: "customer" });
      setPage(1);
      await fetchUsers(1);
    } catch (error) {
      console.error("Create user error:", error);
      toast.error(error.message || "تعذر إنشاء الحساب");
    } finally {
      setCreating(false);
    }
  };

  const handleEdit = (user) => {
    setEditingId(user._id);
    setEditingUser({
      name: user.name,
      email: user.email,
    });
  };

  const handleRoleChange = async (user, isAdmin) => {
    const roleName = isAdmin ? "Admin" : "User";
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
        body: JSON.stringify({ isAdmin }),
      });
      const json = await res.json();
      if (!json.successful) {
        toast.error(json.msg || "فشل تحديث الصلاحية");
        await fetchUsers(page);
        return;
      }

      setUsers((current) => current.map((item) => (
        item._id === user._id ? { ...item, isAdmin: json.data.isAdmin } : item
      )));
      toast.success("تم تحديث الصلاحية وتسجيل التغيير");
    } catch (err) {
      toast.error("تعذر تحديث الصلاحية. أعد تحميل القائمة للتحقق من الحالة.");
      await fetchUsers(page);
    }
  };

  const handleUpdate = async () => {
    try {
      const res = await adminFetch(`${endPoints.users}/${editingId}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          name: editingUser.name,
          email: editingUser.email,
        }),
      });
      const json = await res.json();
      if (json.successful) {
        toast.success("تم تحديث بيانات المستخدم");
        setUsers((current) => current.map((u) => (
          u._id === editingId ? { ...u, ...editingUser } : u
        )));
        setEditingId(null);
      } else {
        toast.error(json.msg || "فشل التحديث");
      }
    } catch (err) {
      toast.error("حدث خطأ");
    }
  };

  const handleDelete = async (id) => {
    const confirmed = await requestConfirmation({
      title: "تأكيد حذف المستخدم",
      message: "هل أنت متأكد من حذف هذا المستخدم؟",
      confirmLabel: "حذف",
      cancelLabel: "إلغاء",
      variant: "danger",
    });
    if (!confirmed) return;
    try {
      const res = await adminFetch(`${endPoints.users}/${id}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      const json = await res.json();
      if (json.successful) {
        toast.success("تم حذف المستخدم");
        if (users.length === 1 && page > 1) {
          setPage((current) => current - 1);
        } else {
          setUsers((current) => current.filter((u) => u._id !== id));
        }
      } else {
        toast.error(json.msg || "فشل الحذف");
      }
    } catch (err) {
      toast.error("حدث خطأ");
    }
  };

  return (
    <>
      <h1 className="text-2xl font-bold mb-6">إدارة المستخدمين</h1>

      <form onSubmit={handleCreateUser} className="mb-6 grid gap-4 rounded-xl bg-white p-6 shadow-md md:grid-cols-2">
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
        <label className="flex flex-col gap-1 text-sm font-medium text-gray-700">
          الدور
          <select
            value={newUser.role}
            onChange={(event) => setNewUser({ ...newUser, role: event.target.value })}
            className="rounded-lg border border-gray-300 px-3 py-2"
          >
            <option value="customer">مستخدم</option>
            <option value="admin">مسؤول</option>
          </select>
        </label>
        <button
          type="submit"
          disabled={creating}
          className="rounded-lg bg-emerald-700 px-4 py-2 text-white transition hover:bg-emerald-800 disabled:cursor-not-allowed disabled:opacity-50 md:col-span-2"
        >
          {creating ? "جارٍ إنشاء الحساب..." : "إنشاء الحساب"}
        </button>
      </form>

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
                <th className="py-2 px-4 text-left">الإجراءات</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user._id} className="border-b hover:bg-gray-50">
                  <td className="py-2 px-4 flex items-center gap-2">
                    <User className="text-emerald-700" />
                    {editingId === user._id ? (
                      <input
                        type="text"
                        value={editingUser.name}
                        onChange={(e) =>
                          setEditingUser({ ...editingUser, name: e.target.value })
                        }
                        className="border border-gray-300 rounded-lg px-2 py-1 focus:outline-none focus:ring-2 focus:ring-emerald-600 w-full"
                      />
                    ) : (
                      user.name
                    )}
                  </td>
                  <td className="py-2 px-4">
                    {editingId === user._id ? (
                      <input
                        type="email"
                        value={editingUser.email}
                        onChange={(e) =>
                          setEditingUser({ ...editingUser, email: e.target.value })
                        }
                        className="border border-gray-300 rounded-lg px-2 py-1 focus:outline-none focus:ring-2 focus:ring-emerald-600 w-full"
                      />
                    ) : (
                      user.email
                    )}
                  </td>
                  <td className="py-2 px-4">
                    <select
                      aria-label={`صلاحية ${user.name || user.email}`}
                      value={user.isAdmin ? "Admin" : "User"}
                      onChange={(event) => handleRoleChange(user, event.target.value === "Admin")}
                      className="border border-gray-300 rounded-lg px-2 py-1 focus:outline-none focus:ring-2 focus:ring-emerald-600 w-full"
                    >
                      <option value="User">User</option>
                      <option value="Admin">Admin</option>
                    </select>
                  </td>
                  <td className="py-2 px-4">
                    <div className="flex gap-2">
                      {editingId === user._id ? (
                        <>
                          <button
                            onClick={handleUpdate}
                            className="bg-green-600 text-white px-3 py-1 rounded-lg hover:bg-green-700 transition"
                          >
                            حفظ
                          </button>
                          <button
                            onClick={() => setEditingId(null)}
                            className="bg-gray-500 text-white px-3 py-1 rounded-lg hover:bg-gray-600 transition"
                          >
                            إلغاء
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            onClick={() => handleEdit(user)}
                            className="bg-yellow-400 text-white px-3 py-1 rounded-lg hover:bg-yellow-500 transition flex items-center gap-1 text-sm"
                          >
                            <Edit size={16} /> تعديل
                          </button>
                          <button
                            onClick={() => handleDelete(user._id)}
                            className="bg-red-500 text-white px-3 py-1 rounded-lg hover:bg-red-600 transition flex items-center gap-1 text-sm"
                          >
                            <Trash2 size={16} /> حذف
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
              {users.length === 0 && (
                <tr>
                  <td colSpan="4" className="py-4 text-center text-gray-500">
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
