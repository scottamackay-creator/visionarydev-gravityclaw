import { useState, useEffect, useCallback } from "react";
import { motion, AnimatePresence } from "framer-motion";
import {
  Search,
  X,
  Pin,
  Tag,
  Calendar,
  MessageSquare,
  ArrowRight,
  Clock,
  Star,
  Filter,
  Loader2,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { cn } from "@/lib/utils";
import { useAdminGrokChat, SearchResult, AdminChatSession } from "@/hooks/useAdminGrokChat";
import { formatDistanceToNow } from "date-fns";

interface AdminChatHistoryProps {
  onSelectSession: (sessionId: string) => void;
  onClose: () => void;
}

const PRESET_TAGS = ["revenue", "ideas", "technical", "strategy", "personal"];

export function AdminChatHistory({ onSelectSession, onClose }: AdminChatHistoryProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [activeTab, setActiveTab] = useState<"search" | "pinned" | "recent">("recent");
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [adminSessions, setAdminSessions] = useState<AdminChatSession[]>([]);
  
  const {
    searchHistory,
    searchResults,
    isSearching,
    pinnedSessions,
    loadPinnedSessions,
    loadAdminSessions,
    sessionStats,
    loadSessionStats,
    togglePinSession,
    addTagToSession,
  } = useAdminGrokChat();

  // Load data on mount
  useEffect(() => {
    loadPinnedSessions();
    loadSessionStats();
    loadAdminSessions().then(setAdminSessions);
  }, [loadPinnedSessions, loadSessionStats, loadAdminSessions]);

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchQuery);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Perform search when debounced query changes
  useEffect(() => {
    if (debouncedQuery.trim()) {
      searchHistory(debouncedQuery);
      setActiveTab("search");
    }
  }, [debouncedQuery, searchHistory]);

  const handleSelectSession = (sessionId: string) => {
    onSelectSession(sessionId);
  };

  const handlePinSession = async (e: React.MouseEvent, sessionId: string) => {
    e.stopPropagation();
    await togglePinSession(sessionId);
  };

  const handleAddTag = async (e: React.MouseEvent, sessionId: string, tag: string) => {
    e.stopPropagation();
    await addTagToSession(sessionId, tag);
  };

  // Highlight search terms in text
  const highlightText = (text: string, query: string) => {
    if (!query.trim()) return text;
    
    const parts = text.split(new RegExp(`(${query})`, "gi"));
    return parts.map((part, i) =>
      part.toLowerCase() === query.toLowerCase() ? (
        <mark key={i} className="bg-primary/30 text-foreground rounded px-0.5">
          {part}
        </mark>
      ) : (
        part
      )
    );
  };

  // Filter sessions by tag
  const filteredSessions = selectedTag
    ? adminSessions.filter(s => s.tags.includes(selectedTag))
    : adminSessions;

  return (
    <div className="bg-card border-x border-b border-border rounded-b-lg">
      {/* Header */}
      <div className="flex items-center justify-between p-4 border-b border-border">
        <div className="flex items-center gap-2">
          <Clock className="w-5 h-5 text-muted-foreground" />
          <h3 className="font-semibold text-foreground">Chat History</h3>
          {sessionStats && (
            <Badge variant="secondary" className="text-xs">
              {sessionStats.totalMessages} messages
            </Badge>
          )}
        </div>
        <Button variant="ghost" size="sm" onClick={onClose}>
          <X className="w-4 h-4" />
        </Button>
      </div>

      {/* Search */}
      <div className="p-4 border-b border-border">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search conversations..."
            className="pl-10"
          />
          {isSearching && (
            <Loader2 className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 animate-spin text-muted-foreground" />
          )}
        </div>
        
        {/* Tag filters */}
        <div className="flex gap-2 mt-3 flex-wrap">
          <Button
            variant={selectedTag === null ? "secondary" : "ghost"}
            size="sm"
            onClick={() => setSelectedTag(null)}
            className="text-xs h-7"
          >
            All
          </Button>
          {PRESET_TAGS.map((tag) => (
            <Button
              key={tag}
              variant={selectedTag === tag ? "secondary" : "ghost"}
              size="sm"
              onClick={() => setSelectedTag(tag)}
              className="text-xs h-7 gap-1"
            >
              <Tag className="w-3 h-3" />
              {tag}
              {sessionStats?.tagCounts[tag] && (
                <span className="text-muted-foreground">
                  ({sessionStats.tagCounts[tag]})
                </span>
              )}
            </Button>
          ))}
        </div>
      </div>

      {/* Tabs */}
      <Tabs value={activeTab} onValueChange={(v) => setActiveTab(v as any)}>
        <TabsList className="w-full justify-start rounded-none border-b border-border h-auto p-0 bg-transparent">
          <TabsTrigger
            value="recent"
            className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary"
          >
            Recent
          </TabsTrigger>
          <TabsTrigger
            value="pinned"
            className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary gap-1"
          >
            <Pin className="w-3 h-3" />
            Pinned
            {pinnedSessions.length > 0 && (
              <Badge variant="secondary" className="text-xs h-5">
                {pinnedSessions.length}
              </Badge>
            )}
          </TabsTrigger>
          <TabsTrigger
            value="search"
            className="rounded-none border-b-2 border-transparent data-[state=active]:border-primary gap-1"
          >
            <Search className="w-3 h-3" />
            Results
            {searchResults.length > 0 && (
              <Badge variant="secondary" className="text-xs h-5">
                {searchResults.length}
              </Badge>
            )}
          </TabsTrigger>
        </TabsList>

        {/* Recent Sessions */}
        <TabsContent value="recent" className="m-0">
          <ScrollArea className="h-[300px]">
            <div className="p-2 space-y-1">
              {filteredSessions.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <MessageSquare className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p>No conversations yet</p>
                </div>
              ) : (
                filteredSessions.map((session) => (
                  <SessionCard
                    key={session.id}
                    session={session}
                    onSelect={() => handleSelectSession(session.id)}
                    onPin={(e) => handlePinSession(e, session.id)}
                    onAddTag={(e, tag) => handleAddTag(e, session.id, tag)}
                  />
                ))
              )}
            </div>
          </ScrollArea>
        </TabsContent>

        {/* Pinned Sessions */}
        <TabsContent value="pinned" className="m-0">
          <ScrollArea className="h-[300px]">
            <div className="p-2 space-y-1">
              {pinnedSessions.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Star className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p>No pinned conversations</p>
                  <p className="text-sm">Pin important chats for quick access</p>
                </div>
              ) : (
                pinnedSessions.map((session) => (
                  <SessionCard
                    key={session.id}
                    session={session}
                    onSelect={() => handleSelectSession(session.id)}
                    onPin={(e) => handlePinSession(e, session.id)}
                    onAddTag={(e, tag) => handleAddTag(e, session.id, tag)}
                    isPinned
                  />
                ))
              )}
            </div>
          </ScrollArea>
        </TabsContent>

        {/* Search Results */}
        <TabsContent value="search" className="m-0">
          <ScrollArea className="h-[300px]">
            <div className="p-2 space-y-2">
              {isSearching ? (
                <div className="text-center py-8">
                  <Loader2 className="w-6 h-6 mx-auto animate-spin text-muted-foreground" />
                  <p className="text-sm text-muted-foreground mt-2">Searching...</p>
                </div>
              ) : searchResults.length === 0 ? (
                <div className="text-center py-8 text-muted-foreground">
                  <Search className="w-8 h-8 mx-auto mb-2 opacity-50" />
                  <p>No results found</p>
                  <p className="text-sm">Try different keywords</p>
                </div>
              ) : (
                searchResults.map((result) => (
                  <SearchResultCard
                    key={result.messageId}
                    result={result}
                    query={debouncedQuery}
                    onSelect={() => handleSelectSession(result.sessionId)}
                    highlightText={highlightText}
                  />
                ))
              )}
            </div>
          </ScrollArea>
        </TabsContent>
      </Tabs>
    </div>
  );
}

