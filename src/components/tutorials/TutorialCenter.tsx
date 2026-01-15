import { useState } from 'react';
import { GraduationCap, Search, Filter, Sparkles, Trophy, BookOpen, Play } from 'lucide-react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { ScrollArea } from '@/components/ui/scroll-area';
import { TutorialCard } from './TutorialCard';
import { TutorialPlayer } from './TutorialPlayer';
import { useTutorials, type Tutorial } from '@/hooks/useTutorials';

const categories = [
  { id: 'all', label: 'All Tutorials' },
  { id: 'getting-started', label: 'Getting Started' },
  { id: 'features', label: 'Features' },
  { id: 'advanced', label: 'Advanced' },
];

export function TutorialCenter() {
  const {
    tutorials,
    progress,
    loading,
    featuredTutorials,
    completedCount,
    totalXpEarned,
    startTutorial,
    updateStep,
    completeTutorial,
  } = useTutorials();

  const [searchQuery, setSearchQuery] = useState('');
  const [activeCategory, setActiveCategory] = useState('all');
  const [selectedTutorial, setSelectedTutorial] = useState<Tutorial | null>(null);
  const [playerOpen, setPlayerOpen] = useState(false);

  const filteredTutorials = tutorials.filter((tutorial) => {
    const matchesSearch =
      tutorial.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      tutorial.description?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesCategory = activeCategory === 'all' || tutorial.category === activeCategory;
    return matchesSearch && matchesCategory;
  });

  const handleStartTutorial = (tutorial: Tutorial) => {
    startTutorial(tutorial.id);
    setSelectedTutorial(tutorial);
    setPlayerOpen(true);
  };

  const handleContinueTutorial = (tutorial: Tutorial) => {
    setSelectedTutorial(tutorial);
    setPlayerOpen(true);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="bg-gradient-to-br from-primary/10 via-background to-secondary/10 border-b border-border">
        <div className="container mx-auto px-4 py-8">
          <div className="flex items-center gap-3 mb-2">
            <div className="w-12 h-12 rounded-xl bg-primary/10 flex items-center justify-center">
              <GraduationCap className="w-6 h-6 text-primary" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-foreground">Tutorial Center</h1>
              <p className="text-muted-foreground">Learn at your own pace, earn XP rewards</p>
            </div>
          </div>

          {/* Stats */}
          <div className="grid grid-cols-3 gap-4 mt-6">
            <Card className="bg-card/50 backdrop-blur">
              <CardContent className="p-4 flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-blue-500/10 flex items-center justify-center">
                  <BookOpen className="w-5 h-5 text-blue-500" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{tutorials.length}</p>
                  <p className="text-xs text-muted-foreground">Total Tutorials</p>
                </div>
              </CardContent>
            </Card>
            <Card className="bg-card/50 backdrop-blur">
              <CardContent className="p-4 flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-green-500/10 flex items-center justify-center">
                  <Trophy className="w-5 h-5 text-green-500" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{completedCount}</p>
                  <p className="text-xs text-muted-foreground">Completed</p>
                </div>
              </CardContent>
            </Card>
            <Card className="bg-card/50 backdrop-blur">
              <CardContent className="p-4 flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-yellow-500/10 flex items-center justify-center">
                  <Sparkles className="w-5 h-5 text-yellow-500" />
                </div>
                <div>
                  <p className="text-2xl font-bold">{totalXpEarned}</p>
                  <p className="text-xs text-muted-foreground">XP Earned</p>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-6">
        {/* Featured Section */}
        {featuredTutorials.length > 0 && (
          <div className="mb-8">
            <h2 className="text-lg font-semibold mb-4 flex items-center gap-2">
              <Play className="w-5 h-5 text-primary" />
              Featured Tutorials
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {featuredTutorials.slice(0, 3).map((tutorial) => (
                <TutorialCard
                  key={tutorial.id}
                  tutorial={tutorial}
                  progress={progress[tutorial.id]}
                  onStart={() => handleStartTutorial(tutorial)}
                  onContinue={() => handleContinueTutorial(tutorial)}
                />
              ))}
            </div>
          </div>
        )}

        {/* Search and Filter */}
        <div className="flex flex-col sm:flex-row gap-4 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Search tutorials..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          <div className="flex gap-2 overflow-x-auto pb-2">
            {categories.map((category) => (
              <Button
                key={category.id}
                variant={activeCategory === category.id ? 'default' : 'outline'}
                size="sm"
                onClick={() => setActiveCategory(category.id)}
                className="whitespace-nowrap"
              >
                {category.label}
              </Button>
            ))}
          </div>
        </div>

        {/* Tutorial Grid */}
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="h-40 rounded-lg bg-muted animate-pulse" />
            ))}
          </div>
        ) : filteredTutorials.length === 0 ? (
          <div className="text-center py-12">
            <GraduationCap className="w-12 h-12 mx-auto text-muted-foreground/50 mb-4" />
            <p className="text-muted-foreground">No tutorials found</p>
            {searchQuery && (
              <Button variant="link" onClick={() => setSearchQuery('')}>
                Clear search
              </Button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredTutorials.map((tutorial) => (
              <TutorialCard
                key={tutorial.id}
                tutorial={tutorial}
                progress={progress[tutorial.id]}
                onStart={() => handleStartTutorial(tutorial)}
                onContinue={() => handleContinueTutorial(tutorial)}
              />
            ))}
          </div>
        )}
      </div>

      {/* Tutorial Player Modal */}
      <TutorialPlayer
        tutorial={selectedTutorial}
        progress={selectedTutorial ? progress[selectedTutorial.id] : undefined}
        open={playerOpen}
        onOpenChange={setPlayerOpen}
        onUpdateStep={(step) => selectedTutorial && updateStep(selectedTutorial.id, step)}
        onComplete={() => {
          if (selectedTutorial) {
            completeTutorial(selectedTutorial.id);
          }
        }}
      />
    </div>
  );
}
