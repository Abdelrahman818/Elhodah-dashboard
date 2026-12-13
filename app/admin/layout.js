"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import {
  Boxes,
  ExternalLink,
  LayoutDashboard,
  LogOut,
  Mail,
  Menu,
  Package,
  ShoppingBag,
  Truck,
  Users,
  UserPlus,
  UserRound,
  X,
} from "lucide-react";
import { useUser } from "@/context/UserContext";
import { endPoints } from "@/config";
import { adminFetch } from "@/lib/adminFetch";

const navigationSections = [
  {
    label: "الرئيسية",
    items: [
      { name: "نظرة عامة", icon: LayoutDashboard, href: "/admin" },
    ],
  },
  {
    label: "إدارة المتجر",
    items: [
      { name: "الطلبات", icon: ShoppingBag, href: "/admin/orders" },
      { name: "المنتجات", icon: Package, href: "/admin/products" },
      { name: "التصنيفات", icon: Boxes, href: "/admin/categories" },
      { name: "رسائل العملاء", icon: Mail, href: "/admin/contacts" },
      { name: "رسوم التوصيل", icon: Truck, href: "/admin/shipping-rates" },
    ],
  },
  {
    label: "الحساب",
    items: [
      { name: "ملفي الشخصي", icon: UserRound, href: "/admin/profile" },
    ],
  },
  {
    label: "الحسابات",
    items: [
      { name: "المستخدمون", icon: Users, href: "/admin/users" },
      { name: "إنشاء مسؤول", icon: UserPlus, href: "/admin/admins", superAdminOnly: true },
    ],
  },
];

function getInitial(name) {
  return name?.trim()?.charAt(0)?.toLocaleUpperCase() || "A";
}

export default function AdminLayout({ children }) {
  const [sidebarState, setSidebarState] = useState({ pathname: null, open: false });
  const [isAdmin, setIsAdmin] = useState(false);
  const [checkingAdmin, setCheckingAdmin] = useState(true);
  const router = useRouter();
  const pathname = usePathname();
  const { user, isLoggedIn, logout, accessToken, loading: userLoading } = useUser();
  const sidebarOpen = sidebarState.pathname === pathname && sidebarState.open;
  const setSidebarOpen = (nextOpen) => {
    setSidebarState({
      pathname,
      open: typeof nextOpen === "function" ? nextOpen(sidebarOpen) : nextOpen,
    });
  };

  useEffect(() => {
    let active = true;

    const checkAdminAccess = async () => {
      if (userLoading) return;

      if (!isLoggedIn) {
        router.replace("/auth/login");
        setCheckingAdmin(false);
        return;
      }

      try {
        const response = await adminFetch(endPoints.getRole);
        const result = await response.json();
        if (!response.ok || !result.successful || !result.isAdmin) {
          await logout();
          router.replace("/auth/login");
          return;
        }

        if (active) setIsAdmin(true);
      } catch (error) {
        console.error("Error checking admin status:", error);
        if (active) router.replace("/auth/login");
      } finally {
        if (active) setCheckingAdmin(false);
      }
    };

    checkAdminAccess();
    return () => {
      active = false;
    };
  }, [accessToken, isLoggedIn, userLoading, router, logout]);

  useEffect(() => {
    if (checkingAdmin || userLoading || !isAdmin || pathname !== "/admin/admins") return;
    if (user?.isSuperAdmin !== true) router.replace("/admin/users");
  }, [checkingAdmin, isAdmin, pathname, router, user?.isSuperAdmin, userLoading]);

  const handleLogout = async () => {
    setSidebarOpen(false);
    await logout();
    router.replace("/auth/login");
  };

  const currentPage = navigationSections
    .flatMap((section) => section.items)
    .find((item) => item.href === pathname);

  if (checkingAdmin || userLoading) {
    return (
      <div className="admin-loading">
        <span className="admin-loading-mark" aria-hidden="true">E</span>
        <p>جارٍ تجهيز لوحة الإدارة...</p>
      </div>
    );
  }

  if (!isAdmin || (pathname === "/admin/admins" && user?.isSuperAdmin !== true)) return null;

  return (
    <div className="admin-shell">
      {sidebarOpen && (
        <button
          type="button"
          className="admin-sidebar-backdrop"
          aria-label="إغلاق القائمة"
          onClick={() => setSidebarOpen(false)}
        />
      )}

      <aside
        id="admin-sidebar"
        className={`admin-sidebar${sidebarOpen ? " is-open" : ""}`}
        aria-label="قائمة الإدارة"
      >
        <Link href="/admin" className="admin-brand" onClick={() => setSidebarOpen(false)}>
          <span className="admin-brand-mark" aria-hidden="true">E</span>
          <span className="admin-brand-copy">
            <strong>EL HODA</strong>
            <small>إدارة المتجر</small>
          </span>
        </Link>

        <nav className="admin-navigation">
          {navigationSections.map((section) => (
            <div className="admin-nav-section" key={section.label}>
              <p className="admin-nav-label">{section.label}</p>
              {section.items
                .filter(({ superAdminOnly }) => !superAdminOnly || user?.isSuperAdmin === true)
                .map(({ name, icon: Icon, href }) => {
                const isActive = pathname === href;
                return (
                  <Link
                    key={href}
                    href={href}
                    aria-current={isActive ? "page" : undefined}
                    className={`admin-nav-link${isActive ? " is-active" : ""}`}
                    onClick={() => setSidebarOpen(false)}
                  >
                    <Icon size={18} strokeWidth={1.8} aria-hidden="true" />
                    <span>{name}</span>
                  </Link>
                );
              })}
            </div>
          ))}
        </nav>

        <div className="admin-sidebar-bottom">
          <a
            href="https://elhdoah.shop"
            target="_blank"
            rel="noreferrer"
            className="admin-shop-link"
          >
            <ExternalLink size={17} aria-hidden="true" />
            <span>عرض المتجر</span>
          </a>
          <div className="admin-account">
            <span className="admin-avatar" aria-hidden="true">{getInitial(user?.name)}</span>
            <span className="admin-account-copy">
              <strong>{user?.name || "مدير المتجر"}</strong>
              <small>مسؤول</small>
            </span>
            <button
              type="button"
              className="admin-logout"
              onClick={handleLogout}
              aria-label="تسجيل الخروج"
              title="تسجيل الخروج"
            >
              <LogOut size={17} aria-hidden="true" />
            </button>
          </div>
        </div>
      </aside>

      <div className="admin-main">
        <header className="admin-topbar">
          <button
            type="button"
            className="admin-menu-toggle"
            aria-label={sidebarOpen ? "إغلاق القائمة" : "فتح القائمة"}
            aria-expanded={sidebarOpen}
            aria-controls="admin-sidebar"
            onClick={() => setSidebarOpen((open) => !open)}
          >
            {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
          <div className="admin-breadcrumb">
            <span>EL HODA</span>
            <span className="admin-breadcrumb-divider">/</span>
            <strong>{currentPage?.name || "لوحة الإدارة"}</strong>
          </div>
          <div className="admin-topbar-account">
            <span className="admin-avatar" aria-hidden="true">{getInitial(user?.name)}</span>
            <span>{user?.name || "مدير المتجر"}</span>
          </div>
        </header>

        <main className="admin-content">{children}</main>
        <footer className="admin-footer">
          <span>EL HODA · مساحة عمل الإدارة</span>
          <span>كل الحقوق محفوظة</span>
        </footer>
      </div>
    </div>
  );
}
