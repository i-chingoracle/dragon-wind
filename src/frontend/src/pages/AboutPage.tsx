import { RichTextEditor } from "@/components/RichTextEditor";
import { ShareBar } from "@/components/ShareBar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { useAuth } from "@/hooks/useAuth";
import { useAboutPage, useSetAboutPage } from "@/hooks/useBackend";
import { Edit3, Info, Save, X } from "lucide-react";
import { useEffect, useState } from "react";

export function AboutPage() {
  const { isAdmin, isContributor } = useAuth();
  const { data: page, isLoading } = useAboutPage();
  const setAboutPage = useSetAboutPage();

  useEffect(() => {
    document.title = "About — Dragon Wind";
  }, []);

  const [editing, setEditing] = useState(false);
  const [content, setContent] = useState("");

  const canEdit = isAdmin || isContributor;
  const hasContent = !!page?.content && page.content.trim().length > 0;
  const displayContent = page?.content ?? "";

  const startEdit = () => {
    // Admin/contributor always edits the original English content.
    setContent(page?.content ?? "");
    setEditing(true);
  };

  const cancelEdit = () => {
    setEditing(false);
    setContent("");
  };

  const handleSave = async () => {
    await setAboutPage.mutateAsync(content);
    setEditing(false);
  };

  return (
    <div className="container py-10">
      <Card className="mx-auto max-w-3xl border-border bg-card shadow-subtle">
        <CardHeader className="flex flex-row items-center justify-between gap-4 border-b border-border pb-4">
          <div className="flex items-center gap-3">
            <Info className="size-6 text-primary" />
            <CardTitle className="font-display text-2xl font-semibold text-foreground">
              About
            </CardTitle>
          </div>
          {canEdit && !editing && (
            <Button
              variant="outline"
              size="sm"
              onClick={startEdit}
              data-ocid="about.edit_button"
            >
              <Edit3 className="mr-1.5 size-4" />
              Edit
            </Button>
          )}
        </CardHeader>

        <CardContent className="pt-6">
          {isLoading ? (
            <div className="space-y-3">
              <Skeleton className="h-4 w-3/4" />
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-4 w-5/6" />
            </div>
          ) : editing ? (
            <div className="space-y-4" data-ocid="about.editor.panel">
              <RichTextEditor
                value={content}
                onChange={setContent}
                placeholder="Start writing..."
              />
              <div className="flex items-center justify-end gap-2">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={cancelEdit}
                  disabled={setAboutPage.isPending}
                  data-ocid="about.cancel_button"
                >
                  <X className="mr-1.5 size-4" />
                  Cancel
                </Button>
                <Button
                  size="sm"
                  onClick={handleSave}
                  disabled={setAboutPage.isPending}
                  data-ocid="about.save_button"
                >
                  <Save className="mr-1.5 size-4" />
                  {setAboutPage.isPending ? "Saving..." : "Save"}
                </Button>
              </div>
            </div>
          ) : hasContent ? (
            <>
              <div
                className="prose prose-invert max-w-none text-foreground"
                // biome-ignore lint/security/noDangerouslySetInnerHtml: Rich text content from trusted admin editor
                dangerouslySetInnerHTML={{ __html: displayContent }}
                data-ocid="about.content"
              />
              <div className="mt-6 border-t border-border pt-4">
                <ShareBar
                  url={
                    typeof window !== "undefined" ? window.location.href : ""
                  }
                  title="About"
                />
              </div>
            </>
          ) : (
            <div
              className="flex flex-col items-center justify-center py-16 text-center"
              data-ocid="about.empty_state"
            >
              <Info className="mb-3 size-10 text-muted-foreground/40" />
              <p className="text-muted-foreground">No content yet.</p>
              {canEdit && (
                <p className="mt-1 text-sm text-muted-foreground/60">
                  Click Edit to start writing.
                </p>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
