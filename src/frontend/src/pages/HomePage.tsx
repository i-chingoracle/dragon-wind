import { Card, CardContent } from "@/components/ui/card";
import {
  useDragonWindEntries,
  useHealingForumsEntries,
  useWarThreadsEntries,
  useZTEFrankEntries,
} from "@/hooks/useBackend";
import type { BlogEntry, BlogSection } from "@/types";
import { Link } from "@tanstack/react-router";
import { ArrowRight, Calendar, FileText } from "lucide-react";
import { motion } from "motion/react";
import { useEffect } from "react";
import { ShareBar } from "../components/ShareBar";

function stripHtml(html: string): string {
  if (typeof document === "undefined") return html.replace(/<[^>]*>/g, "");
  const tmp = document.createElement("div");
  tmp.innerHTML = html;
  return tmp.textContent || tmp.innerText || "";
}

function archiveLabel(count: number | undefined): string {
  if (count === undefined) return "Full Archive";
  return `Full Archive (${count} entries)`;
}

function BlogCard({
  entry,
  section,
  compact = false,
}: { entry: BlogEntry; section: BlogSection; compact?: boolean }) {
  const excerpt = stripHtml(entry.content).slice(0, compact ? 120 : 200);
  const to = `/${section}/${entry.id}`;
  const shareUrl = `${typeof window !== "undefined" ? window.location.origin : ""}/${section}/${entry.id}`;

  return (
    <div
      className="group relative flex flex-col overflow-hidden rounded-lg border border-border bg-card shadow-sm transition-all duration-200 hover:shadow-md hover:-translate-y-0.5"
      data-ocid={`${section}.item.${Number(entry.id)}`}
    >
      <div className="absolute left-0 top-0 h-full w-0.5 bg-primary/70" />
      <Link
        to={to}
        className="flex flex-col gap-2 pl-5 focus:outline-none flex-1 block"
        style={{
          padding: compact
            ? "1rem 1rem 0.5rem 1.25rem"
            : "1.25rem 1.25rem 0.5rem 1.25rem",
        }}
      >
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <Calendar className="size-3" />
          <span>
            {new Date(entry.date).toLocaleDateString("en-US", {
              year: "numeric",
              month: "long",
              day: "numeric",
            })}
          </span>
        </div>
        <h3
          className={`font-display font-bold text-foreground group-hover:text-primary transition-colors leading-snug ${compact ? "text-base" : "text-lg"}`}
        >
          {entry.title}
        </h3>
        {!compact && (
          <p className="text-sm leading-relaxed text-muted-foreground line-clamp-3">
            {excerpt}
            {excerpt.length >= 200 ? "\u2026" : ""}
          </p>
        )}
        {compact && excerpt && (
          <p className="text-xs leading-relaxed text-muted-foreground line-clamp-2">
            {excerpt}
            {excerpt.length >= 120 ? "\u2026" : ""}
          </p>
        )}
        <div className="flex items-center gap-1 text-xs font-medium text-primary mt-1">
          <span>Read more</span>
          <ArrowRight className="size-3 transition-transform group-hover:translate-x-0.5" />
        </div>
      </Link>
      <div
        className="px-5 pb-3 pt-2 border-t border-border/30"
        role="presentation"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.stopPropagation()}
      >
        <ShareBar url={shareUrl} title={entry.title} />
      </div>
    </div>
  );
}

function EmptyState({ message }: { message: string }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-lg border border-dashed border-border bg-card/50 py-12 text-center">
      <FileText className="mb-3 size-8 text-muted-foreground/60" />
      <p className="text-sm text-muted-foreground">{message}</p>
    </div>
  );
}

