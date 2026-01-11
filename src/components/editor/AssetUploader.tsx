import { useState, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Button } from "@/components/ui/button";
import { ScrollArea } from "@/components/ui/scroll-area";
import { toast } from "@/hooks/use-toast";
import { Upload, Image, Trash2, Loader2, Copy, Check } from "lucide-react";
import { cn } from "@/lib/utils";
import { uploadFileSecurely, validateFileClient, MAX_FILE_SIZE } from "@/utils/fileValidation";

interface Asset {
  name: string;
  url: string;
  size: number;
  created_at: string;
}

interface AssetUploaderProps {
  projectId: string;
  onSelectAsset?: (url: string) => void;
}

export function AssetUploader({ projectId, onSelectAsset }: AssetUploaderProps) {
  const { user } = useAuth();
  const [assets, setAssets] = useState<Asset[]>([]);
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [copiedUrl, setCopiedUrl] = useState<string | null>(null);

  const fetchAssets = useCallback(async () => {
    if (!user) return;
    setLoading(true);

    const { data, error } = await supabase.storage
      .from("project-assets")
      .list(`${user.id}/${projectId}`, {
        limit: 100,
        sortBy: { column: "created_at", order: "desc" },
      });

    if (!error && data) {
      // Use signed URLs since bucket is now private (security fix)
      const filesFiltered = data.filter((file) => file.name !== ".emptyFolderPlaceholder");
      const assetsWithUrls: Asset[] = [];
      
      for (const file of filesFiltered) {
        const filePath = `${user.id}/${projectId}/${file.name}`;
        // Create signed URL with 1-hour expiration
        const { data: signedData } = await supabase.storage
          .from("project-assets")
          .createSignedUrl(filePath, 3600); // 1 hour
        
        assetsWithUrls.push({
          name: file.name,
          url: signedData?.signedUrl || '',
          size: file.metadata?.size || 0,
          created_at: file.created_at || "",
        });
      }
      setAssets(assetsWithUrls);
    }
    setLoading(false);
  }, [user, projectId]);

  useState(() => {
    fetchAssets();
  });

  const handleUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const files = event.target.files;
    if (!files || files.length === 0 || !user) return;

    setUploading(true);
    const uploadedAssets: Asset[] = [];

    for (const file of Array.from(files)) {
      // Client-side pre-validation
      const validation = validateFileClient(file);
      if (!validation.valid) {
        toast({
          title: `Cannot upload ${file.name}`,
          description: validation.errors[0],
          variant: "destructive",
        });
        continue;
      }

      // Use secure server-side validated upload
      const result = await uploadFileSecurely(file, projectId, "project-assets");

      if (!result.success) {
        toast({
          title: "Upload failed",
          description: result.error || `Failed to upload ${file.name}`,
          variant: "destructive",
        });
      } else if (result.signedUrl && result.filename) {
        uploadedAssets.push({
          name: result.filename,
          url: result.signedUrl,
          size: file.size,
          created_at: new Date().toISOString(),
        });
      }
    }

    if (uploadedAssets.length > 0) {
      setAssets([...uploadedAssets, ...assets]);
      toast({ title: `${uploadedAssets.length} file(s) uploaded!` });
    }

    setUploading(false);
    event.target.value = "";
  };

  const handleDelete = async (asset: Asset) => {
    if (!user) return;

    const filePath = `${user.id}/${projectId}/${asset.name}`;
    const { error } = await supabase.storage
      .from("project-assets")
      .remove([filePath]);

    if (error) {
      toast({ title: "Delete failed", variant: "destructive" });
    } else {
      setAssets(assets.filter((a) => a.name !== asset.name));
      toast({ title: "Asset deleted" });
    }
  };

  const copyUrl = (url: string) => {
    navigator.clipboard.writeText(url);
    setCopiedUrl(url);
    setTimeout(() => setCopiedUrl(null), 2000);
    toast({ title: "URL copied to clipboard" });
  };

  const formatSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  };

  return (
    <div className="h-full flex flex-col">
      <div className="p-4 border-b border-border">
        <h3 className="font-semibold text-sm text-foreground">Assets</h3>
        <p className="text-xs text-muted-foreground mt-1">Upload images & files</p>
      </div>

      {/* Upload Button */}
      <div className="p-4 border-b border-border">
        <label className="cursor-pointer">
          <input
            type="file"
            multiple
            accept=".jpg,.jpeg,.png,.gif,.webp,.svg,.pdf"
            onChange={handleUpload}
            className="hidden"
          />
          <Button
            variant="outline"
            className="w-full gap-2"
            disabled={uploading}
            asChild
          >
            <span>
              {uploading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Upload className="w-4 h-4" />
              )}
              {uploading ? "Uploading..." : "Upload Files"}
            </span>
          </Button>
        </label>
      </div>

      {/* Assets List */}
      <ScrollArea className="flex-1">
        <div className="p-2 space-y-2">
          {loading ? (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
            </div>
          ) : assets.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              <Image className="w-8 h-8 mx-auto mb-2 opacity-50" />
              <p className="text-sm">No assets yet</p>
            </div>
          ) : (
            assets.map((asset) => (
              <div
                key={asset.name}
                className={cn(
                  "group relative rounded-lg border border-border bg-background overflow-hidden",
                  "hover:border-primary/50 transition-colors"
                )}
              >
                {/* Thumbnail - Draggable */}
                {asset.url.match(/\.(jpg|jpeg|png|gif|webp|svg)$/i) ? (
                  <div
                    className="aspect-video bg-muted cursor-grab active:cursor-grabbing"
                    draggable
                    onDragStart={(e) => {
                      e.dataTransfer.setData("application/asset-url", asset.url);
                      e.dataTransfer.setData("text/plain", "image");
                      e.dataTransfer.effectAllowed = "copy";
                    }}
                    onClick={() => onSelectAsset?.(asset.url)}
                  >
                    <img
                      src={asset.url}
                      alt={asset.name}
                      className="w-full h-full object-cover pointer-events-none"
                    />
                  </div>
                ) : (
                  <div className="aspect-video bg-muted flex items-center justify-center">
                    <Image className="w-8 h-8 text-muted-foreground" />
                  </div>
                )}

                {/* Info */}
                <div className="p-2">
                  <p className="text-xs text-foreground truncate" title={asset.name}>
                    {asset.name}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {formatSize(asset.size)}
                  </p>
                </div>

                {/* Actions */}
                <div className="absolute top-1 right-1 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Button
                    variant="secondary"
                    size="icon"
                    className="h-6 w-6"
                    onClick={() => copyUrl(asset.url)}
                  >
                    {copiedUrl === asset.url ? (
                      <Check className="w-3 h-3" />
                    ) : (
                      <Copy className="w-3 h-3" />
                    )}
                  </Button>
                  <Button
                    variant="destructive"
                    size="icon"
                    className="h-6 w-6"
                    onClick={() => handleDelete(asset)}
                  >
                    <Trash2 className="w-3 h-3" />
                  </Button>
                </div>
              </div>
            ))
          )}
        </div>
      </ScrollArea>
    </div>
  );
}
