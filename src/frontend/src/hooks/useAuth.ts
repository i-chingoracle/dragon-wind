import { createActor } from "@/backend";
import { useInternetIdentity } from "@caffeineai/core-infrastructure";
import { useActor } from "@caffeineai/core-infrastructure";
import type { Principal } from "@icp-sdk/core/principal";
import { useCallback, useEffect, useMemo, useState } from "react";

export interface AuthState {
  principal: Principal | null;
  /** True for admins and for contributors granted admin capability. */
  isAdmin: boolean;
  /** True for admins and for roster contributors. */
  isContributor: boolean;
  /** True only for a signed-in principal on the contributor roster. */
  isRosterContributor: boolean;
  isViewer: boolean;
  isAuthenticated: boolean;
  isLoading: boolean;
}

export function useAuth(): AuthState & {
  login: () => void;
  logout: () => void;
} {
  const { identity, login, clear, loginStatus } = useInternetIdentity();
  const { actor } = useActor(createActor);

  const [isAdmin, setIsAdmin] = useState(false);
  const [isRosterContributor, setIsRosterContributor] = useState(false);
  const [roleLoading, setRoleLoading] = useState(false);

  const isAuthenticated = loginStatus === "success" && !!identity;
  const principal = identity?.getPrincipal() ?? null;

  useEffect(() => {
    if (!actor || !isAuthenticated) {
      setIsAdmin(false);
      setIsRosterContributor(false);
      return;
    }
    let cancelled = false;
    setRoleLoading(true);
    // The backend resolves the caller's capability in one call: admins keep
    // admin access, and roster contributors are granted admin capability.
    actor
      .getCallerCapabilities()
      .then((capabilities) => {
        if (!cancelled) {
          setIsAdmin(capabilities.hasAdminCapability);
          setIsRosterContributor(capabilities.isContributor);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setIsAdmin(false);
          setIsRosterContributor(false);
        }
      })
      .finally(() => {
        if (!cancelled) setRoleLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [actor, isAuthenticated]);

  const handleLogin = useCallback(() => login(), [login]);
  const handleLogout = useCallback(() => {
    clear();
    setIsAdmin(false);
    setIsRosterContributor(false);
  }, [clear]);

  const state = useMemo(
    () => ({
      principal,
      isAdmin,
      isContributor: isAdmin || isRosterContributor,
      isRosterContributor,
      isViewer: !isAuthenticated,
      isAuthenticated,
      isLoading: loginStatus === "logging-in" || roleLoading,
    }),
    [
      principal,
      isAdmin,
      isRosterContributor,
      isAuthenticated,
      loginStatus,
      roleLoading,
    ],
  );

  return { ...state, login: handleLogin, logout: handleLogout };
}
