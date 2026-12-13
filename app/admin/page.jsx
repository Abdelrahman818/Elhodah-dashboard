"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  ArrowUpLeft,
  Box,
  LoaderCircle,
  Package,
  ShoppingCart,
  Users,
} from "lucide-react";
import { endPoints } from "@/config";
import { useUser } from "@/context/UserContext";
import { adminFetch } from "@/lib/adminFetch";

const orderStatuses = {
  pending: { label: "قيد الانتظار", className: "is-pending" },
  processing: { label: "قيد التجهيز", className: "is-processing" },
  shipped: { label: "تم الشحن", className: "is-shipped" },
  "in delivery": { label: "قيد التوصيل", className: "is-delivery" },
  completed: { label: "مكتمل", className: "is-completed" },
  cancelled: { label: "ملغي", className: "is-cancelled" },
};

const numberFormatter = new Intl.NumberFormat("ar-EG");
const dateFormatter = new Intl.DateTimeFormat("ar-EG", { dateStyle: "medium" });

function formatDate(value) {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : dateFormatter.format(date);
}

function formatPrice(value) {
  const price = Number(value);
  return Number.isFinite(price) ? `${numberFormatter.format(price)} جنيه` : "—";
}

export default function AdminDashboard() {
  const { accessToken } = useUser();
  const [stats, setStats] = useState(null);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let active = true;

    const fetchDashboard = async () => {
      setLoading(true);
      setError("");

      try {
        const response = await adminFetch(endPoints.dashboard);
        const result = await response.json();
        if (!response.ok) {
          throw new Error(result.message || result.msg || "تعذر تحميل بيانات لوحة الإدارة");
        }
        if (!result.stats || !Array.isArray(result.latestOrders)) {
          throw new Error("استجابة بيانات لوحة الإدارة غير مكتملة");
        }

        if (active) {
          setStats(result.stats);
          setOrders(result.latestOrders);
        }
      } catch (fetchError) {
        console.error("Dashboard data loading failed:", fetchError);
        if (active) setError(fetchError.message || "حدث خطأ أثناء تحميل البيانات");
      } finally {
        if (active) setLoading(false);
      }
    };

    fetchDashboard();
    return () => {
      active = false;
    };
  }, [accessToken, retryCount]);

  const statCards = [
    { name: "إجمالي الطلبات", value: stats?.orders, icon: ShoppingCart },
    { name: "المنتجات", value: stats?.products, icon: Box },
    { name: "المستخدمون", value: stats?.users, icon: Users },
  ];

  if (loading) {
    return (
      <div className="dashboard-empty" role="status">
        <LoaderCircle className="animate-spin" size={25} aria-hidden="true" />
        <span>جارٍ تحميل ملخص المتجر...</span>
      </div>
    );
  }

  if (error) {
    return (
      <>
        <div className="dashboard-heading">
          <div className="dashboard-heading-copy">
            <p className="dashboard-eyebrow">نظرة عامة على المتجر</p>
            <h1>لوحة المعلومات</h1>
          </div>
        </div>
        <div className="dashboard-orders">
          <div className="dashboard-error" role="alert">
            <p>{error}</p>
            <button
              type="button"
              className="dashboard-retry"
              onClick={() => setRetryCount((count) => count + 1)}
            >
              إعادة المحاولة
            </button>
          </div>
        </div>
      </>
    );
  }

  return (
    <>
      <section className="dashboard-heading">
        <div className="dashboard-heading-copy">
          <p className="dashboard-eyebrow">نظرة عامة على المتجر</p>
          <h1>لوحة المعلومات</h1>
          <p className="dashboard-subtitle">ملخص سريع لأداء المتجر وآخر الطلبات.</p>
        </div>
        <div className="dashboard-actions">
          <Link className="dashboard-action" href="/admin/products">
            <Package size={16} aria-hidden="true" />
            إدارة المنتجات
          </Link>
          <Link className="dashboard-action is-primary" href="/admin/orders">
            عرض الطلبات
            <ArrowUpLeft size={16} aria-hidden="true" />
          </Link>
        </div>
      </section>

      <section className="dashboard-stats" aria-label="ملخص المتجر">
        {statCards.map(({ name, value, icon: Icon }) => (
          <article className="dashboard-stat" key={name}>
            <span className="dashboard-stat-icon">
              <Icon size={19} strokeWidth={1.8} aria-hidden="true" />
            </span>
            <span className="dashboard-stat-copy">
              <span>{name}</span>
              <strong>{Number.isFinite(Number(value)) ? numberFormatter.format(Number(value)) : "—"}</strong>
            </span>
          </article>
        ))}
      </section>

      <section className="dashboard-orders" aria-labelledby="latest-orders-title">
        <header className="dashboard-orders-header">
          <div>
            <h2 id="latest-orders-title">أحدث الطلبات</h2>
            <p>آخر الطلبات المسجلة في المتجر</p>
          </div>
          <Link className="dashboard-view-all" href="/admin/orders">
            جميع الطلبات
          </Link>
        </header>

        {orders.length === 0 ? (
          <div className="dashboard-empty">
            <ShoppingCart size={23} strokeWidth={1.6} aria-hidden="true" />
            <strong>لا توجد طلبات حتى الآن</strong>
            <span>ستظهر الطلبات الجديدة هنا.</span>
          </div>
        ) : (
          <div className="dashboard-orders-scroll">
            <table>
              <thead>
                <tr>
                  <th scope="col">رقم الطلب</th>
                  <th scope="col">العميل</th>
                  <th scope="col">التاريخ</th>
                  <th scope="col">الحالة</th>
                  <th scope="col">الإجمالي</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => {
                  const status = orderStatuses[order.orderStatus];
                  const orderNumber = order.orderId || (order._id ? order._id.slice(-5) : "—");

                  return (
                    <tr key={order._id || orderNumber}>
                      <td className="dashboard-order-id">#{orderNumber}</td>
                      <td>{order.user?.name || order.name || "—"}</td>
                      <td>{formatDate(order.createdAt)}</td>
                      <td>
                        <span className={`dashboard-status ${status?.className || ""}`}>
                          {status?.label || order.orderStatus || "غير محدد"}
                        </span>
                      </td>
                      <td>{formatPrice(order.totalPrice)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </>
  );
}
