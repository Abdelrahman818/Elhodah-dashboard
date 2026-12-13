"use client";

import { useCallback, useEffect, useState } from "react";
import { Trash2, Mail, Loader2, Search, X, Eye } from "lucide-react";
import { endPoints } from "@/config";
import { toast } from "react-hot-toast";
import { adminFetch, readAdminResponse } from "@/lib/adminFetch";
import { useConfirmation } from "@/components/ConfirmationDialog";

export default function ContactAdmin() {
  const { requestConfirmation, confirmationDialog } = useConfirmation();
  const [contacts, setContacts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [searchInput, setSearchInput] = useState("");
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [sortOrder, setSortOrder] = useState("newest");
  const [selectedContact, setSelectedContact] = useState(null);

  const fetchContacts = useCallback(async (pageToLoad, signal) => {
    try {
      setLoading(true);
      const params = new URLSearchParams({
        page: String(pageToLoad),
        limit: "25",
        status: statusFilter,
        sort: sortOrder,
      });
      if (searchTerm) params.set("search", searchTerm);

      const response = await adminFetch(`${endPoints.contact}?${params}`, { signal });
      const result = await readAdminResponse(response);
      if (!response.ok || !result.successful || !Array.isArray(result.data)) {
        throw new Error(result.msg || "تعذر تحميل الرسائل");
      }

      setContacts(result.data);
      setHasMore(result.pagination?.hasMore === true);
    } catch (error) {
      if (error.name === "AbortError") return;
      console.error("Contact message loading failed:", error);
      toast.error(error.message || "تعذر تحميل الرسائل");
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, [searchTerm, sortOrder, statusFilter]);

  useEffect(() => {
    const controller = new AbortController();
    Promise.resolve().then(() => fetchContacts(page, controller.signal));
    return () => controller.abort();
  }, [fetchContacts, page]);

  const handleSearch = (event) => {
    event.preventDefault();
    setPage(1);
    setSearchTerm(searchInput.trim());
  };

  const clearSearch = () => {
    setSearchInput("");
    setSearchTerm("");
    setPage(1);
  };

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
      if (selectedContact?._id === id) setSelectedContact(null);
      if (contacts.length === 1 && page > 1) {
        setPage((current) => current - 1);
      } else if (hasMore) {
        await fetchContacts(page);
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
      if (statusFilter === "unread") {
        if (contacts.length === 1 && page > 1) {
          setPage((current) => current - 1);
        } else {
          await fetchContacts(page);
        }
      } else {
        setContacts((current) => current.map((item) => (
          item._id === contact._id ? { ...item, isRead: true } : item
        )));
      }
      setSelectedContact((current) => (
        current?._id === contact._id ? { ...current, isRead: true } : current
      ));
    } catch (error) {
      console.error("Contact message update failed:", error);
      toast.error("تعذر تحديث حالة الرسالة");
    }
  };

  useEffect(() => {
    if (!selectedContact) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === "Escape") setSelectedContact(null);
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedContact]);

  return (
    <>
      <h1 className="text-2xl font-bold mb-6">إدارة رسائل العملاء</h1>

      <div className="bg-white shadow-md rounded-xl p-6 overflow-x-auto">
        <div className="contacts-toolbar" role="group" aria-label="تصفية وترتيب الرسائل">
          <form className="contacts-search" role="search" onSubmit={handleSearch}>
            <label className="sr-only" htmlFor="contact-search">البحث في رسائل العملاء</label>
            <span className="contacts-search-field">
              <Search size={17} aria-hidden="true" />
              <input
                id="contact-search"
                type="search"
                value={searchInput}
                onChange={(event) => setSearchInput(event.target.value)}
                placeholder="بحث بالاسم أو البريد أو الموضوع أو الهاتف"
              />
            </span>
            <button type="submit" className="contacts-search-submit">بحث</button>
            {(searchInput || searchTerm) && (
              <button
                type="button"
                className="contacts-clear-search"
                onClick={clearSearch}
                aria-label="مسح البحث"
              >
                <X size={16} aria-hidden="true" />
              </button>
            )}
          </form>

          <label className="contacts-select">
            <span>الحالة</span>
            <select
              value={statusFilter}
              onChange={(event) => {
                setStatusFilter(event.target.value);
                setPage(1);
              }}
            >
              <option value="all">كل الرسائل</option>
              <option value="unread">غير مقروءة</option>
              <option value="read">مقروءة</option>
            </select>
          </label>

          <label className="contacts-select">
            <span>ترتيب حسب</span>
            <select
              value={sortOrder}
              onChange={(event) => {
                setSortOrder(event.target.value);
                setPage(1);
              }}
            >
              <option value="newest">الأحدث أولاً</option>
              <option value="oldest">الأقدم أولاً</option>
            </select>
          </label>
        </div>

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
                      <p className="text-sm text-gray-600">
                        {[...(contact.msg || "")].slice(0, 20).join("")}
                        {[...(contact.msg || "")].length > 20 ? "…" : ""}
                      </p>
                      <button
                        type="button"
                        onClick={() => setSelectedContact(contact)}
                        className="mt-1 inline-flex items-center gap-1 text-sm font-medium text-emerald-700 hover:text-emerald-900"
                      >
                        <Eye size={15} aria-hidden="true" />
                        قراءة المزيد
                      </button>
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
                      {searchTerm || statusFilter !== "all"
                        ? "لا توجد رسائل مطابقة للفلاتر المحددة"
                        : "لا توجد رسائل حالياً"}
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
      {selectedContact && (
        <div className="fixed inset-0 z-[90] flex justify-end bg-slate-950/40">
          <button
            type="button"
            aria-label="إغلاق تفاصيل الرسالة"
            className="absolute inset-0 cursor-default"
            onClick={() => setSelectedContact(null)}
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-labelledby="contact-detail-title"
            className="relative z-10 flex h-full w-full max-w-xl flex-col overflow-y-auto bg-white p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-4 border-b border-gray-200 pb-4">
              <div>
                <h2 id="contact-detail-title" className="text-xl font-bold text-gray-900">
                  تفاصيل الرسالة
                </h2>
                <p className="mt-1 text-sm text-gray-500">
                  {selectedContact.createdAt
                    ? new Date(selectedContact.createdAt).toLocaleString("ar-EG")
                    : "—"}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedContact(null)}
                aria-label="إغلاق"
                className="rounded-lg p-2 text-gray-500 hover:bg-gray-100 hover:text-gray-900"
              >
                <X size={20} aria-hidden="true" />
              </button>
            </div>

            <dl className="grid gap-4 border-b border-gray-200 py-5 sm:grid-cols-2">
              <div>
                <dt className="text-xs font-semibold uppercase text-gray-500">الاسم</dt>
                <dd className="mt-1 text-gray-900">{selectedContact.name || "—"}</dd>
              </div>
              <div>
                <dt className="text-xs font-semibold uppercase text-gray-500">الهاتف</dt>
                <dd className="mt-1 text-gray-900">{selectedContact.phone || "—"}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs font-semibold uppercase text-gray-500">البريد الإلكتروني</dt>
                <dd className="mt-1 break-all text-gray-900">{selectedContact.email || "—"}</dd>
              </div>
              <div className="sm:col-span-2">
                <dt className="text-xs font-semibold uppercase text-gray-500">الموضوع</dt>
                <dd className="mt-1 text-gray-900">{selectedContact.subj || "—"}</dd>
              </div>
            </dl>

            <section className="flex-1 py-5">
              <h3 className="text-sm font-semibold text-gray-700">نص الرسالة</h3>
              <p className="mt-2 whitespace-pre-wrap break-words leading-7 text-gray-800">
                {selectedContact.msg || "لا يوجد نص للرسالة"}
              </p>
            </section>

            {!selectedContact.isRead && (
              <button
                type="button"
                onClick={() => handleMarkRead(selectedContact)}
                className="w-full rounded-lg bg-emerald-700 px-4 py-3 font-medium text-white hover:bg-emerald-800"
              >
                تحديد كمقروءة
              </button>
            )}
          </aside>
        </div>
      )}
      {confirmationDialog}
    </>
  );
}
