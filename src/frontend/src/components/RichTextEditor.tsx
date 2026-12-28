import { ImagePlus, Video } from "lucide-react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import ReactQuill from "react-quill-new";
import { Quill } from "react-quill-new";
import type { Quill as QuillType } from "react-quill-new";
import "react-quill-new/dist/quill.snow.css";

// --- Custom video blot: responsive 16:9 iframe ---
// Renders as a wrapper div with aspect-ratio styling containing an iframe,
// so it displays correctly both when editing and when viewing published content.
const VIDEO_BLOT_NAME = "responsive-video";

// Register the blot against the real Quill class at module load — once,
// globally. react-quill-new re-exports the underlying `quill` runtime
// constructor as a value, so importing it here gives us the exact same
// Quill class that ReactQuill uses internally. Registering at module load
// (rather than lazily via an editor instance) guarantees the format is
// available before any insertEmbed call.
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function buildResponsiveVideoBlot(BlockEmbed: any): any {
  class ResponsiveVideoBlot extends BlockEmbed {
    static blotName = VIDEO_BLOT_NAME;
    static tagName = "div";
    static className = "ql-responsive-video";

    static create(value: string) {
      const node = BlockEmbed.create(value) as HTMLDivElement;
      node.setAttribute("data-src", value);
      node.classList.add("ql-responsive-video");
      node.setAttribute(
        "style",
        "position:relative;width:100%;max-width:100%;aspect-ratio:16/9;margin:1em 0;border-radius:0.5rem;overflow:hidden;background:#000;",
      );
      const iframe = document.createElement("iframe");
      iframe.setAttribute("src", value);
      iframe.setAttribute(
        "style",
        "position:absolute;inset:0;width:100%;height:100%;border:0;",
      );
      iframe.setAttribute("allowfullscreen", "true");
      iframe.setAttribute(
        "allow",
        "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share",
      );
      iframe.setAttribute("frameborder", "0");
      node.appendChild(iframe);
      return node;
    }

    static value(node: HTMLElement): string {
      return node.getAttribute("data-src") || "";
    }
  }
  return ResponsiveVideoBlot;
}

// Register once at module load on the real Quill class.
// Guarded so a future change to the Quill import path (or a missing blot
// module) cannot crash the entire bundle at module-eval time. The video
// embed feature degrades gracefully — if registration fails, the toolbar
// button still opens the dialog, but insertEmbed will surface the error
// through the existing try/catch in insertVideoEmbed instead of blanking
// the preview.
let ResponsiveVideoBlot: unknown = null;
try {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const BlockEmbed = (Quill as any).import("blots/block/embed");
  ResponsiveVideoBlot = buildResponsiveVideoBlot(BlockEmbed);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  (Quill as any).register(ResponsiveVideoBlot, true);
} catch (err) {
  // The Quill class is a named export in react-quill-new@3.x. If a future
  // package change removes that export or renames the blot path, log a
  // warning but never throw — the rest of the editor must keep working.
  console.warn(
    "RichTextEditor: failed to register responsive-video blot at module load.",
    err,
  );
}

// --- URL normalization for common YouTube / Vimeo formats ---
function normalizeVideoUrl(raw: string): string {
  const url = raw.trim();
  if (!url) return "";

  // Already an embed URL — use as-is.
  if (
    /youtube\.com\/embed\//.test(url) ||
    /player\.vimeo\.com\/video\//.test(url)
  ) {
    return url;
  }

  // youtu.be/ID
  const youtuBeMatch = url.match(/youtu\.be\/([\w-]+)/);
  if (youtuBeMatch) {
    return `https://www.youtube.com/embed/${youtuBeMatch[1]}`;
  }

  // youtube.com/watch?v=ID
  const ytWatchMatch = url.match(/[?&]v=([\w-]+)/);
  if (ytWatchMatch && /youtube\.com/.test(url)) {
    return `https://www.youtube.com/embed/${ytWatchMatch[1]}`;
  }

  // youtube.com/shorts/ID
  const ytShortsMatch = url.match(/youtube\.com\/shorts\/([\w-]+)/);
  if (ytShortsMatch) {
    return `https://www.youtube.com/embed/${ytShortsMatch[1]}`;
  }

  // vimeo.com/ID (avoid matching player.vimeo.com which is already handled above)
  const vimeoMatch = url.match(/vimeo\.com\/(\d+)/);
  if (vimeoMatch) {
    return `https://player.vimeo.com/video/${vimeoMatch[1]}`;
  }

  // Fallback: return the URL as-is (e.g. already an embed URL from another provider).
  return url;
}

