import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Trophy, Target, Flame, Star } from "lucide-react";
import { XPProgressBar } from "@/components/dashboard/XPProgressBar";
import { DailyChallenge } from "@/components/dashboard/DailyChallenge";
import { AchievementsPanel } from "@/components/dashboard/AchievementsPanel";

interface GamificationModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function GamificationModal({ open, onOpenChange }: GamificationModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Trophy className="w-5 h-5 text-primary" />
            Your Progress
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* XP Progress */}
          <div className="p-4 rounded-lg bg-muted/50 border border-border">
            <XPProgressBar />
          </div>

          <Tabs defaultValue="challenges" className="w-full">
            <TabsList className="w-full grid grid-cols-2">
              <TabsTrigger value="challenges" className="gap-2">
                <Target className="w-4 h-4" />
                Daily Challenges
              </TabsTrigger>
              <TabsTrigger value="achievements" className="gap-2">
                <Star className="w-4 h-4" />
                Achievements
              </TabsTrigger>
            </TabsList>
            
            <TabsContent value="challenges" className="mt-4">
              <DailyChallenge />
            </TabsContent>
            
            <TabsContent value="achievements" className="mt-4">
              <AchievementsPanel />
            </TabsContent>
          </Tabs>
        </div>
      </DialogContent>
    </Dialog>
  );
}
