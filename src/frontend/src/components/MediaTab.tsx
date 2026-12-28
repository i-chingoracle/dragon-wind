import { ExternalBlob, createActor } from "@/backend";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useActor } from "@caffeineai/core-infrastructure";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Copy, ImageIcon, Link2, Loader2, Trash2, Upload } from "lucide-react";
import { type DragEvent, useCallback, useRef, useState } from "react";
import { toast } from "sonner";

interface MediaItem {
  url: string;
  key: string;
}

function useMediaItems() {
  const { actor, isFetching } = useActor(createActor);
  return useQuery<MediaItem[]>({
    queryKey: ["media"],
    queryFn: async () => {
      if (!actor) return [];
      const urls = await actor.getMediaUrls();
      return urls.map((url) => ({
        url,
        key: url.split("/").pop() || url,
      }));
    },
    enabled: !!actor && !isFetching,
    // Keep previous data while refetching so grid doesn't flash empty
    placeholderData: (prev) => prev,
  });
}

function useUploadMedia(onSuccessCallback?: (url: string) => void) {
  const queryClient = useQueryClient();
  const { actor } = useActor(createActor);
  return useMutation({
    mutationFn: async (file: File) => {
      if (!actor) throw new Error("Actor not available");
      const bytes = new Uint8Array(await file.arrayBuffer());
      const externalBlob = ExternalBlob.fromBytes(bytes);
      // _uploadFile and _downloadFile are private TypeScript fields but accessible at JS runtime
      const actorAny = actor as unknown as {
        _uploadFile: (file: ExternalBlob) => Promise<Uint8Array>;
        _downloadFile: (file: Uint8Array) => Promise<ExternalBlob>;
      };
      if (!actorAny._uploadFile || !actorAny._downloadFile) {
        throw new Error(
          "Storage not initialized. Please refresh and try again.",
        );
      }
      const resultBytes = await actorAny._uploadFile(externalBlob);
      const resultBlob = await actorAny._downloadFile(resultBytes);
      const url = resultBlob.getDirectURL();
      await actor.addMediaUrl(url);
      return url;
    },
    onSuccess: (url) => {
      queryClient.setQueryData<MediaItem[]>(["media"], (prev) => {
        const existing = prev ?? [];
        if (existing.some((item) => item.url === url)) return existing;
        const newItem: MediaItem = { url, key: url.split("/").pop() || url };
        return [newItem, ...existing];
      });
      toast.success("Image uploaded successfully");
      onSuccessCallback?.(url);
    },
    onError: (error) => {
      toast.error(
        `Upload failed — please try again${
          error instanceof Error ? `: ${error.message}` : ""
        }`,
      );
    },
  });
}

function useDeleteMedia(onSuccessCallback?: (url: string) => void) {
  const queryClient = useQueryClient();
  const { actor } = useActor(createActor);
  return useMutation({
    mutationFn: async (url: string) => {
      if (!actor) throw new Error("Actor not available");
      await actor.removeMediaUrl(url);
      return url;
    },
    onSuccess: (_data, url) => {
      queryClient.setQueryData<MediaItem[]>(["media"], (prev) =>
        (prev ?? []).filter((item) => item.url !== url),
      );
      toast.success("Image deleted successfully");
      onSuccessCallback?.(url);
    },
    onError: (error) => {
      toast.error(
        `Delete failed: ${
          error instanceof Error ? error.message : "Unknown error"
        }`,
      );
    },
  });
}