// Session Card Component
interface SessionCardProps {
  session: AdminChatSession;
  onSelect: () => void;
  onPin: (e: React.MouseEvent) => void;
  onAddTag: (e: React.MouseEvent, tag: string) => void;
  isPinned?: boolean;
}

function SessionCard({ session, onSelect, onPin, onAddTag, isPinned }: SessionCardProps) {
  const [showTagMenu, setShowTagMenu] = useState(false);

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className={cn(
        "group p-3 rounded-lg cursor-pointer transition-colors",
        "hover:bg-muted/50 border border-transparent hover:border-border"
      )}
      onClick={onSelect}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            {isPinned && <Pin className="w-3 h-3 text-primary shrink-0" />}
            <h4 className="font-medium text-foreground truncate text-sm">
              {session.title}
            </h4>
          </div>
          <p className="text-xs text-muted-foreground mt-1">
            {formatDistanceToNow(session.updatedAt, { addSuffix: true })}
          </p>
          {session.tags.length > 0 && (
            <div className="flex gap-1 mt-2 flex-wrap">
              {session.tags.map((tag) => (
                <Badge key={tag} variant="outline" className="text-xs h-5">
                  {tag}
                </Badge>
              ))}
            </div>
          )}
        </div>
        <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <Button
            variant="ghost"
            size="sm"
            className="h-7 w-7 p-0"
            onClick={onPin}
          >
            <Pin className={cn("w-3 h-3", isPinned && "fill-current")} />
          </Button>
          <div className="relative">
            <Button
              variant="ghost"
              size="sm"
              className="h-7 w-7 p-0"
              onClick={(e) => {
                e.stopPropagation();
                setShowTagMenu(!showTagMenu);
              }}
            >
              <Tag className="w-3 h-3" />
            </Button>
            <AnimatePresence>
              {showTagMenu && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.95 }}
                  className="absolute right-0 top-full mt-1 z-10 bg-popover border border-border rounded-md shadow-lg p-1"
                  onClick={(e) => e.stopPropagation()}
                >
                  {PRESET_TAGS.filter(t => !session.tags.includes(t)).map((tag) => (
                    <Button
                      key={tag}
                      variant="ghost"
                      size="sm"
                      className="w-full justify-start text-xs h-7"
                      onClick={(e) => {
                        onAddTag(e, tag);
                        setShowTagMenu(false);
                      }}
                    >
                      {tag}
                    </Button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
          <ArrowRight className="w-4 h-4 text-muted-foreground" />
        </div>
      </div>
    </motion.div>
  );
}

// Search Result Card Component
interface SearchResultCardProps {
  result: SearchResult;
  query: string;
  onSelect: () => void;
  highlightText: (text: string, query: string) => React.ReactNode;
}

function SearchResultCard({ result, query, onSelect, highlightText }: SearchResultCardProps) {
  const snippet = result.content.length > 200
    ? result.content.slice(0, 200) + "..."
    : result.content;

  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className={cn(
        "p-3 rounded-lg cursor-pointer transition-colors",
        "hover:bg-muted/50 border border-border"
      )}
      onClick={onSelect}
    >
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <Badge variant={result.role === "user" ? "default" : "secondary"} className="text-xs">
              {result.role}
            </Badge>
            <span className="text-xs text-muted-foreground">
              in "{result.sessionTitle}"
            </span>
          </div>
          <p className="text-sm text-foreground break-words">
            {highlightText(snippet, query)}
          </p>
          <p className="text-xs text-muted-foreground mt-1">
            {formatDistanceToNow(result.createdAt, { addSuffix: true })}
          </p>
        </div>
        <ArrowRight className="w-4 h-4 text-muted-foreground shrink-0 mt-1" />
      </div>
    </motion.div>
  );
}
