'use client';

import { useCallback, useEffect, useState } from "react";
import { Trash2, Loader2 } from "lucide-react";
import { endPoints } from "@/config";
import { toast } from "react-hot-toast";
import { adminFetch } from "@/lib/adminFetch";
import { useConfirmation } from "@/components/ConfirmationDialog";

const orderStatusLabels = {
  pending: "قيد الانتظار",
  processing: "قيد التجهيز",
  shipped: "تم الشحن",
  "in delivery": "قيد التوصيل",
  cancelled: "ملغي",
};

export default function OrdersAdmin() {
  const { requestConfirmation, confirmationDialog } = useConfirmation();
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);

  const allowedNextStatuses = {
    pending: ["processing", "cancelled"],
    processing: ["shipped", "cancelled"],
    shipped: ["in delivery", "cancelled"],
    "in delivery": ["cancelled"],
    cancelled: [],
  };

  const fetchOrders = useCallback(async (pageToLoad) => {
    try {
      setLoading(true);
      const res = await adminFetch(`${endPoints.orders}?page=${pageToLoad}&limit=25`, {
        credentials: 'include',
      });
      const json = await res.json();
      if (json.successful) {
        setOrders(json.data);
        setHasMore(json.pagination?.hasMore === true);
      } else {
        toast.error(json.msg || "فشل تحميل الطلبات");
      }
    } catch (err) {
      console.error("Fetch orders error:", err);
      toast.error("حدث خطأ ما");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    Promise.resolve().then(() => fetchOrders(page));
  }, [fetchOrders, page]);

  const handleStatusChange = async (id, newStatus) => {
    try {
      const res = await adminFetch(`${endPoints.orders}/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ orderStatus: newStatus }),
      });
      const json = await res.json();
      if (json.successful) {
        toast.success("تم تحديث الحالة");
        setOrders((current) => current.map((order) => (
          order._id === id ? { ...order, orderStatus: newStatus } : order
        )));
      } else {
        toast.error(json.msg || "فشل التحديث");
        await fetchOrders(page);
      }
    } catch (err) {
      toast.error("حدث خطأ");
      await fetchOrders(page);
    }
  };

  const handleDelete = async (id) => {
    const confirmed = await requestConfirmation({
      title: "تأكيد حذف الطلب",
      message: "هل أنت متأكد من حذف هذا الطلب؟",
      confirmLabel: "حذف",
      cancelLabel: "إلغاء",
      variant: "danger",
    });
    if (!confirmed) return;
    try {
      const res = await adminFetch(`${endPoints.orders}/${id}`, {
        method: 'DELETE',
        credentials: 'include',
      });
      const json = await res.json();
      if (json.successful) {
        toast.success("تم حذف الطلب");
        if (orders.length === 1 && page > 1) {
          setPage((current) => current - 1);
        } else {
          setOrders((current) => current.filter((order) => order._id !== id));
        }
      } else {
        toast.error(json.msg || "فشل الحذف");
      }
    } catch (err) {
      toast.error("حدث خطأ");
    }
  };

  const statusColor = (status) => {
    switch (status) {
      case "pending": return "text-yellow-600";
      case "processing": return "text-blue-700";
      case "shipped": return "text-indigo-700";
      case "in delivery": return "text-emerald-700";
      case "cancelled": return "text-red-600";
      default: return "text-gray-600";
    }
  };

  return (
    <>
      <h1 className="text-2xl font-bold mb-6">إدارة الطلبات</h1>

      <div className="bg-white shadow-md rounded-xl p-6 overflow-x-auto">
        {loading ? (
          <div className="flex justify-center p-10">
            <Loader2 className="animate-spin text-emerald-700" size={32} />
          </div>
        ) : (
          <table className="min-w-full border border-gray-200">
            <thead>
              <tr className="bg-gray-100 text-gray-700">
                <th className="py-2 px-4 text-left">رقم الطلب</th>
                <th className="py-2 px-4 text-left">العميل</th>
                <th className="py-2 px-4 text-left">المنتجات</th>
                <th className="py-2 px-4 text-left">الإجمالي</th>
                <th className="py-2 px-4 text-left">الحالة</th>
                <th className="py-2 px-4 text-left">التاريخ</th>
                <th className="py-2 px-4 text-left">الإجراءات</th>
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order._id} className="border-b hover:bg-gray-50">
                  <td className="py-2 px-4">#{order.orderId || order._id.slice(-5)}</td>
                  <td className="py-2 px-4">
                    <div className="flex flex-col">
                      <span className="font-medium">{order.user?.name || order.name}</span>
                      <span className="text-xs text-gray-500">{order.phone}</span>
                    </div>
                  </td>
                  <td className="py-2 px-4">
                    <div className="flex flex-col gap-1">
                      {order.products?.map((item, idx) => (
                        <div key={idx} className="text-sm">
                          {item.product?.title || "منتج محذوف"} (x{item.quantity})
                        </div>
                      ))}
                    </div>
                  </td>
                  <td className="py-2 px-4 whitespace-nowrap">{order.totalPrice} جنيه</td>
                  <td className={`py-2 px-4 font-medium`}>
                    {order.orderStatus === "completed" ? (
                      <span className="text-gray-600">تم التسليم (حالة قديمة)</span>
                    ) : (
                      <select
                        aria-label={`حالة الطلب ${order.orderId || order._id}`}
                        value={order.orderStatus}
                        onChange={(e) => handleStatusChange(order._id, e.target.value)}
                        className={`border border-gray-300 rounded-lg px-2 py-1 focus:outline-none focus:ring-2 focus:ring-emerald-600 bg-white ${statusColor(order.orderStatus)}`}
                      >
                        {[order.orderStatus, ...(allowedNextStatuses[order.orderStatus] || [])].map((status) => (
                          <option key={status} value={status}>
                            {orderStatusLabels[status] || status}
                          </option>
                        ))}
                      </select>
                    )}
                  </td>
                  <td className="py-2 px-4 text-sm whitespace-nowrap">
                    {new Date(order.createdAt).toLocaleDateString('ar-EG')}
                  </td>
                  <td className="py-2 px-4">
                    <button
                      onClick={() => handleDelete(order._id)}
                      className="bg-red-500 text-white px-3 py-1 rounded-lg hover:bg-red-600 transition flex items-center gap-1"
                    >
                      <Trash2 size={16} /> حذف
                    </button>
                  </td>
                </tr>
              ))}
              {orders.length === 0 && (
                <tr>
                  <td colSpan="7" className="py-4 text-center text-gray-500">
                    لا توجد طلبات حالياً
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
