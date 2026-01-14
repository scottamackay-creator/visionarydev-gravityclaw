import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import { Textarea } from '@/components/ui/textarea';
import {
  MessageSquare,
  Send,
  MoreHorizontal,
  Reply,
  Trash2,
  CheckCircle,
  X,
  AtSign,
} from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { formatDistanceToNow } from 'date-fns';

export interface Comment {
  id: string;
  userId: string;
  userName: string;
  userAvatar?: string;
  content: string;
  createdAt: string;
  resolved?: boolean;
  parentId?: string;
  mentions?: string[];
}

interface CommentThreadProps {
  comments: Comment[];
  onAddComment: (content: string, parentId?: string) => void;
  onResolve?: (commentId: string) => void;
  onDelete?: (commentId: string) => void;
  currentUserId?: string;
  position?: { x: number; y: number };
  onClose?: () => void;
  className?: string;
}

export function CommentThread({
  comments,
  onAddComment,
  onResolve,
  onDelete,
  currentUserId,
  position,
  onClose,
  className,
}: CommentThreadProps) {
  const [newComment, setNewComment] = useState('');
  const [replyingTo, setReplyingTo] = useState<string | null>(null);
  const [showMentions, setShowMentions] = useState(false);

  const rootComments = comments.filter(c => !c.parentId);
  const getReplies = (parentId: string) => comments.filter(c => c.parentId === parentId);

  const handleSubmit = () => {
    if (!newComment.trim()) return;
    onAddComment(newComment.trim(), replyingTo || undefined);
    setNewComment('');
    setReplyingTo(null);
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) {
      handleSubmit();
    }
    if (e.key === '@') {
      setShowMentions(true);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95, y: 10 }}
      animate={{ opacity: 1, scale: 1, y: 0 }}
      exit={{ opacity: 0, scale: 0.95, y: 10 }}
      className={cn(
        "bg-card border border-border rounded-xl shadow-xl w-80 max-h-[400px] flex flex-col overflow-hidden",
        position && "absolute",
        className
      )}
      style={position ? { left: position.x, top: position.y } : undefined}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-border bg-muted/30">
        <div className="flex items-center gap-2">
          <MessageSquare className="w-4 h-4 text-primary" />
          <span className="text-sm font-medium">Comments</span>
          <span className="text-xs text-muted-foreground">({comments.length})</span>
        </div>
        {onClose && (
          <Button variant="ghost" size="icon" onClick={onClose} className="h-6 w-6">
            <X className="w-3.5 h-3.5" />
          </Button>
        )}
      </div>

      {/* Comments List */}
      <div className="flex-1 overflow-y-auto p-2 space-y-2">
        {rootComments.length === 0 ? (
          <div className="text-center py-6 text-muted-foreground">
            <MessageSquare className="w-8 h-8 mx-auto mb-2 opacity-50" />
            <p className="text-sm">No comments yet</p>
            <p className="text-xs">Be the first to add a comment</p>
          </div>
        ) : (
          rootComments.map(comment => (
            <CommentItem
              key={comment.id}
              comment={comment}
              replies={getReplies(comment.id)}
              currentUserId={currentUserId}
              onReply={() => setReplyingTo(comment.id)}
              onResolve={onResolve}
              onDelete={onDelete}
            />
          ))
        )}
      </div>

      {/* New Comment Input */}
      <div className="border-t border-border p-2">
        {replyingTo && (
          <div className="flex items-center gap-2 mb-2 text-xs text-muted-foreground">
            <Reply className="w-3 h-3" />
            <span>Replying to comment</span>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setReplyingTo(null)}
              className="h-4 w-4 p-0"
            >
              <X className="w-3 h-3" />
            </Button>
          </div>
        )}
        <div className="relative">
          <Textarea
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Add a comment... (⌘+Enter to send)"
            className="min-h-[60px] pr-10 text-sm resize-none"
          />
          <Button
            size="icon"
            onClick={handleSubmit}
            disabled={!newComment.trim()}
            className="absolute bottom-2 right-2 h-7 w-7"
          >
            <Send className="w-3.5 h-3.5" />
          </Button>
        </div>
        <div className="flex items-center gap-2 mt-2">
          <Button
            variant="ghost"
            size="sm"
            className="h-6 px-2 gap-1 text-xs"
            onClick={() => setShowMentions(!showMentions)}
          >
            <AtSign className="w-3 h-3" />
            Mention
          </Button>
        </div>
      </div>
    </motion.div>
  );
}

// Single comment item
interface CommentItemProps {
  comment: Comment;
  replies: Comment[];
  currentUserId?: string;
  onReply: () => void;
  onResolve?: (id: string) => void;
  onDelete?: (id: string) => void;
}

function CommentItem({
  comment,
  replies,
  currentUserId,
  onReply,
  onResolve,
  onDelete,
}: CommentItemProps) {
  const isOwn = currentUserId === comment.userId;

  return (
    <div className={cn("group", comment.resolved && "opacity-60")}>
      <div className="flex gap-2">
        <Avatar className="w-6 h-6">
          <AvatarImage src={comment.userAvatar} />
          <AvatarFallback className="text-[10px]">
            {comment.userName.slice(0, 2).toUpperCase()}
          </AvatarFallback>
        </Avatar>
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <span className="text-xs font-medium">{comment.userName}</span>
            <span className="text-[10px] text-muted-foreground">
              {formatDistanceToNow(new Date(comment.createdAt), { addSuffix: true })}
            </span>
            {comment.resolved && (
              <CheckCircle className="w-3 h-3 text-green-500" />
            )}
          </div>
          <p className="text-sm text-foreground mt-0.5 break-words">{comment.content}</p>
          
          <div className="flex items-center gap-1 mt-1 opacity-0 group-hover:opacity-100 transition-opacity">
            <Button
              variant="ghost"
              size="sm"
              onClick={onReply}
              className="h-5 px-1.5 gap-1 text-[10px]"
            >
              <Reply className="w-3 h-3" />
              Reply
            </Button>
            {onResolve && !comment.resolved && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => onResolve(comment.id)}
                className="h-5 px-1.5 gap-1 text-[10px]"
              >
                <CheckCircle className="w-3 h-3" />
                Resolve
              </Button>
            )}
            {isOwn && onDelete && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" size="icon" className="h-5 w-5">
                    <MoreHorizontal className="w-3 h-3" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-32 bg-popover">
                  <DropdownMenuItem
                    onClick={() => onDelete(comment.id)}
                    className="text-destructive text-xs gap-2"
                  >
                    <Trash2 className="w-3 h-3" />
                    Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        </div>
      </div>

      {/* Replies */}
      {replies.length > 0 && (
        <div className="ml-8 mt-2 space-y-2 border-l-2 border-border pl-2">
          {replies.map(reply => (
            <div key={reply.id} className="flex gap-2">
              <Avatar className="w-5 h-5">
                <AvatarImage src={reply.userAvatar} />
                <AvatarFallback className="text-[8px]">
                  {reply.userName.slice(0, 2).toUpperCase()}
                </AvatarFallback>
              </Avatar>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="text-[10px] font-medium">{reply.userName}</span>
                  <span className="text-[10px] text-muted-foreground">
                    {formatDistanceToNow(new Date(reply.createdAt), { addSuffix: true })}
                  </span>
                </div>
                <p className="text-xs text-foreground mt-0.5">{reply.content}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
