import { Home, Car, Zap, Wallet, UserRound, Settings, type LucideIcon } from "lucide-react";

export interface NavLink {
  to: string;
  label: string;
  icon: LucideIcon;
}

export const NAV_LINKS: NavLink[] = [
  { to: "/home", label: "Home", icon: Home },
  { to: "/driver-trips", label: "My Trips", icon: Car },
  { to: "/available-trips", label: "Available Trips", icon: Zap },
  { to: "/driver-wallet", label: "Wallet", icon: Wallet },
  { to: "/driver-profile", label: "My Profile", icon: UserRound },
  { to: "/settings", label: "Settings", icon: Settings },
];

export const BOTTOM_TAB_LINKS: NavLink[] = [
  { to: "/home", label: "Home", icon: Home },
  { to: "/driver-trips", label: "Trips", icon: Car },
  { to: "/driver-wallet", label: "Wallet", icon: Wallet },
];

export const CHILD_ROUTE_TITLES: Record<string, string> = {
  "/driver-apply": "Driver Application",
  "/driver-profile": "Driver Profile",
  "/settings": "Settings",
};

export function isChildRoute(pathname: string): boolean {
  if (pathname.startsWith("/trip/")) return true;
  return Object.keys(CHILD_ROUTE_TITLES).some((p) => pathname.startsWith(p));
}

export function childRouteTitle(pathname: string): string {
  if (pathname.startsWith("/trip/")) return "Trip Details";
  for (const [prefix, title] of Object.entries(CHILD_ROUTE_TITLES)) {
    if (pathname.startsWith(prefix)) return title;
  }
  return "CareDrive";
}
