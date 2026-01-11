import { useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useAuth } from "@/contexts/AuthContext";
import { WorkspaceProvider } from "@/components/workspace/WorkspaceProvider";
import { Workbench } from "@/components/workspace/Workbench";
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

  return (
    <WorkspaceProvider>
      <Workbench projectId={projectId} />
    </WorkspaceProvider>
  );
}
