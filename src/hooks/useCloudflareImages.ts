import { useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { toast } from "sonner";

interface ImageUploadOptions {
  projectId?: string;
  category?: string;
  generateVariants?: boolean;
}

interface ImageUploadResult {
  success: boolean;
  imageId?: string;
  url?: string;
  r2Url?: string;
  variants?: {
    thumbnail?: string;
    medium?: string;
    large?: string;
    public?: string;
  };
  size?: number;
  optimized?: boolean;
  error?: string;
}

interface ImageVariant {
  width: number;
  height?: number;
  fit?: "scale-down" | "contain" | "cover" | "crop" | "pad";
  quality?: number;
  format?: "auto" | "webp" | "avif" | "json";
}

export function useCloudflareImages() {
  const [isUploading, setIsUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);

  const uploadImage = async (
    file: File,
    options: ImageUploadOptions = {}
  ): Promise<ImageUploadResult> => {
    setIsUploading(true);
    setUploadProgress(0);

    try {
      // Convert file to base64
      const reader = new FileReader();
      const base64Promise = new Promise<string>((resolve, reject) => {
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
      });
      reader.readAsDataURL(file);
      const base64Data = await base64Promise;

      setUploadProgress(30);

      // Upload via edge function
      const { data, error } = await supabase.functions.invoke("cloudflare-images", {
        body: {
          imageData: base64Data,
          filename: file.name,
          projectId: options.projectId,
          category: options.category || "general",
          generateVariants: options.generateVariants ?? true,
        },
      });

      setUploadProgress(100);

      if (error) {
        throw new Error(error.message || "Upload failed");
      }

      if (!data.success) {
        throw new Error(data.error || "Upload failed");
      }

      return {
        success: true,
        imageId: data.imageId,
        url: data.url,
        r2Url: data.r2Url,
        variants: data.variants,
        size: data.size,
        optimized: data.optimized,
      };
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : "Upload failed";
      toast.error("Image upload failed", { description: errorMessage });
      return { success: false, error: errorMessage };
    } finally {
      setIsUploading(false);
      setUploadProgress(0);
    }
  };

  /**
   * Generate a responsive srcset for an image
   */
  const generateSrcSet = (
    imageUrl: string,
    widths: number[] = [320, 640, 960, 1280, 1920]
  ): string => {
    // If it's a Cloudflare Images URL, we can use transformations
    if (imageUrl.includes("imagedelivery.net")) {
      return widths
        .map((w) => `${imageUrl.replace("/public", `/w=${w}`)} ${w}w`)
        .join(", ");
    }

    // For R2 URLs, return the original
    return imageUrl;
  };

  /**
   * Get optimized URL with specific transformations
   */
  const getOptimizedUrl = (
    imageUrl: string,
    variant: ImageVariant
  ): string => {
    if (!imageUrl.includes("imagedelivery.net")) {
      return imageUrl;
    }

    const transforms: string[] = [];
    if (variant.width) transforms.push(`w=${variant.width}`);
    if (variant.height) transforms.push(`h=${variant.height}`);
    if (variant.fit) transforms.push(`fit=${variant.fit}`);
    if (variant.quality) transforms.push(`q=${variant.quality}`);
    if (variant.format) transforms.push(`f=${variant.format}`);

    const transformString = transforms.join(",");
    return imageUrl.replace("/public", `/${transformString}`);
  };

  /**
   * Get thumbnail URL (small size for previews)
   */
  const getThumbnail = (imageUrl: string, size = 150): string => {
    return getOptimizedUrl(imageUrl, { width: size, height: size, fit: "cover" });
  };

  /**
   * Get responsive image props for an img element
   */
  const getResponsiveImageProps = (imageUrl: string) => {
    return {
      src: imageUrl,
      srcSet: generateSrcSet(imageUrl),
      sizes: "(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw",
      loading: "lazy" as const,
    };
  };

  return {
    uploadImage,
    isUploading,
    uploadProgress,
    generateSrcSet,
    getOptimizedUrl,
    getThumbnail,
    getResponsiveImageProps,
  };
}
