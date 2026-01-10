import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { 
  ArrowLeft, 
  MessageSquare, 
  Search, 
  Eye,
  Shield,
  Smile,
  Brain,
  Loader2
} from "lucide-react";
import { format } from "date-fns";

interface ChatSession {
  id: string;
  title: string;
  persona: string;
  created_at: string;
  updated_at: string;
  user_id: string;
  user_email?: string;
  message_count?: number;
}

interface ChatMessage {
  id: string;
  role: string;
  content: string;
  created_at: string;
}

const PERSONA_CONFIG = {
  safe: { icon: Shield, label: "Security Pro", color: "bg-ocean-500/20 text-ocean-400" },
  friendly: { icon: Smile, label: "Friendly Helper", color: "bg-teal-500/20 text-teal-400" },
  mad: { icon: Brain, label: "Mad Scientist", color: "bg-purple-500/20 text-purple-400" },
};

export default function ChatLogs() {
  const [sessions, setSessions] = useState<ChatSession[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [selectedSession, setSelectedSession] = useState<ChatSession | null>(null);
  const [sessionMessages, setSessionMessages] = useState<ChatMessage[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);

  useEffect(() => {
    fetchChatSessions();
  }, []);

  const fetchChatSessions = async () => {
    try {
      const { data, error } = await supabase
        .from("chat_sessions")
        .select("*")
        .order("updated_at", { ascending: false });

      if (error) throw error;

      // Get message counts and user emails
      const sessionsWithDetails = await Promise.all(
        (data || []).map(async (session) => {
          const { count } = await supabase
            .from("chat_messages")
            .select("*", { count: "exact", head: true })
            .eq("session_id", session.id);

          return {
            ...session,
            message_count: count || 0,
          };
        })
      );

      setSessions(sessionsWithDetails);
    } catch (error) {
      console.error("Failed to fetch chat sessions:", error);
    } finally {
      setLoading(false);
    }
  };

  const fetchSessionMessages = async (sessionId: string) => {
    setLoadingMessages(true);
    try {
      const { data, error } = await supabase
        .from("chat_messages")
        .select("*")
        .eq("session_id", sessionId)
        .order("created_at", { ascending: true });

      if (error) throw error;
      setSessionMessages(data || []);
    } catch (error) {
      console.error("Failed to fetch messages:", error);
    } finally {
      setLoadingMessages(false);
    }
  };

  const handleViewSession = (session: ChatSession) => {
    setSelectedSession(session);
    fetchSessionMessages(session.id);
  };

  const filteredSessions = sessions.filter(
    (session) =>
      session.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      session.user_id.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const stats = {
    total: sessions.length,
    safe: sessions.filter((s) => s.persona === "safe").length,
    friendly: sessions.filter((s) => s.persona === "friendly").length,
    mad: sessions.filter((s) => s.persona === "mad").length,
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="border-b border-border bg-card/50">
        <div className="container mx-auto px-4 py-4">
          <div className="flex items-center gap-4">
            <Link to="/admin">
              <Button variant="ghost" size="sm">
                <ArrowLeft className="w-4 h-4 mr-2" />
                Back to Admin
              </Button>
            </Link>
            <div className="flex items-center gap-2">
              <MessageSquare className="w-5 h-5 text-primary" />
              <h1 className="text-xl font-semibold">Chat Logs</h1>
            </div>
          </div>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        {/* Stats */}
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground">Total Sessions</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold">{stats.total}</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <Shield className="w-4 h-4 text-ocean-400" />
                Security Pro
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-ocean-400">{stats.safe}</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <Smile className="w-4 h-4 text-teal-400" />
                Friendly Helper
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-teal-400">{stats.friendly}</p>
            </CardContent>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium text-muted-foreground flex items-center gap-2">
                <Brain className="w-4 h-4 text-purple-400" />
                Mad Scientist
              </CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-purple-400">{stats.mad}</p>
            </CardContent>
          </Card>
        </div>

        {/* Search */}
        <Card className="mb-6">
          <CardHeader>
            <CardTitle>Chat Sessions</CardTitle>
            <CardDescription>Monitor and review all Grok chat sessions</CardDescription>
          </CardHeader>
          <CardContent>
            <div className="relative mb-4">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search by title or user ID..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-9"
              />
            </div>

            {loading ? (
              <div className="flex items-center justify-center py-12">
                <Loader2 className="w-6 h-6 animate-spin text-primary" />
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Title</TableHead>
                    <TableHead>Persona</TableHead>
                    <TableHead>Messages</TableHead>
                    <TableHead>User ID</TableHead>
                    <TableHead>Created</TableHead>
                    <TableHead>Last Updated</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredSessions.map((session) => {
                    const personaConfig = PERSONA_CONFIG[session.persona as keyof typeof PERSONA_CONFIG] || PERSONA_CONFIG.friendly;
                    const PersonaIcon = personaConfig.icon;

                    return (
                      <TableRow key={session.id}>
                        <TableCell className="font-medium max-w-[200px] truncate">
                          {session.title}
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary" className={personaConfig.color}>
                            <PersonaIcon className="w-3 h-3 mr-1" />
                            {personaConfig.label}
                          </Badge>
                        </TableCell>
                        <TableCell>{session.message_count}</TableCell>
                        <TableCell className="font-mono text-xs max-w-[150px] truncate">
                          {session.user_id}
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {format(new Date(session.created_at), "MMM d, yyyy")}
                        </TableCell>
                        <TableCell className="text-sm text-muted-foreground">
                          {format(new Date(session.updated_at), "MMM d, h:mm a")}
                        </TableCell>
                        <TableCell className="text-right">
                          <Dialog>
                            <DialogTrigger asChild>
                              <Button
                                variant="ghost"
                                size="sm"
                                onClick={() => handleViewSession(session)}
                              >
                                <Eye className="w-4 h-4" />
                              </Button>
                            </DialogTrigger>
                            <DialogContent className="max-w-3xl max-h-[80vh]">
                              <DialogHeader>
                                <DialogTitle>{selectedSession?.title}</DialogTitle>
                              </DialogHeader>
                              <ScrollArea className="h-[60vh] pr-4">
                                {loadingMessages ? (
                                  <div className="flex items-center justify-center py-12">
                                    <Loader2 className="w-6 h-6 animate-spin text-primary" />
                                  </div>
                                ) : (
                                  <div className="space-y-4">
                                    {sessionMessages.map((message) => (
                                      <div
                                        key={message.id}
                                        className={`p-4 rounded-lg ${
                                          message.role === "user"
                                            ? "bg-muted/50"
                                            : "bg-primary/5 border border-primary/10"
                                        }`}
                                      >
                                        <div className="flex items-center gap-2 mb-2">
                                          <Badge variant="outline" className="text-xs">
                                            {message.role}
                                          </Badge>
                                          <span className="text-xs text-muted-foreground">
                                            {format(new Date(message.created_at), "MMM d, h:mm a")}
                                          </span>
                                        </div>
                                        <p className="text-sm whitespace-pre-wrap">{message.content}</p>
                                      </div>
                                    ))}
                                  </div>
                                )}
                              </ScrollArea>
                            </DialogContent>
                          </Dialog>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </main>
    </div>
  );
}
