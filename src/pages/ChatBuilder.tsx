import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { GrokChatBuilder } from "@/components/chat/GrokChatBuilder";
import { Loader2 } from "lucide-react";

export default function ChatBuilder() {
  const { projectId } = useParams<{ projectId?: string }>();
  const { user, loading } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (!loading && !user) {
      navigate("/auth");
    }
  }, [user, loading, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user) {
    return null;
  }

  return <GrokChatBuilder fullScreen projectId={projectId} />;
}
