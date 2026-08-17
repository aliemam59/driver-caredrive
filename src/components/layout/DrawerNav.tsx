import { NavLink } from "react-router-dom";
import { LogOut } from "lucide-react";
import { Dialog, DialogContent, DialogTitle } from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { NAV_LINKS } from "./navConfig";
import { useAuth } from "@/hooks/useAuth";

interface Props {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function DrawerNav({ open, onOpenChange }: Props) {
  const { user, logout } = useAuth();

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="left-0 top-0 h-full max-h-none w-72 max-w-[80vw] translate-x-0 translate-y-0 rounded-none p-0 safe-top safe-bottom">
        <DialogTitle className="sr-only">Navigation menu</DialogTitle>
        <div className="flex h-full flex-col">
          <div className="border-b border-border p-4">
            <p className="font-heading text-lg font-bold">CareDrive</p>
            <p className="text-xs text-muted-foreground">{user?.email}</p>
          </div>
          <nav className="flex-1 space-y-1 p-3">
            {NAV_LINKS.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                onClick={() => onOpenChange(false)}
                className={({ isActive }) =>
                  cn(
                    "nav-link flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium",
                    isActive
                      ? "bg-primary/10 text-primary"
                      : "text-muted-foreground hover:bg-accent",
                  )
                }
              >
                <link.icon className="h-4 w-4" />
                {link.label}
              </NavLink>
            ))}
          </nav>
          <div className="border-t border-border p-4">
            <Button
              variant="outline"
              size="sm"
              className="w-full border-destructive text-destructive"
              onClick={() => {
                onOpenChange(false);
                logout();
              }}
            >
              <LogOut className="h-4 w-4" /> Log out
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
