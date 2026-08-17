import { NavLink, useLocation, useNavigate } from "react-router-dom";
import { cn } from "@/lib/utils";
import { BOTTOM_TAB_LINKS } from "./navConfig";

/**
 * Spec calls for per-tab scroll/sub-navigation memory (useTabStack) when
 * re-tapping an active tab. Simplified here to "always reset to tab root",
 * called out in the plan as a deliberate simplification.
 */
export function BottomTabBar() {
  const location = useLocation();
  const navigate = useNavigate();

  return (
    <nav className="safe-bottom fixed inset-x-0 bottom-0 z-20 flex border-t border-border bg-background lg:hidden">
      {BOTTOM_TAB_LINKS.map((link) => {
        const isActive = location.pathname === link.to;
        return (
          <NavLink
            key={link.to}
            to={link.to}
            onClick={(e) => {
              if (isActive) {
                e.preventDefault();
                window.scrollTo({ top: 0, behavior: "smooth" });
              } else {
                navigate(link.to);
              }
            }}
            className={cn(
              "nav-link flex flex-1 flex-col items-center gap-0.5 py-2 text-[11px] font-medium",
              isActive ? "text-primary" : "text-muted-foreground",
            )}
          >
            <link.icon className="h-5 w-5" />
            {link.label}
          </NavLink>
        );
      })}
    </nav>
  );
}
