import { NavLink } from "react-router-dom";
import { Car, LogOut } from "lucide-react";
import { cn } from "@/lib/utils";
import { NAV_LINKS } from "./navConfig";
import { NotificationBell } from "./NotificationBell";
import { useAuth } from "@/hooks/useAuth";
import { Button } from "@/components/ui/button";

export function Sidebar() {
  const { user, logout } = useAuth();
  const initial = (user?.full_name || user?.email || "D").charAt(0).toUpperCase();

  return (
    <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-border bg-sidebar safe-top lg:flex">
      <div className="flex items-center gap-2 px-5 py-6">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-primary to-blue-700">
          <Car className="h-5 w-5 text-white" />
        </div>
        <div>
          <p className="font-heading text-lg font-bold leading-none">CareDrive</p>
          <p className="text-xs text-muted-foreground">Driver Portal</p>
        </div>
      </div>

      <nav className="flex-1 space-y-1 px-3">
        {NAV_LINKS.map((link) => (
          <NavLink
            key={link.to}
            to={link.to}
            className={({ isActive }) =>
              cn(
                "nav-link flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors",
                isActive
                  ? "bg-primary/10 text-primary"
                  : "text-muted-foreground hover:bg-accent hover:text-accent-foreground",
              )
            }
          >
            <link.icon className="h-4 w-4" />
            {link.label}
          </NavLink>
        ))}
      </nav>

      <div className="space-y-3 border-t border-border p-4 safe-bottom">
        <div className="flex items-center justify-between">
          <span className="text-xs font-medium text-muted-foreground">Notifications</span>
          <NotificationBell />
        </div>

        <div className="flex items-center gap-3 rounded-md bg-accent/50 p-2">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-indigo-600 text-sm font-bold text-white">
            {initial}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium">{user?.full_name || user?.email}</p>
            <p className="text-xs text-muted-foreground">Driver Account</p>
          </div>
        </div>

        {/* Language switcher placeholder — app currently ships English-only; slot kept for i18n follow-up */}
        <Button variant="ghost" size="sm" className="w-full justify-start text-muted-foreground" disabled>
          🌐 English
        </Button>

        <Button
          variant="outline"
          size="sm"
          className="w-full border-destructive text-destructive hover:bg-destructive/10 hover:text-destructive"
          onClick={() => logout()}
        >
          <LogOut className="h-4 w-4" /> Log out
        </Button>
      </div>
    </aside>
  );
}
