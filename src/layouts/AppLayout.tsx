import { useState } from "react";
import { Outlet } from "react-router-dom";
import AppSidebar from "../components/AppSidebar";
import BottomNav from "../components/BottomNav";
import Header from "../components/Header";
import PwaBanners from "../components/PwaBanners";

export default function AppLayout() {
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);

  return (
    <div className="min-h-screen bg-background text-text-primary">
      <div aria-hidden className="aurora pointer-events-none fixed inset-0" />

      <div className="relative flex min-h-screen">
        <AppSidebar collapsed={sidebarCollapsed} />

        <div className="flex min-h-screen min-w-0 flex-1 flex-col">
          <Header
            sidebarCollapsed={sidebarCollapsed}
            onToggleSidebar={() => setSidebarCollapsed((value) => !value)}
          />
          {/*
            pb-24 dưới xl: chừa chỗ cho `BottomNav` (fixed) — thiếu là nội dung cuối trang
            bị thanh nav che mất.
          */}
          <main className="flex-1 px-3 pb-24 pt-5 sm:px-6 xl:px-7 xl:pb-8">
            <Outlet />
          </main>
        </div>
      </div>

      <BottomNav />
      <PwaBanners aboveBottomNav />
    </div>
  );
}
