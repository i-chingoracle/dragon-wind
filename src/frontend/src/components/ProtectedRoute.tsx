import { useAuth } from "@/hooks/useAuth";
import type { ReactNode } from "react";

interface ProtectedRouteProps {
  children: ReactNode;
  requireAdmin?: boolean;
  requireContributor?: boolean;
}

export function ProtectedRoute({
  children,
  requireAdmin = false,
  requireContributor = false,
}: ProtectedRouteProps) {
  const { isAuthenticated, isAdmin, isContributor, isLoading, login } =
    useAuth();

  if (isLoading) {
    return (
      <div
        className="flex items-center justify-center py-24"
        data-ocid="protected.loading_state"
      >
        <div className="h-8 w-8 animate-spin rounded-full border-2 border-accent border-t-transparent" />
      </div>
    );
  }

  if (!isAuthenticated) {
    return (
      <div
        className="flex flex-col items-center justify-center gap-5 py-24"
        data-ocid="protected.auth_required"
      >
        <p className="text-lg font-medium text-primary">Login required</p>
        <p className="text-sm text-muted-foreground">
          Please log in to access this page.
        </p>
        <button
          type="button"
          onClick={login}
          className="rounded bg-accent px-5 py-2 text-sm font-medium text-accent-foreground transition-colors duration-200 hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background"
          data-ocid="protected.login_button"
        >
          Login with Internet Identity
        </button>
      </div>
    );
  }

  if (requireAdmin && !isAdmin) {
    return (
      <div
        className="flex flex-col items-center justify-center py-24"
        data-ocid="protected.admin_required"
      >
        <p className="text-lg font-medium text-primary">Restricted</p>
        <p className="text-sm text-muted-foreground">
          You do not have access to this area.
        </p>
      </div>
    );
  }

  if (requireContributor && !isAdmin && !isContributor) {
    return (
      <div
        className="flex flex-col items-center justify-center py-24"
        data-ocid="protected.contributor_required"
      >
        <p className="text-lg font-medium text-primary">Restricted</p>
        <p className="text-sm text-muted-foreground">
          You do not have access to this area.
        </p>
      </div>
    );
  }

  return <>{children}</>;
}
