"use client";

import { useCallback, useEffect, useState } from "react";
import { Trash2, Mail, Loader2 } from "lucide-react";
import { endPoints } from "@/config";
import { toast } from "react-hot-toast";
import { adminFetch } from "@/lib/adminFetch";
import { useConfirmation } from "@/components/ConfirmationDialog";

export default function ContactAdmin() {
  const { requestConfirmation, confirmationDialog } = useConfirmation();
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);

  const fetchContacts = useCallback(async (pageToLoad) => {
    try {
      setLoading(true);
      const response = await adminFetch(`${endPoints.contact}?page=${pageToLoad}&limit=25`);
      const result = await response.json();
      if (!result.successful) {
        toast.error(result.msg || "تعذر تحميل الرسائل");
        return;
      }

      setContacts(result.data);
      setHasMore(result.pagination?.hasMore === true);
    } catch (error) {
      console.error("Contact message loading failed:", error);
      toast.error("تعذر تحميل الرسائل");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(() => fetchContacts(page));
  }, [fetchContacts, page]);

  const handleDelete = async (id) => {
    const confirmed = await requestConfirmation({
      title: "تأكيد حذف الرسالة",
      message: "هل أنت متأكد من حذف هذه الرسالة؟",
      confirmLabel: "حذف",
      cancelLabel: "إلغاء",
      variant: "danger",
    });
    if (!confirmed) return;

    try {
      const response = await adminFetch(`${endPoints.contact}/${id}`, {
        method: "DELETE",
      });
      const result = await response.json();
      if (!result.successful) {
        toast.error(result.msg || "تعذر حذف الرسالة");
        return;
      }

      toast.success("تم حذف الرسالة");
      if (contacts.length === 1 && page > 1) {
        setPage((current) => current - 1);
      } else {
        setContacts((current) => current.filter((contact) => contact._id !== id));
      }
    } catch (error) {
      console.error("Contact message deletion failed:", error);
      toast.error("تعذر حذف الرسالة");
    }
  };

  const handleMarkRead = async (contact) => {
    if (contact.isRead) return;

    try {
      const response = await adminFetch(`${endPoints.contact}/${contact._id}`);
      const result = await response.json();
      if (!result.successful) {
        toast.error(result.msg || "تعذر تحديث حالة الرسالة");
        return;
      }
      setContacts((current) => current.map((item) => (
        item._id === contact._id ? { ...item, isRead: true } : item
      )));
    } catch (error) {
      console.error("Contact message update failed:", error);
      toast.error("تعذر تحديث حالة الرسالة");
    }
  };

  return (
    <>
      <h1 className="text-2xl font-bold mb-6">إدارة رسائل العملاء</h1>

      <div className="bg-white shadow-md rounded-xl p-6 overflow-x-auto">
        {loading ? (
          <div className="flex justify-center p-10">
            <Loader2 className="animate-spin text-emerald-700" size={32} />
          </div>
        ) : (
          <>
            <table className="min-w-full border border-gray-200">
              <thead>
                <tr className="bg-gray-100 text-gray-700">
                  <th className="py-2 px-4 text-left">الاسم</th>
                  <th className="py-2 px-4 text-left">البريد الإلكتروني</th>
                  <th className="py-2 px-4 text-left">الرسالة</th>
                  <th className="py-2 px-4 text-left">التاريخ</th>
                  <th className="py-2 px-4 text-left">الحالة</th>
                  <th className="py-2 px-4 text-left">الإجراءات</th>
                </tr>
              </thead>
              <tbody>
                {contacts.map((contact) => (
                  <tr key={contact._id} className="border-b hover:bg-gray-50">
                    <td className="py-2 px-4">
                      <span className="flex items-center gap-2">
                        <Mail className="text-emerald-700" />
                        {contact.name}
                      </span>
                    </td>
                    <td className="py-2 px-4">{contact.email}</td>
                    <td className="py-2 px-4">
                      <div className="font-medium">{contact.subj}</div>
                      <p className="max-w-xl whitespace-pre-wrap text-sm text-gray-600">{contact.msg}</p>
                    </td>
                    <td className="py-2 px-4 whitespace-nowrap">
                      {contact.createdAt
                        ? new Date(contact.createdAt).toLocaleDateString("ar-EG")
                        : "—"}
                    </td>
                    <td className="py-2 px-4">
                      {contact.isRead ? "مقروءة" : "جديدة"}
                    </td>
                    <td className="py-2 px-4">
                      <div className="flex gap-2">
                        {!contact.isRead && (
                          <button
                            type="button"
                            onClick={() => handleMarkRead(contact)}
                            className="rounded-lg bg-emerald-700 px-3 py-1 text-white hover:bg-emerald-800"
                          >
                            تحديد كمقروءة
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => handleDelete(contact._id)}
                          className="flex items-center gap-1 rounded-lg bg-red-500 px-3 py-1 text-white hover:bg-red-600"
                        >
                          <Trash2 size={16} /> حذف
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
                {contacts.length === 0 && (
                  <tr>
                    <td colSpan="6" className="py-4 text-center text-gray-500">
                      لا توجد رسائل حالياً
                    </td>
                  </tr>
                )}
              </tbody>
            </table>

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
          </>
        )}
      </div>
      {confirmationDialog}
    </>
  );
}