export function MediaTab() {
  const [deleteUrl, setDeleteUrl] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const { data: mediaItems, isLoading } = useMediaItems();

  const uploadMutation = useUploadMedia();
  const deleteMutation = useDeleteMedia();

  const handleFileSelect = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (!file) return;
      if (!file.type.startsWith("image/")) {
        toast.error("Please select an image file");
        return;
      }
      uploadMutation.mutate(file);
      if (fileInputRef.current) fileInputRef.current.value = "";
    },
    [uploadMutation],
  );

  const handleDrop = useCallback(
    (e: DragEvent<HTMLButtonElement>) => {
      e.preventDefault();
      setIsDragging(false);
      const file = e.dataTransfer.files?.[0];
      if (!file) return;
      if (!file.type.startsWith("image/")) {
        toast.error("Please drop an image file");
        return;
      }
      uploadMutation.mutate(file);
    },
    [uploadMutation],
  );

  const handleDragOver = useCallback((e: DragEvent<HTMLButtonElement>) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: DragEvent<HTMLButtonElement>) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleCopyLink = useCallback(async (url: string) => {
    try {
      await navigator.clipboard.writeText(url);
      toast.success("Link copied to clipboard");
    } catch {
      toast.error("Failed to copy link");
    }
  }, []);

  const handleConfirmDelete = useCallback(() => {
    if (deleteUrl) {
      deleteMutation.mutate(deleteUrl);
      setDeleteUrl(null);
    }
  }, [deleteUrl, deleteMutation]);

  const items = mediaItems ?? [];

  return (
    <div className="space-y-6" data-ocid="media.panel">
      {/* Upload / Drop Zone */}
      <div className="rounded-lg border border-accent/30 bg-card p-6">
        <h3 className="mb-4 text-lg font-semibold text-primary">
          Upload Image
        </h3>

        {/* Drag-and-drop zone */}
        <button
          type="button"
          aria-label="Drop image here or click to browse"
          onClick={() =>
            !uploadMutation.isPending && fileInputRef.current?.click()
          }
          onDrop={handleDrop}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          data-ocid="media.dropzone"
          className={[
            "flex w-full cursor-pointer flex-col items-center justify-center rounded-lg border-2 border-dashed px-6 py-10 text-center transition-colors duration-200",
            isDragging
              ? "border-primary bg-primary/5"
              : "border-accent bg-background hover:border-primary/60 hover:bg-primary/5",
            uploadMutation.isPending ? "pointer-events-none opacity-60" : "",
          ]
            .filter(Boolean)
            .join(" ")}
        >
          {uploadMutation.isPending ? (
            <>
              <Loader2 className="mb-3 h-10 w-10 animate-spin text-accent" />
              <p className="text-sm text-primary">Uploading…</p>
            </>
          ) : (
            <>
              <Upload className="mb-3 h-10 w-10 text-accent" />
              <p className="text-base font-medium text-primary">
                Drop image here or click to browse
              </p>
              <p className="mt-1 text-xs text-muted-foreground">
                Supports JPG, PNG, GIF, WebP
              </p>
            </>
          )}
        </button>

        <Input
          ref={fileInputRef}
          type="file"
          accept="image/*"
          onChange={handleFileSelect}
          className="hidden"
          data-ocid="media.upload_input"
        />

        {uploadMutation.isSuccess && (
          <p
            className="mt-3 text-sm text-accent"
            data-ocid="media.success_state"
          >
            ✓ Image uploaded and added to the library
          </p>
        )}
        {uploadMutation.isError && (
          <p
            className="mt-3 text-sm text-destructive"
            data-ocid="media.error_state"
          >
            Upload failed — please try again
          </p>
        )}
      </div>

      {/* Media Grid */}
      <div className="rounded-lg border border-accent/30 bg-card p-6">
        <h3 className="mb-4 text-lg font-semibold text-primary">
          Media Library ({items.length} image{items.length !== 1 ? "s" : ""})
        </h3>

        {isLoading ? (
          <div
            className="flex items-center justify-center py-12"
            data-ocid="media.loading_state"
          >
            <Loader2 className="h-8 w-8 animate-spin text-accent" />
          </div>
        ) : items.length === 0 ? (
          <div
            className="flex flex-col items-center justify-center py-12 text-muted-foreground"
            data-ocid="media.empty_state"
          >
            <ImageIcon className="mb-4 h-12 w-12" />
            <p>No images yet</p>
            <p className="mt-1 text-sm">
              Upload an image above — it will appear here immediately
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((item, idx) => (
              <div
                key={item.url}
                className="group relative overflow-hidden rounded-lg border border-accent/20 bg-background"
                data-ocid={`media.item.${idx + 1}`}
              >
                <div className="w-full overflow-hidden bg-background/60">
                  <img
                    src={item.url}
                    alt={item.key}
                    className="w-full object-contain"
                    loading="lazy"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).style.display =
                        "none";
                    }}
                  />
                </div>
                <div className="flex items-center justify-between border-t border-accent/20 p-3">
                  <div className="min-w-0 flex-1">
                    <p
                      className="truncate text-xs text-primary/80"
                      title={item.key}
                    >
                      {item.key}
                    </p>
                  </div>
                  <div className="ml-2 flex items-center gap-1">
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-accent hover:bg-accent/10 hover:text-primary"
                      onClick={() => handleCopyLink(item.url)}
                      title="Copy link"
                      data-ocid={`media.copy_button.${idx + 1}`}
                    >
                      <Copy className="h-4 w-4" />
                    </Button>
                    <Button
                      type="button"
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8 text-destructive hover:bg-destructive/10 hover:text-destructive"
                      onClick={() => setDeleteUrl(item.url)}
                      title="Delete"
                      data-ocid={`media.delete_button.${idx + 1}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </Button>
                  </div>
                </div>
                <div className="border-t border-accent/10 px-3 py-2">
                  <div className="flex items-center gap-2">
                    <Link2 className="h-3 w-3 shrink-0 text-accent" />
                    <code className="block truncate text-xs text-muted-foreground">
                      {item.url}
                    </code>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Delete Confirmation Dialog */}
      <AlertDialog open={!!deleteUrl} onOpenChange={() => setDeleteUrl(null)}>
        <AlertDialogContent className="border-accent/30 bg-card text-primary">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Image</AlertDialogTitle>
            <AlertDialogDescription className="text-muted-foreground">
              Are you sure you want to delete this image? This action cannot be
              undone. The image will be removed from the library and may break
              references in existing content.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              className="border-accent/30 bg-background text-primary hover:bg-background/80"
              data-ocid="media.cancel_button"
            >
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleConfirmDelete}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              data-ocid="media.confirm_delete_button"
            >
              {deleteMutation.isPending ? (
                <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              ) : (
                <Trash2 className="mr-2 h-4 w-4" />
              )}
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
