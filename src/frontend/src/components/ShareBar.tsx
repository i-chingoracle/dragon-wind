import { Mail } from "lucide-react";
import { useState } from "react";

interface ShareBarProps {
  url?: string;
  title?: string;
}

export function ShareBar({ url, title = "" }: ShareBarProps) {
  const [copied, setCopied] = useState(false);

  const shareUrl =
    url ?? (typeof window !== "undefined" ? window.location.href : "");

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback for older browsers
      const el = document.createElement("textarea");
      el.value = shareUrl;
      document.body.appendChild(el);
      el.select();
      document.execCommand("copy");
      document.body.removeChild(el);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleTwitter = () => {
    const twitterUrl = `https://twitter.com/intent/tweet?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(title)}`;
    window.open(twitterUrl, "_blank", "noopener,noreferrer");
  };

  const handleFacebook = () => {
    const fbUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}&quote=${encodeURIComponent(title)}`;
    window.open(fbUrl, "_blank", "noopener,noreferrer");
  };

  // Shared pill styling. Base state uses the emerald accent surface with the
  // theme's accent-foreground text; hover and the copied state lift to the
  // gold primary surface. All colors resolve through OKLCH tokens so the
  // share buttons respond to light/dark theme changes.
  const pillBase =
    "flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold cursor-pointer transition-colors duration-200 no-underline bg-accent text-accent-foreground hover:bg-primary hover:text-primary-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-background";

  return (
    <div
      data-ocid="share_bar"
      className="flex flex-row items-center gap-2 flex-wrap"
    >
      <span className="hidden sm:inline text-xs font-semibold text-primary">
        Share:
      </span>

      <button
        type="button"
        data-ocid="share_bar.copy_button"
        onClick={handleCopy}
        className={`${pillBase} ${
          copied ? "bg-primary text-primary-foreground" : ""
        }`}
        aria-label="Copy link to clipboard"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 16 16"
          width="12"
          height="12"
          fill="currentColor"
          aria-hidden="true"
        >
          <path d="M4 2a2 2 0 0 1 2-2h8a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zm2-1a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V2a1 1 0 0 0-1-1z" />
          <path d="M2 5a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1v-1h-1v1H2V6h1V5z" />
        </svg>
        {copied ? "Copied!" : "Copy Link"}
      </button>

      <button
        type="button"
        data-ocid="share_bar.twitter_button"
        onClick={handleTwitter}
        className={pillBase}
        aria-label="Share on X (Twitter)"
      >
        𝕏
      </button>

      <button
        type="button"
        data-ocid="share_bar.facebook_button"
        onClick={handleFacebook}
        className={pillBase}
        aria-label="Share on Facebook"
      >
        <span className="font-bold">f</span> Facebook
      </button>

      <a
        data-ocid="share_bar.email_button"
        href={`mailto:?subject=${encodeURIComponent(title)}&body=Check this out: ${encodeURIComponent(shareUrl)}`}
        className={pillBase}
        aria-label="Share by email"
      >
        <Mail size={12} aria-hidden="true" />
        Email
      </a>
    </div>
  );
}
