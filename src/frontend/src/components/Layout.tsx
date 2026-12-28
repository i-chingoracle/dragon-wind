import { Ticker } from "@/components/Ticker";
import { useAuth } from "@/hooks/useAuth";
import { Link, useRouterState } from "@tanstack/react-router";
import {
  LogIn,
  LogOut,
  Menu,
  Moon,
  Shield,
  Sun,
  UserRound,
  X,
} from "lucide-react";
import { useTheme } from "next-themes";
import { type ReactNode, useState } from "react";

interface LayoutProps {
  children: ReactNode;
}

const navLinks = [
  { to: "/support", label: "Support" },
  { to: "/about", label: "About" },
  { to: "/base-rules", label: "Base Rules" },
  { to: "/contact", label: "Contact" },
] as const;

export function Layout({ children }: LayoutProps) {
  const { isAuthenticated, isAdmin, isContributor, login, logout, isLoading } =
    useAuth();
  // Admins and roster contributors share the same admin content area.
  const canManageContent = isAdmin || isContributor;
  const [mobileOpen, setMobileOpen] = useState(false);
  const router = useRouterState();
  const currentPath = router.location.pathname;
  const { theme, setTheme } = useTheme();

  const toggleTheme = () => {
    setTheme(theme === "dark" ? "light" : "dark");
  };
  const isDark = theme === "dark";

  return (
    <div className="flex min-h-screen flex-col bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 w-full border-b border-accent bg-card shadow-subtle">
        <div className="container flex h-16 items-center justify-between">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-3 focus:outline-none">
            <img
              src="/assets/header-logo.png"
              alt="Dragon Wind — an unofficial archive of the Fractal Guardians"
              className="h-12 w-auto max-w-[360px] object-contain"
              onError={(e) => {
                const t = e.currentTarget;
                t.style.display = "none";
                const sibling = t.nextElementSibling as HTMLElement | null;
                if (sibling) sibling.style.display = "block";
              }}
            />
            <span
              className="hidden font-display text-xl font-bold text-primary"
              style={{ display: "none" }}
            >
              Dragon Wind
            </span>
          </Link>

          {/* Desktop Nav */}
          <nav className="hidden items-center gap-1 md:flex">
            {navLinks.map((link) => (
              <Link
                key={link.to}
                to={link.to}
                className="rounded px-3 py-2 text-sm font-medium transition-colors duration-200 hover:text-accent data-[active=true]:text-accent"
                data-active={currentPath === link.to}
                data-ocid={`nav.${link.label.toLowerCase().replace(/\s+/g, "_")}.link`}
              >
                {link.label}
              </Link>
            ))}
            {isAuthenticated && (
              <Link
                to="/profile"
                className="flex items-center gap-1.5 rounded px-3 py-2 text-sm font-medium transition-colors duration-200 hover:text-accent data-[active=true]:text-accent"
                data-active={currentPath === "/profile"}
                data-ocid="nav.profile.link"
              >
                <UserRound className="size-3.5" />
                Profile
              </Link>
            )}
            {canManageContent && (
              <Link
                to="/admin"
                className="flex items-center gap-1.5 rounded px-3 py-2 text-sm font-medium transition-colors duration-200 hover:text-accent data-[active=true]:text-accent"
                data-active={currentPath === "/admin"}
                data-ocid="nav.admin.link"
              >
                <Shield className="size-3.5" />
                Admin
              </Link>
            )}
            {/* Auth button */}
            {isAuthenticated ? (
              <button
                type="button"
                onClick={logout}
                disabled={isLoading}
                className="ml-3 flex items-center gap-1.5 rounded border border-accent bg-accent px-3 py-1.5 text-sm font-medium text-accent-foreground transition-colors duration-200 hover:bg-accent/90 disabled:opacity-50"
                data-ocid="auth.logout_button"
              >
                <LogOut className="size-3.5" />
                Logout
              </button>
            ) : (
              <button
                type="button"
                onClick={login}
                disabled={isLoading}
                className="ml-3 flex items-center gap-1.5 rounded border border-accent bg-accent px-3 py-1.5 text-sm font-medium text-accent-foreground transition-colors duration-200 hover:bg-accent/90 disabled:opacity-50"
                data-ocid="auth.login_button"
              >
                <LogIn className="size-3.5" />
                Login
              </button>
            )}
            {/* Theme toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={
                isDark ? "Switch to light theme" : "Switch to dark theme"
              }
              title={isDark ? "Switch to light theme" : "Switch to dark theme"}
              className="ml-2 flex size-9 items-center justify-center rounded border border-accent text-primary transition-colors duration-200 hover:bg-accent hover:text-accent-foreground"
              data-ocid="nav.theme_toggle"
            >
              {isDark ? (
                <Sun className="size-4" />
              ) : (
                <Moon className="size-4" />
              )}
            </button>
          </nav>

          {/* Mobile toggle */}
          <button
            type="button"
            className="rounded p-2 text-primary md:hidden"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="Toggle menu"
            data-ocid="nav.mobile_toggle"
          >
            {mobileOpen ? (
              <X className="size-5" />
            ) : (
              <Menu className="size-5" />
            )}
          </button>
        </div>

        {/* Mobile Nav */}
        {mobileOpen && (
          <div className="border-t border-accent bg-card md:hidden">
            <nav className="container flex flex-col gap-1 py-3">
              {navLinks.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  onClick={() => setMobileOpen(false)}
                  className="rounded px-3 py-2 text-sm font-medium text-primary transition-colors duration-200 hover:text-accent data-[active=true]:text-accent"
                  data-active={currentPath === link.to}
                  data-ocid={`nav.mobile.${link.label.toLowerCase().replace(/\s+/g, "_")}.link`}
                >
                  {link.label}
                </Link>
              ))}
              {isAuthenticated && (
                <Link
                  to="/profile"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-1.5 rounded px-3 py-2 text-sm font-medium text-primary transition-colors duration-200 hover:text-accent data-[active=true]:text-accent"
                  data-active={currentPath === "/profile"}
                  data-ocid="nav.mobile.profile.link"
                >
                  <UserRound className="size-4" />
                  Profile
                </Link>
              )}
              {canManageContent && (
                <Link
                  to="/admin"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-1.5 rounded px-3 py-2 text-sm font-medium text-primary transition-colors duration-200 hover:text-accent data-[active=true]:text-accent"
                  data-active={currentPath === "/admin"}
                  data-ocid="nav.mobile.admin.link"
                >
                  <Shield className="size-4" />
                  Admin
                </Link>
              )}
              {isAuthenticated ? (
                <button
                  type="button"
                  onClick={() => {
                    logout();
                    setMobileOpen(false);
                  }}
                  className="flex items-center gap-1.5 rounded px-3 py-2 text-left text-sm font-medium text-primary transition-colors duration-200 hover:text-accent"
                  data-ocid="auth.mobile.logout_button"
                >
                  <LogOut className="size-4" />
                  Logout
                </button>
              ) : (
                <button
                  type="button"
                  onClick={() => {
                    login();
                    setMobileOpen(false);
                  }}
                  className="flex items-center gap-1.5 rounded px-3 py-2 text-left text-sm font-medium text-primary transition-colors duration-200 hover:text-accent"
                  data-ocid="auth.mobile.login_button"
                >
                  <LogIn className="size-4" />
                  Login
                </button>
              )}
              {/* Mobile theme toggle */}
              <button
                type="button"
                onClick={toggleTheme}
                aria-label={
                  isDark ? "Switch to light theme" : "Switch to dark theme"
                }
                title={
                  isDark ? "Switch to light theme" : "Switch to dark theme"
                }
                className="flex items-center gap-1.5 rounded px-3 py-2 text-left text-sm font-medium text-primary transition-colors duration-200 hover:text-accent"
                data-ocid="nav.mobile.theme_toggle"
              >
                {isDark ? (
                  <Sun className="size-4" />
                ) : (
                  <Moon className="size-4" />
                )}
                {isDark ? "Light theme" : "Dark theme"}
              </button>
            </nav>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1 bg-background">{children}</main>

      {/* Footer */}
      <footer className="border-t border-accent bg-card">
        <div className="container py-5">
          <div className="flex flex-col items-center justify-between gap-3 sm:flex-row">
            <p className="text-xs text-muted-foreground">
              &copy; {new Date().getFullYear()} Dragon Wind. Built with love
              using{" "}
              <a
                href={`https://caffeine.ai?utm_source=caffeine-footer&utm_medium=referral&utm_content=${encodeURIComponent(typeof window !== "undefined" ? window.location.hostname : "dragon-wind")}`}
                target="_blank"
                rel="noopener noreferrer"
                className="underline underline-offset-2 text-accent"
              >
                caffeine.ai
              </a>
            </p>
            <div className="flex items-center gap-4">
              {navLinks.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  className="text-xs text-accent transition-colors duration-200 hover:text-primary"
                  data-ocid={`footer.${link.label.toLowerCase().replace(/\s+/g, "_")}.link`}
                >
                  {link.label}
                </Link>
              ))}
            </div>
          </div>
        </div>
        <Ticker />
      </footer>
    </div>
  );
}
