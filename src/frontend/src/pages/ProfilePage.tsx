import { ProtectedRoute } from "@/components/ProtectedRoute";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/hooks/useAuth";
import { Link } from "@tanstack/react-router";
import {
  Activity,
  Check,
  Copy,
  DatabaseBackup,
  FileText,
  Image as ImageIcon,
  Mail,
  Megaphone,
  ShieldCheck,
  UserRound,
  Users,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";
import { useEffect, useRef, useState } from "react";

interface CapabilityArea {
  label: string;
  description: string;
  to: "/admin" | "/admin/backup";
  icon: LucideIcon;
}

const capabilityAreas: CapabilityArea[] = [
  {
    label: "War Threads Updates",
    description: "Blog section",
    to: "/admin",
    icon: FileText,
  },
  {
    label: "ZTE Frank",
    description: "Blog section",
    to: "/admin",
    icon: FileText,
  },
  {
    label: "Healing Forums",
    description: "Blog section",
    to: "/admin",
    icon: FileText,
  },
  {
    label: "Dragon Wind Blog",
    description: "Blog section",
    to: "/admin",
    icon: FileText,
  },
  {
    label: "Base Rules",
    description: "Editable page",
    to: "/admin",
    icon: FileText,
  },
  {
    label: "Support Page",
    description: "Editable page",
    to: "/admin",
    icon: FileText,
  },
  {
    label: "About Page",
    description: "Editable page",
    to: "/admin",
    icon: FileText,
  },
  {
    label: "Ticker",
    description: "Scrolling messages",
    to: "/admin",
    icon: Activity,
  },
  {
    label: "Media",
    description: "Images and files",
    to: "/admin",
    icon: ImageIcon,
  },
  {
    label: "Contributors",
    description: "Roster management",
    to: "/admin",
    icon: Users,
  },
  {
    label: "Contact Submissions",
    description: "Inbox",
    to: "/admin",
    icon: Mail,
  },
  {
    label: "Broadcast Email",
    description: "Send to subscribers",
    to: "/admin",
    icon: Megaphone,
  },
  {
    label: "Backup & Restore",
    description: "Export and restore data",
    to: "/admin/backup",
    icon: DatabaseBackup,
  },
];

function CapabilityPanel({ isAdmin }: { isAdmin: boolean }) {
  return (
    <Card
      className="card-editorial mx-auto mt-6 max-w-3xl"
      data-ocid="profile.capability.panel"
    >
      <CardHeader className="border-b border-border pb-4">
        <div className="flex items-center gap-3">
          <ShieldCheck className="size-6 text-accent" />
          <CardTitle className="font-display text-2xl font-semibold text-foreground">
            {isAdmin ? "Admin Access" : "Contributor Access"}
          </CardTitle>
        </div>
        <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
          {isAdmin ? (
            "You have admin access across all content areas and pages of the site."
          ) : (
            <>
              You are on the contributor roster. You have{" "}
              <span className="font-semibold text-foreground">
                admin access
              </span>{" "}
              across all content areas and pages of the site.
            </>
          )}
        </p>
        <Link
          to="/admin"
          className="mt-3 inline-flex items-center gap-1.5 rounded border border-accent bg-accent px-3 py-1.5 text-sm font-medium text-accent-foreground transition-colors duration-200 hover:bg-accent/90"
          data-ocid="profile.capability.admin_link"
        >
          <ShieldCheck className="size-4" />
          Open Admin Content Area
        </Link>
      </CardHeader>
      <CardContent className="pt-6">
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
          Areas you can manage
        </p>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {capabilityAreas.map((area) => {
            const Icon = area.icon;
            return (
              <li key={area.label}>
                <Link
                  to={area.to}
                  className="group flex items-center gap-3 rounded-md border border-border bg-background px-3 py-2.5 transition-smooth hover:border-accent hover:bg-accent/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent"
                  data-ocid={`profile.capability.link.${area.label
                    .toLowerCase()
                    .replace(/[^a-z0-9]+/g, "_")
                    .replace(/^_|_$/g, "")}`}
                >
                  <Icon className="size-4 shrink-0 text-primary transition-colors group-hover:text-accent" />
                  <span className="min-w-0">
                    <span className="block truncate text-sm font-medium text-foreground">
                      {area.label}
                    </span>
                    <span className="block truncate text-xs text-muted-foreground">
                      {area.description}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </CardContent>
    </Card>
  );
}

function ProfileContent() {
  const { principal, isAdmin, isContributor } = useAuth();
  const canManageContent = isAdmin || isContributor;
  const principalText = principal ? principal.toText() : "";
  const [copied, setCopied] = useState(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const handleCopy = async () => {
    if (!principalText) return;
    try {
      await navigator.clipboard.writeText(principalText);
      setCopied(true);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  return (
    <div className="container py-10" data-ocid="profile.page">
      <Card className="card-editorial mx-auto max-w-3xl">
        <CardHeader className="flex flex-row items-center justify-between gap-4 border-b border-border pb-4">
          <div className="flex items-center gap-3">
            <UserRound className="size-6 text-primary" />
            <CardTitle className="font-display text-2xl font-semibold text-foreground">
              Profile
            </CardTitle>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleCopy}
            disabled={!principalText}
            aria-live="polite"
            data-ocid="profile.copy_button"
          >
            {copied ? (
              <>
                <Check className="mr-1.5 size-4 text-accent" />
                Copied!
              </>
            ) : (
              <>
                <Copy className="mr-1.5 size-4" />
                Copy
              </>
            )}
          </Button>
        </CardHeader>

        <CardContent className="pt-6">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            Internet Identity Principal ID
          </p>
          <p
            className="mt-2 break-all rounded-md border border-border bg-background px-4 py-3 font-mono text-sm leading-relaxed text-foreground"
            data-ocid="profile.principal.value"
          >
            {principalText || "Not available"}
          </p>
        </CardContent>
      </Card>

      {canManageContent && <CapabilityPanel isAdmin={isAdmin} />}
    </div>
  );
}

export function ProfilePage() {
  useEffect(() => {
    document.title = "Profile — Dragon Wind";
  }, []);

  return (
    <ProtectedRoute>
      <ProfileContent />
    </ProtectedRoute>
  );
}
