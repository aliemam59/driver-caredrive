import { Outlet } from "react-router-dom";
import { Sidebar } from "./Sidebar";
import { MobileHeader } from "./MobileHeader";
import { BottomTabBar } from "./BottomTabBar";

export function Layout() {
  return (
    <div className="min-h-screen bg-background">
      <Sidebar />
      <MobileHeader />
      <main className="pb-20 lg:ml-64 lg:pb-0">
        <div className="container max-w-5xl py-6">
          <Outlet />
        </div>
      </main>
      <BottomTabBar />
    </div>
  );
}
