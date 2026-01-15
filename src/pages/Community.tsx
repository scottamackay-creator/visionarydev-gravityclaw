import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Users, MessageSquare, Trophy, HelpCircle, Megaphone, Plus, Search, TrendingUp, Clock, ThumbsUp, Eye, MessageCircle } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Footer } from '@/components/Footer';
import { useCommunity, type PostType, type SortBy } from '@/hooks/useCommunity';
import { formatDistanceToNow } from 'date-fns';

const postTypeIcons = {
  discussion: MessageSquare,
  showcase: Trophy,
  question: HelpCircle,
  tutorial: Users,
  announcement: Megaphone,
};

const postTypeColors = {
  discussion: 'bg-blue-500/10 text-blue-500',
  showcase: 'bg-purple-500/10 text-purple-500',
  question: 'bg-yellow-500/10 text-yellow-500',
  tutorial: 'bg-green-500/10 text-green-500',
  announcement: 'bg-red-500/10 text-red-500',
};

export default function Community() {
  const { posts, loading, filter, setFilter, sortBy, setSortBy, stats, upvotePost } = useCommunity();
  const [searchQuery, setSearchQuery] = useState('');

  const filteredPosts = posts.filter(post =>
    post.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    post.content.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="min-h-screen flex flex-col bg-background">
      {/* Header */}
      <div className="bg-gradient-to-br from-primary/10 via-background to-secondary/10 border-b border-border">
        <div className="container mx-auto px-4 py-8">
          <div className="flex items-center justify-between mb-6">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
                <Users className="w-6 h-6 text-primary" />
              </div>
              <div>
                <h1 className="text-2xl font-bold">Community Hub</h1>
                <p className="text-muted-foreground">Connect, share, and learn together</p>
              </div>
            </div>
            <Button>
              <Plus className="w-4 h-4 mr-2" />
              New Post
            </Button>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-4 gap-4">
            {[
              { label: 'Discussions', value: stats.discussions, icon: MessageSquare, color: 'blue' },
              { label: 'Showcases', value: stats.showcases, icon: Trophy, color: 'purple' },
              { label: 'Questions', value: stats.questions, icon: HelpCircle, color: 'yellow' },
              { label: 'Total Posts', value: stats.totalPosts, icon: Users, color: 'green' },
            ].map((stat) => (
              <Card key={stat.label} className="bg-card/50">
                <CardContent className="p-4 flex items-center gap-3">
                  <div className={`w-10 h-10 rounded-lg bg-${stat.color}-500/10 flex items-center justify-center`}>
                    <stat.icon className={`w-5 h-5 text-${stat.color}-500`} />
                  </div>
                  <div>
                    <p className="text-2xl font-bold">{stat.value}</p>
                    <p className="text-xs text-muted-foreground">{stat.label}</p>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-6 flex-1">
        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search posts..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          <Tabs value={sortBy} onValueChange={(v) => setSortBy(v as SortBy)}>
            <TabsList>
              <TabsTrigger value="recent"><Clock className="w-4 h-4 mr-1" /> Recent</TabsTrigger>
              <TabsTrigger value="popular"><ThumbsUp className="w-4 h-4 mr-1" /> Popular</TabsTrigger>
              <TabsTrigger value="trending"><TrendingUp className="w-4 h-4 mr-1" /> Trending</TabsTrigger>
            </TabsList>
          </Tabs>
        </div>

        {/* Post Type Tabs */}
        <Tabs value={filter} onValueChange={(v) => setFilter(v as PostType)} className="mb-6">
          <TabsList className="w-full justify-start overflow-x-auto">
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="discussion">Discussions</TabsTrigger>
            <TabsTrigger value="showcase">Showcases</TabsTrigger>
            <TabsTrigger value="question">Questions</TabsTrigger>
            <TabsTrigger value="announcement">Announcements</TabsTrigger>
          </TabsList>
        </Tabs>

        {/* Posts Grid */}
        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-32 bg-muted animate-pulse rounded-lg" />
            ))}
          </div>
        ) : filteredPosts.length === 0 ? (
          <div className="text-center py-12">
            <Users className="w-12 h-12 mx-auto text-muted-foreground/50 mb-4" />
            <p className="text-muted-foreground">No posts yet. Be the first to share!</p>
            <Button className="mt-4">
              <Plus className="w-4 h-4 mr-2" />
              Create Post
            </Button>
          </div>
        ) : (
          <div className="space-y-4">
            {filteredPosts.map((post) => {
              const Icon = postTypeIcons[post.type] || MessageSquare;
              return (
                <Card key={post.id} className="hover:border-primary/30 transition-colors">
                  <CardContent className="p-4">
                    <div className="flex gap-4">
                      <Avatar className="w-10 h-10">
                        <AvatarFallback>U</AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <Badge variant="outline" className={postTypeColors[post.type]}>
                            <Icon className="w-3 h-3 mr-1" />
                            {post.type}
                          </Badge>
                          {post.is_pinned && <Badge variant="secondary">Pinned</Badge>}
                          {post.is_solved && <Badge className="bg-green-500/10 text-green-500">Solved</Badge>}
                        </div>
                        <h3 className="font-semibold hover:text-primary transition-colors cursor-pointer">
                          {post.title}
                        </h3>
                        <p className="text-sm text-muted-foreground line-clamp-2 mt-1">{post.content}</p>
                        <div className="flex items-center gap-4 mt-3 text-sm text-muted-foreground">
                          <button onClick={() => upvotePost(post.id)} className="flex items-center gap-1 hover:text-primary">
                            <ThumbsUp className="w-4 h-4" /> {post.upvotes}
                          </button>
                          <span className="flex items-center gap-1">
                            <MessageCircle className="w-4 h-4" /> {post.comment_count}
                          </span>
                          <span className="flex items-center gap-1">
                            <Eye className="w-4 h-4" /> {post.view_count}
                          </span>
                          <span className="ml-auto">{formatDistanceToNow(new Date(post.created_at), { addSuffix: true })}</span>
                        </div>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      <Footer />
    </div>
  );
}