export function HomePage() {
  useEffect(() => {
    document.title = "Dragon Wind";
  }, []);
  const { data: warThreads = [], isLoading: wtLoading } =
    useWarThreadsEntries();
  const { data: zteFrank = [], isLoading: zfLoading } = useZTEFrankEntries();
  const { data: healingForums = [], isLoading: hfLoading } =
    useHealingForumsEntries();
  const { data: dragonWind = [], isLoading: dwLoading } =
    useDragonWindEntries();

  const warThreadsDisplay = warThreads.slice(0, 3);
  const healingForumsDisplay = healingForums.slice(0, 3);
  const dragonWindDisplay = dragonWind.slice(0, 3);
  const zteFrankDisplay = zteFrank.slice(0, 3);

  const noEntriesYet = "No entries yet";

  return (
    <div className="flex flex-col gap-0 pb-16">
      {/* HERO: War Threads — 3-column card grid */}
      <section className="bg-muted/20 border-b border-border">
        <div className="container py-10 md:py-14">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5 }}
          >
            <div className="flex items-center justify-between mb-6 pb-3 border-b border-border">
              <h2 className="font-display text-3xl font-bold text-foreground">
                War Threads
              </h2>
              <Link
                to="/war-threads"
                className="text-sm font-medium text-primary hover:text-foreground transition-colors"
                data-ocid="war-threads.full_archive_link"
              >
                {archiveLabel(wtLoading ? undefined : warThreads.length)} →
              </Link>
            </div>

            {wtLoading ? (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-52 animate-pulse rounded-lg bg-muted"
                  />
                ))}
              </div>
            ) : warThreadsDisplay.length === 0 ? (
              <EmptyState message={noEntriesYet} />
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {warThreadsDisplay.map((entry, idx) => (
                  <motion.div
                    key={String(entry.id)}
                    initial={{ opacity: 0, y: 16 }}
                    animate={{ opacity: 1, y: 0 }}
                    transition={{ duration: 0.4, delay: idx * 0.06 }}
                  >
                    <BlogCard entry={entry} section="war-threads" />
                  </motion.div>
                ))}
              </div>
            )}
          </motion.div>
        </div>
      </section>

      {/* TWO-COLUMN: Healing Forums (left) + Dragon Wind Blog (right) */}
      <section className="bg-background border-b border-border">
        <div className="container py-10 md:py-14">
          <div className="grid gap-10 lg:grid-cols-2">
            {/* Left: Healing Forums */}
            <motion.div
              initial={{ opacity: 0, x: -16 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5 }}
            >
              <div className="flex items-center justify-between mb-5 pb-3 border-b border-border">
                <h2 className="font-display text-2xl font-bold text-foreground">
                  Healing Forums
                </h2>
                <Link
                  to="/healing-forums"
                  className="text-sm font-medium text-primary hover:text-foreground transition-colors"
                  data-ocid="healing-forums.full_archive_link"
                >
                  {archiveLabel(hfLoading ? undefined : healingForums.length)} →
                </Link>
              </div>
              {hfLoading ? (
                <div className="flex flex-col gap-4">
                  <div className="h-32 animate-pulse rounded-lg bg-muted" />
                  <div className="h-32 animate-pulse rounded-lg bg-muted" />
                </div>
              ) : healingForumsDisplay.length === 0 ? (
                <EmptyState message={noEntriesYet} />
              ) : (
                <div className="flex flex-col gap-4">
                  {healingForumsDisplay.map((entry, idx) => (
                    <motion.div
                      key={String(entry.id)}
                      initial={{ opacity: 0, y: 10 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.35, delay: idx * 0.07 }}
                    >
                      <BlogCard
                        entry={entry}
                        section="healing-forums"
                        compact
                      />
                    </motion.div>
                  ))}
                </div>
              )}
            </motion.div>

            {/* Right: Dragon Wind Blog */}
            <motion.div
              initial={{ opacity: 0, x: 16 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5 }}
            >
              <div className="flex items-center justify-between mb-5 pb-3 border-b border-border">
                <h2 className="font-display text-2xl font-bold text-foreground">
                  Dragon Wind
                </h2>
                <Link
                  to="/dragon-wind-blog"
                  className="text-sm font-medium text-primary hover:text-foreground transition-colors"
                  data-ocid="dragon-wind-blog.full_archive_link"
                >
                  {archiveLabel(dwLoading ? undefined : dragonWind.length)} →
                </Link>
              </div>
              {dwLoading ? (
                <div className="flex flex-col gap-4">
                  <div className="h-32 animate-pulse rounded-lg bg-muted" />
                  <div className="h-32 animate-pulse rounded-lg bg-muted" />
                </div>
              ) : dragonWindDisplay.length === 0 ? (
                <EmptyState message={noEntriesYet} />
              ) : (
                <div className="flex flex-col gap-4">
                  {dragonWindDisplay.map((entry, idx) => (
                    <motion.div
                      key={String(entry.id)}
                      initial={{ opacity: 0, y: 10 }}
                      whileInView={{ opacity: 1, y: 0 }}
                      viewport={{ once: true }}
                      transition={{ duration: 0.35, delay: idx * 0.07 }}
                    >
                      <BlogCard
                        entry={entry}
                        section="dragon-wind-blog"
                        compact
                      />
                    </motion.div>
                  ))}
                </div>
              )}
            </motion.div>
          </div>
        </div>
      </section>

      {/* FULL-WIDTH: ZTE Frank */}
      <section className="bg-muted/20">
        <div className="container py-10 md:py-14">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.5 }}
          >
            <div className="flex items-center justify-between mb-6 pb-3 border-b border-border">
              <h2 className="font-display text-2xl font-bold text-foreground">
                ZTE Frank
              </h2>
              <Link
                to="/zte-frank"
                className="text-sm font-medium text-primary hover:text-foreground transition-colors"
                data-ocid="zte-frank.full_archive_link"
              >
                {archiveLabel(zfLoading ? undefined : zteFrank.length)} →
              </Link>
            </div>
            {zfLoading ? (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {[1, 2, 3].map((i) => (
                  <div
                    key={i}
                    className="h-36 animate-pulse rounded-lg bg-muted"
                  />
                ))}
              </div>
            ) : zteFrankDisplay.length === 0 ? (
              <EmptyState message={noEntriesYet} />
            ) : (
              <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {zteFrankDisplay.map((entry, idx) => (
                  <motion.div
                    key={String(entry.id)}
                    initial={{ opacity: 0, y: 12 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true }}
                    transition={{ duration: 0.35, delay: idx * 0.06 }}
                  >
                    <BlogCard entry={entry} section="zte-frank" />
                  </motion.div>
                ))}
              </div>
            )}
          </motion.div>
        </div>
      </section>
    </div>
  );
}
