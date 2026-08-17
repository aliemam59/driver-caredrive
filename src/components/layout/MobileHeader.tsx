import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Menu, ChevronLeft, Car } from "lucide-react";
import { Button } from "@/components/ui/button";
import { NotificationBell } from "./NotificationBell";
import { DrawerNav } from "./DrawerNav";
import { isChildRoute, childRouteTitle } from "./navConfig";

export function MobileHeader() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();
  const isChild = isChildRoute(location.pathname);

  return (
    <>
      <header className="safe-top sticky top-0 z-20 flex h-14 items-center justify-between border-b border-border bg-background px-4 lg:hidden">
        {isChild ? (
          <button
            className="flex items-center gap-1 text-sm font-medium"
            onClick={() => navigate(-1)}
          >
            <ChevronLeft className="h-5 w-5" />
            <span className="font-heading font-bold">{childRouteTitle(location.pathname)}</span>
          </button>
        ) : (
          <button className="flex items-center gap-2" onClick={() => setDrawerOpen(true)}>
            <Menu className="h-5 w-5" />
          </button>
        )}

        {!isChild && (
          <div className="flex items-center gap-1.5">
            <Car className="h-5 w-5 text-primary" />
            <span className="font-heading font-bold">CareDrive</span>
          </div>
        )}

        <NotificationBell />
      </header>

      <DrawerNav open={drawerOpen} onOpenChange={setDrawerOpen} />
    </>
  );
}