interface RichTextEditorProps {
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  className?: string;
  maxLength?: number;
  readOnly?: boolean;
}

export function RichTextEditor({
  value,
  onChange,
  placeholder = "Enter content...",
  className,
  maxLength,
  readOnly = false,
}: RichTextEditorProps) {
  const [charCount, setCharCount] = useState(0);
  const [showUrlDialog, setShowUrlDialog] = useState(false);
  const [imageUrl, setImageUrl] = useState("");
  const [showVideoDialog, setShowVideoDialog] = useState(false);
  const [videoUrl, setVideoUrl] = useState("");
  const quillRef = useRef<ReactQuill>(null);

  // --- Controlled-value desync fix ---
  // react-quill-new wraps Quill as a controlled component: on every parent
  // re-render it pushes `value` back into Quill via setContents/clipboard
  // paste, which re-parses HTML->Delta. When the editor has focus and an
  // in-flight edit, that re-parse can drop or reset the just-typed content,
  // leaving the parent's content state empty at submit time.
  //
  // To stop the destructive re-parse, we make the editor effectively
  // uncontrolled internally:
  //   - lastEmittedRef holds the last HTML we pushed up via onChange. When
  //     handleChange fires with the same HTML (e.g. a programmatic setContents
  //     echoing back), we skip the onChange call so the parent state is not
  //     re-touched and no re-render is triggered.
  //   - lastSyncedRef holds the last HTML we pushed DOWN into Quill. The
  //     effect below only calls setContents when the incoming `value` prop
  //     differs from what the editor currently shows, so re-renders that pass
  //     the same value back do NOT trigger a re-parse.
  // Genuine user edits still flow through handleChange -> onChange, and a NEW
  // value seeded by the parent (opening a different entry, initial load) is
  // still synced because it differs from the editor's current content.
  const lastEmittedRef = useRef<string>("");
  const lastSyncedRef = useRef<string>("");

  const handleChange = useCallback(
    (val: string) => {
      const text = val.replace(/<[^>]*>/g, "");
      setCharCount(text.length);
      // Track what the editor currently shows so the sync effect can skip
      // a destructive setContents when the parent echoes the same value back.
      lastSyncedRef.current = val;
      // Avoid emitting the same HTML twice. This breaks the feedback loop
      // where a programmatic setContents fires text-change, handleChange
      // calls onChange, the parent setState re-renders, and ReactQuill
      // pushes the value back in again — re-parsing and potentially
      // dropping the in-flight edit.
      if (val !== lastEmittedRef.current) {
        lastEmittedRef.current = val;
        onChange(val);
      }
    },
    [onChange],
  );

  // Only push the value prop into Quill when it actually differs from the
  // editor's current content. This is the core of the desync fix: re-renders
  // that pass the same value back (the common case after onChange -> parent
  // setState -> re-render) no longer trigger a destructive HTML->Delta
  // re-parse. A genuinely new value (initial load, opening a different
  // entry, external reset) still syncs because it differs from what the
  // editor shows.
  useEffect(() => {
    const quill = quillRef.current?.getEditor();
    if (!quill) return;
    if (value === lastSyncedRef.current) return;
    // Use clipboard paste with the HTML so the same parser that handles
    // user paste is used, and so the responsive-video blot survives (it is
    // registered on the real Quill class). This mirrors how ReactQuill
    // itself applies a controlled value, but only when the value actually
    // changed.
    const currentHtml = quill.root.innerHTML;
    if (value === currentHtml) {
      lastSyncedRef.current = value;
      lastEmittedRef.current = value;
      return;
    }
    lastSyncedRef.current = value;
    lastEmittedRef.current = value;
    quill.setContents(quill.clipboard.convert({ html: value }), "silent");
  }, [value]);

  const insertImageUrl = useCallback(() => {
    if (!imageUrl.trim() || !quillRef.current) {
      setShowUrlDialog(false);
      setImageUrl("");
      return;
    }
    const editor = quillRef.current.getEditor();
    const range = editor.getSelection(true);
    editor.insertEmbed(range?.index ?? 0, "image", imageUrl.trim(), "user");
    setShowUrlDialog(false);
    setImageUrl("");
  }, [imageUrl]);

  const insertVideoEmbed = useCallback(() => {
    try {
      if (!videoUrl.trim() || !quillRef.current) {
        return;
      }
      const embedUrl = normalizeVideoUrl(videoUrl);
      if (!embedUrl) {
        return;
      }
      const editor = quillRef.current.getEditor();
      const range = editor.getSelection(true);
      const index = range?.index ?? Math.max(0, editor.getLength() - 1);
      // The blot is registered at module load on the real Quill class, so
      // insertEmbed with the registered format name commits the iframe
      // markup into the editor content immediately.
      editor.insertEmbed(index, VIDEO_BLOT_NAME, embedUrl, "user");
      editor.setSelection(index + 1, 0);
      // Do NOT call onChange(html) explicitly here. insertEmbed with source
      // "user" fires Quill's text-change event, which ReactQuill forwards to
      // handleChange naturally. Calling onChange(html) on the same tick
      // re-feeds the just-inserted HTML through the controlled value prop,
      // and ReactQuill's clipboard HTML->Delta parser drops the custom
      // responsive-video blot during re-parse (the div+iframe structure is
      // not reconstructable by the built-in video format handler). Letting
      // the native event propagate avoids the controlled-value overwrite on
      // the same tick and keeps the iframe in the editor content.
    } catch (err) {
      // Log for diagnostics but never let the exception escape onClick —
      // the finally block guarantees the dialog closes and input clears.
      console.error("Failed to insert video embed:", err);
    } finally {
      setShowVideoDialog(false);
      setVideoUrl("");
    }
  }, [videoUrl]);

  const modules = useMemo(
    () => ({
      toolbar: readOnly
        ? false
        : {
            container: [
              [{ header: [1, 2, 3, false] }],
              ["bold", "italic", "underline", "strike"],
              [{ list: "ordered" }, { list: "bullet" }],
              [{ indent: "-1" }, { indent: "+1" }],
              [{ align: [] }],
              ["link", "image", "video"],
              ["clean"],
            ],
            handlers: {
              image: function () {
                const quill = (this as unknown as { quill: QuillType }).quill;
                const range = quill.getSelection(true);
                const input = document.createElement("input");
                input.setAttribute("type", "file");
                input.setAttribute("accept", "image/*");
                input.click();
                input.onchange = () => {
                  const file = input.files?.[0];
                  if (!file) return;
                  const reader = new FileReader();
                  reader.onload = (e) => {
                    const url = e.target?.result as string;
                    if (url) {
                      quill.insertEmbed(
                        range?.index ?? 0,
                        "image",
                        url,
                        "user",
                      );
                    }
                  };
                  reader.readAsDataURL(file);
                };
              },
              // Override default 'video' handler so the toolbar button also
              // opens our custom dialog instead of the native prompt().
              video: () => {
                setShowVideoDialog(true);
              },
            },
          },
    }),
    [readOnly],
  );

  const formats = useMemo(
    () => [
      "header",
      "bold",
      "italic",
      "underline",
      "strike",
      "list",
      "bullet",
      "indent",
      "align",
      "link",
      "image",
      // NOTE: the built-in "video" format is intentionally omitted. It
      // registers a blot with tagName="iframe" that conflicts with our
      // custom "responsive-video" BlockEmbed (tagName="div" wrapping an
      // iframe). When both are in the formats whitelist, Quill's clipboard
      // HTML->Delta parser can match the inner iframe to the built-in video
      // format and drop the wrapping div, silently losing the embed during
      // controlled-value re-parse. The toolbar's "video" handler is
      // overridden to open our custom dialog, and only the custom blot is
      // needed to render the embed.
      VIDEO_BLOT_NAME,
    ],
    [],
  );

  const isOverLimit = !!(maxLength && charCount > maxLength);

  return (
    <div className={`flex flex-col gap-1.5 ${className ?? ""}`}>
      <div
        className={`rounded-md border bg-card ${
          isOverLimit ? "border-destructive" : "border-accent"
        }`}
      >
        {!readOnly && (
          <div className="flex items-center gap-2 rounded-t-md border-b border-accent bg-background px-3 py-2">
            <button
              type="button"
              onClick={() => setShowUrlDialog(true)}
              className="flex items-center gap-1.5 rounded bg-accent px-2 py-1 text-xs font-medium text-background transition-colors hover:opacity-80"
              data-ocid="editor.insert_image_url_button"
              title="Insert image from URL"
            >
              <ImagePlus className="h-3.5 w-3.5" />
              Insert Image URL
            </button>
            <button
              type="button"
              onClick={() => setShowVideoDialog(true)}
              className="flex items-center gap-1.5 rounded bg-accent px-2 py-1 text-xs font-medium text-background transition-colors hover:opacity-80"
              data-ocid="editor.insert_video_embed_button"
              title="Insert video embed (YouTube / Vimeo)"
            >
              <Video className="h-3.5 w-3.5" />
              Insert Video Embed
            </button>
          </div>
        )}
        <ReactQuill
          ref={quillRef}
          theme="snow"
          defaultValue={value}
          onChange={handleChange}
          placeholder={placeholder}
          modules={modules}
          formats={formats}
          readOnly={readOnly}
          className="quill-dark min-h-[200px]"
        />
      </div>
      {maxLength && (
        <div
          className={`flex justify-end text-xs opacity-70 ${
            isOverLimit ? "text-destructive" : "text-primary"
          }`}
        >
          {charCount} / {maxLength}
        </div>
      )}

      {showUrlDialog && (
        <dialog
          className="fixed inset-0 z-50 flex items-center justify-center bg-background/80"
          open={showUrlDialog}
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setShowUrlDialog(false);
              setImageUrl("");
            }
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              setShowUrlDialog(false);
              setImageUrl("");
            }
          }}
          data-ocid="editor.image_url_dialog"
        >
          <div className="w-full max-w-md rounded-lg border border-accent bg-background p-6 shadow-xl">
            <h3 className="mb-4 text-lg font-semibold text-primary">
              Insert Image URL
            </h3>
            <input
              type="text"
              value={imageUrl}
              onChange={(e) => setImageUrl(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") insertImageUrl();
                if (e.key === "Escape") {
                  setShowUrlDialog(false);
                  setImageUrl("");
                }
              }}
              placeholder="Paste image URL here..."
              className="mb-4 w-full rounded-md border border-accent bg-card px-3 py-2 text-sm text-primary outline-none"
              data-ocid="editor.image_url_input"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowUrlDialog(false);
                  setImageUrl("");
                }}
                className="rounded-md border border-accent bg-transparent px-4 py-2 text-sm font-medium text-primary transition-colors hover:opacity-80"
                data-ocid="editor.image_url_cancel_button"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={insertImageUrl}
                className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-background transition-colors hover:opacity-80"
                data-ocid="editor.image_url_confirm_button"
              >
                Insert
              </button>
            </div>
          </div>
        </dialog>
      )}

      {showVideoDialog && (
        <dialog
          className="fixed inset-0 z-50 flex items-center justify-center bg-background/80"
          open={showVideoDialog}
          onClick={(e) => {
            if (e.target === e.currentTarget) {
              setShowVideoDialog(false);
              setVideoUrl("");
            }
          }}
          onKeyDown={(e) => {
            if (e.key === "Escape") {
              setShowVideoDialog(false);
              setVideoUrl("");
            }
          }}
          data-ocid="editor.video_embed_dialog"
        >
          <div className="w-full max-w-md rounded-lg border border-accent bg-background p-6 shadow-xl">
            <h3 className="mb-2 text-lg font-semibold text-primary">
              Insert Video Embed
            </h3>
            <p className="mb-4 text-xs text-primary opacity-70">
              Paste a YouTube or Vimeo URL. Watch URLs are converted to embed
              URLs automatically.
            </p>
            <input
              type="text"
              value={videoUrl}
              onChange={(e) => setVideoUrl(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") insertVideoEmbed();
                if (e.key === "Escape") {
                  setShowVideoDialog(false);
                  setVideoUrl("");
                }
              }}
              placeholder="Paste YouTube or Vimeo URL here..."
              className="mb-4 w-full rounded-md border border-accent bg-card px-3 py-2 text-sm text-primary outline-none"
              data-ocid="editor.video_embed_input"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setShowVideoDialog(false);
                  setVideoUrl("");
                }}
                className="rounded-md border border-accent bg-transparent px-4 py-2 text-sm font-medium text-primary transition-colors hover:opacity-80"
                data-ocid="editor.video_embed_cancel"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={insertVideoEmbed}
                className="rounded-md bg-accent px-4 py-2 text-sm font-medium text-background transition-colors hover:opacity-80"
                data-ocid="editor.video_embed_insert"
              >
                Insert
              </button>
            </div>
          </div>
        </dialog>
      )}
    </div>
  );
}
