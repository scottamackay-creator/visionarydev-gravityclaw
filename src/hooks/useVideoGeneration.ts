import { useState, useCallback, useRef } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface VideoGenerationOptions {
  prompt: string;
  duration: number;
  style?: string;
  aspectRatio?: string;
}

interface VideoGenerationState {
  isGenerating: boolean;
  status: "idle" | "starting" | "processing" | "complete" | "error";
  progress: number;
  jobId: string | null;
  videoUrl: string | null;
  error: string | null;
}

export function useVideoGeneration() {
  const { toast } = useToast();
  const [state, setState] = useState<VideoGenerationState>({
    isGenerating: false,
    status: "idle",
    progress: 0,
    jobId: null,
    videoUrl: null,
    error: null,
  });
  
  const pollingRef = useRef<NodeJS.Timeout | null>(null);
  const abortRef = useRef(false);

  const stopPolling = useCallback(() => {
    if (pollingRef.current) {
      clearInterval(pollingRef.current);
      pollingRef.current = null;
    }
  }, []);

  const pollStatus = useCallback(async (jobId: string) => {
    if (abortRef.current) {
      stopPolling();
      return;
    }

    try {
      const { data: session } = await supabase.auth.getSession();
      
      const response = await supabase.functions.invoke("check-video-status", {
        body: { jobId },
        headers: session?.session?.access_token 
          ? { Authorization: `Bearer ${session.session.access_token}` }
          : undefined,
      });

      if (response.error) throw new Error(response.error.message);

      const { status, progress, videoUrl, error } = response.data;

      if (status === "complete" && videoUrl) {
        stopPolling();
        setState(prev => ({
          ...prev,
          isGenerating: false,
          status: "complete",
          progress: 100,
          videoUrl,
        }));
        toast({
          title: "Video Generated!",
          description: "Your AI video is ready.",
        });
      } else if (status === "error") {
        stopPolling();
        setState(prev => ({
          ...prev,
          isGenerating: false,
          status: "error",
          error: error || "Video generation failed",
        }));
        toast({
          title: "Generation Failed",
          description: error || "Could not generate video. Please try again.",
          variant: "destructive",
        });
      } else {
        // Still processing
        setState(prev => ({
          ...prev,
          status: "processing",
          progress: progress || prev.progress,
        }));
      }
    } catch (err) {
      console.error("Polling error:", err);
      // Don't stop polling on temporary errors, just log
    }
  }, [stopPolling, toast]);

  const generateVideo = useCallback(async (options: VideoGenerationOptions): Promise<string | null> => {
    abortRef.current = false;
    
    setState({
      isGenerating: true,
      status: "starting",
      progress: 0,
      jobId: null,
      videoUrl: null,
      error: null,
    });

    try {
      const { data: session } = await supabase.auth.getSession();
      
      const response = await supabase.functions.invoke("generate-video", {
        body: options,
        headers: session?.session?.access_token 
          ? { Authorization: `Bearer ${session.session.access_token}` }
          : undefined,
      });

      if (response.error) {
        throw new Error(response.error.message);
      }

      const { jobId, error, videoUrl } = response.data;

      if (error) {
        throw new Error(error);
      }

      // If we got a video URL directly (sync generation), return it
      if (videoUrl) {
        setState(prev => ({
          ...prev,
          isGenerating: false,
          status: "complete",
          progress: 100,
          videoUrl,
        }));
        return videoUrl;
      }

      // Otherwise, start polling for async job
      if (jobId) {
        setState(prev => ({ ...prev, jobId, status: "processing" }));
        
        // Poll every 3 seconds
        pollingRef.current = setInterval(() => {
          pollStatus(jobId);
        }, 3000);

        // Initial poll
        await pollStatus(jobId);
      }

      return null;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Failed to start video generation";
      setState(prev => ({
        ...prev,
        isGenerating: false,
        status: "error",
        error: message,
      }));
      toast({
        title: "Error",
        description: message,
        variant: "destructive",
      });
      return null;
    }
  }, [pollStatus, toast]);

  const cancel = useCallback(() => {
    abortRef.current = true;
    stopPolling();
    setState({
      isGenerating: false,
      status: "idle",
      progress: 0,
      jobId: null,
      videoUrl: null,
      error: null,
    });
  }, [stopPolling]);

  const reset = useCallback(() => {
    stopPolling();
    setState({
      isGenerating: false,
      status: "idle",
      progress: 0,
      jobId: null,
      videoUrl: null,
      error: null,
    });
  }, [stopPolling]);

  return {
    ...state,
    generateVideo,
    cancel,
    reset,
  };
}
