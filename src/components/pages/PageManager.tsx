import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import {
  FileText,
  Plus,
  MoreVertical,
  Trash2,
  Edit,
  Home,
  Copy,
  Eye,
  EyeOff,
  Loader2,
  GripVertical,
} from "lucide-react";
import { toast } from "sonner";

interface ProjectPage {
  id: string;
  slug: string;
  title: string;
  is_home: boolean;
  published: boolean;
  sort_order: number;
  html_content: string | null;
}

interface PageManagerProps {
  projectId: string;
  activePage?: string;
  onSelectPage: (page: ProjectPage) => void;
  onPageCreated?: (page: ProjectPage) => void;
}

export function PageManager({ projectId, activePage, onSelectPage, onPageCreated }: PageManagerProps) {
  const [pages, setPages] = useState<ProjectPage[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [newPageTitle, setNewPageTitle] = useState("");
  const [newPageSlug, setNewPageSlug] = useState("");
  const [creating, setCreating] = useState(false);

  useEffect(() => {
    if (projectId) {
      fetchPages();
    }
  }, [projectId]);

  const fetchPages = async () => {
    try {
      const { data, error } = await supabase
        .from("project_pages")
        .select("*")
        .eq("project_id", projectId)
        .order("sort_order", { ascending: true });

      if (error) throw error;
      setPages(data || []);
    } catch (error) {
      console.error("Error fetching pages:", error);
    } finally {
      setLoading(false);
    }
  };

  const generateSlug = (title: string) => {
    return title
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "");
  };

  const handleTitleChange = (value: string) => {
    setNewPageTitle(value);
    setNewPageSlug(generateSlug(value));
  };

  const createPage = async () => {
    if (!newPageTitle || !newPageSlug) {
      toast.error("Title and slug are required");
      return;
    }

    // Check for duplicate slug
    if (pages.some(p => p.slug === newPageSlug)) {
      toast.error("A page with this slug already exists");
      return;
    }

    setCreating(true);
    try {
      const { data, error } = await supabase
        .from("project_pages")
        .insert({
          project_id: projectId,
          title: newPageTitle,
          slug: newPageSlug,
          is_home: false,
          published: true,
          sort_order: pages.length,
          html_content: `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${newPageTitle}</title>
</head>
<body>
  <h1>${newPageTitle}</h1>
  <p>Start building your ${newPageTitle} page...</p>
</body>
</html>`,
        })
        .select()
        .single();

      if (error) throw error;
      
      toast.success("Page created");
      setPages([...pages, data]);
      setDialogOpen(false);
      setNewPageTitle("");
      setNewPageSlug("");
      onPageCreated?.(data);
    } catch (error) {
      console.error("Error creating page:", error);
      toast.error("Failed to create page");
    } finally {
      setCreating(false);
    }
  };

  const deletePage = async (pageId: string) => {
    const page = pages.find(p => p.id === pageId);
    if (page?.is_home) {
      toast.error("Cannot delete home page");
      return;
    }

    if (!confirm("Are you sure you want to delete this page?")) return;

    try {
      const { error } = await supabase
        .from("project_pages")
        .delete()
        .eq("id", pageId);

      if (error) throw error;
      toast.success("Page deleted");
      setPages(pages.filter(p => p.id !== pageId));
    } catch (error) {
      console.error("Error deleting page:", error);
      toast.error("Failed to delete page");
    }
  };

  const togglePublished = async (pageId: string, published: boolean) => {
    try {
      const { error } = await supabase
        .from("project_pages")
        .update({ published: !published })
        .eq("id", pageId);

      if (error) throw error;
      setPages(pages.map(p => p.id === pageId ? { ...p, published: !published } : p));
      toast.success(published ? "Page unpublished" : "Page published");
    } catch (error) {
      console.error("Error toggling publish:", error);
      toast.error("Failed to update page");
    }
  };

  const duplicatePage = async (page: ProjectPage) => {
    try {
      const newSlug = `${page.slug}-copy`;
      const { data, error } = await supabase
        .from("project_pages")
        .insert({
          project_id: projectId,
          title: `${page.title} (Copy)`,
          slug: newSlug,
          html_content: page.html_content,
          is_home: false,
          published: false,
          sort_order: pages.length,
        })
        .select()
        .single();

      if (error) throw error;
      toast.success("Page duplicated");
      setPages([...pages, data]);
    } catch (error) {
      console.error("Error duplicating page:", error);
      toast.error("Failed to duplicate page");
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-4">
        <Loader2 className="w-5 h-5 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-between">
        <h3 className="text-sm font-medium flex items-center gap-2">
          <FileText className="w-4 h-4" />
          Pages ({pages.length})
        </h3>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button size="sm" variant="ghost" className="h-7 w-7 p-0">
              <Plus className="w-4 h-4" />
            </Button>
          </DialogTrigger>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create New Page</DialogTitle>
            </DialogHeader>
            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label>Page Title</Label>
                <Input
                  value={newPageTitle}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  placeholder="About Us"
                />
              </div>
              <div className="space-y-2">
                <Label>URL Slug</Label>
                <div className="flex items-center gap-2">
                  <span className="text-sm text-muted-foreground">/</span>
                  <Input
                    value={newPageSlug}
                    onChange={(e) => setNewPageSlug(e.target.value)}
                    placeholder="about-us"
                  />
                </div>
              </div>
              <Button onClick={createPage} disabled={creating} className="w-full">
                {creating && <Loader2 className="w-4 h-4 animate-spin mr-2" />}
                Create Page
              </Button>
            </div>
          </DialogContent>
        </Dialog>
      </div>

      <ScrollArea className="h-[200px]">
        <div className="space-y-1">
          {pages.map((page) => (
            <Card
              key={page.id}
              className={`cursor-pointer transition-colors ${
                activePage === page.id ? 'border-primary bg-primary/5' : 'hover:bg-muted/50'
              }`}
              onClick={() => onSelectPage(page)}
            >
              <CardContent className="flex items-center justify-between p-2">
                <div className="flex items-center gap-2 min-w-0">
                  <GripVertical className="w-3 h-3 text-muted-foreground flex-shrink-0" />
                  {page.is_home ? (
                    <Home className="w-4 h-4 text-primary flex-shrink-0" />
                  ) : (
                    <FileText className="w-4 h-4 text-muted-foreground flex-shrink-0" />
                  )}
                  <div className="min-w-0">
                    <p className="text-sm font-medium truncate">{page.title}</p>
                    <p className="text-xs text-muted-foreground">/{page.slug}</p>
                  </div>
                </div>
                <div className="flex items-center gap-1">
                  {!page.published && (
                    <Badge variant="outline" className="text-[10px] h-5">
                      Draft
                    </Badge>
                  )}
                  <DropdownMenu>
                    <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                      <Button variant="ghost" size="icon" className="h-6 w-6">
                        <MoreVertical className="w-3 h-3" />
                      </Button>
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="end">
                      <DropdownMenuItem onClick={(e) => {
                        e.stopPropagation();
                        togglePublished(page.id, page.published);
                      }}>
                        {page.published ? (
                          <>
                            <EyeOff className="w-4 h-4 mr-2" />
                            Unpublish
                          </>
                        ) : (
                          <>
                            <Eye className="w-4 h-4 mr-2" />
                            Publish
                          </>
                        )}
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={(e) => {
                        e.stopPropagation();
                        duplicatePage(page);
                      }}>
                        <Copy className="w-4 h-4 mr-2" />
                        Duplicate
                      </DropdownMenuItem>
                      {!page.is_home && (
                        <DropdownMenuItem 
                          className="text-destructive" 
                          onClick={(e) => {
                            e.stopPropagation();
                            deletePage(page.id);
                          }}
                        >
                          <Trash2 className="w-4 h-4 mr-2" />
                          Delete
                        </DropdownMenuItem>
                      )}
                    </DropdownMenuContent>
                  </DropdownMenu>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
      </ScrollArea>

      {pages.length === 0 && (
        <div className="text-center py-4 text-sm text-muted-foreground">
          No pages yet. Create your first page!
        </div>
      )}
    </div>
  );
}
