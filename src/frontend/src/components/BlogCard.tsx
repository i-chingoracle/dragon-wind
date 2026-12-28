import { Link } from "@tanstack/react-router";
import { ShareBar } from "./ShareBar";

interface BlogCardProps {
  title: string;
  date: string;
  excerpt: string;
  href: string;
}

function stripHtml(html: string): string {
  const tmp = document.createElement("div");
  tmp.innerHTML = html;
  return tmp.textContent || tmp.innerText || "";
}

export function BlogCard({ title, date, excerpt, href }: BlogCardProps) {
  const plainExcerpt = stripHtml(excerpt);
  const shareUrl = `${typeof window !== "undefined" ? window.location.origin : ""}${href}`;

  return (
    <div
      className="rounded-md border border-accent bg-card shadow-editorial transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg"
      data-ocid="blog.card"
    >
      <Link
        to={href}
        className="group block rounded-md p-4 focus:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        data-ocid="blog.card.link"
      >
        <p className="mb-1 text-xs text-primary opacity-65">{date}</p>
        <h3 className="font-display font-bold leading-snug text-primary group-hover:underline">
          {title}
        </h3>
        <p className="mt-2 line-clamp-2 text-sm leading-relaxed text-primary opacity-80">
          {plainExcerpt}
        </p>
      </Link>
      <div
        className="border-t border-accent/30 px-4 pb-3 pt-2"
        role="presentation"
        onClick={(e) => e.stopPropagation()}
        onKeyDown={(e) => e.stopPropagation()}
      >
        <ShareBar url={shareUrl} title={title} />
      </div>
    </div>
  );
}
