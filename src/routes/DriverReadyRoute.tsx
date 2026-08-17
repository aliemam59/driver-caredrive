import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { useDriverApplication } from "@/hooks/useDriverApplication";
import { Spinner } from "@/components/ui/spinner";

/**
 * Reproduces DriverReadyRoute.jsx (spec section 4.3):
 *  - not authenticated -> /login
 *  - role !== "driver" -> /home (still lets driver-hopefuls reach /home,
 *    /driver-apply, /driver-profile, /settings, just not the trip screens)
 *  - role === "driver" but application isn't fully approved (all 4 stages
 *    "approved") -> /driver-apply
 *  - otherwise render the nested route
 *
 * This gate is enforced client-side only, matching the source app (spec
 * open item #6) — nothing here should be read as a security boundary.
 */
export function DriverReadyRoute() {
  const { user, isAuthenticated, isLoading: authLoading } = useAuth();
  const { isFullyApproved, isLoading: appLoading } = useDriverApplication();
  const location = useLocation();

  if (authLoading || appLoading) {
    return (
      <div className="flex h-screen w-full items-center justify-center">
        <Spinner />
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  if (user?.role !== "driver") {
    return <Navigate to="/home" replace />;
  }

  if (!isFullyApproved) {
    return <Navigate to="/driver-apply" replace />;
  }

  return <Outlet />;
}
