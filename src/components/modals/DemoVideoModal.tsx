import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

interface DemoVideoModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
}

export function DemoVideoModal({ open, onOpenChange }: DemoVideoModalProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[800px] p-0 overflow-hidden">
        <DialogHeader className="p-6 pb-0">
          <DialogTitle>See VisionaryDev.Pro in Action</DialogTitle>
        </DialogHeader>
        <div className="p-6 pt-4">
          <div className="aspect-video bg-muted rounded-lg flex items-center justify-center border border-border overflow-hidden">
            {/* Placeholder for demo video - can be replaced with actual video embed */}
            <div className="text-center p-8">
              <div className="w-20 h-20 rounded-full bg-primary/20 flex items-center justify-center mx-auto mb-4">
                <svg 
                  className="w-10 h-10 text-primary" 
                  fill="currentColor" 
                  viewBox="0 0 24 24"
                >
                  <path d="M8 5v14l11-7z" />
                </svg>
              </div>
              <h3 className="text-lg font-semibold text-foreground mb-2">
                Demo Video Coming Soon
              </h3>
              <p className="text-sm text-muted-foreground max-w-md">
                We're putting the finishing touches on an amazing demo video that showcases 
                all the powerful features of VisionaryDev.Pro. Stay tuned!
              </p>
            </div>
          </div>
          
          <div className="mt-4 grid grid-cols-3 gap-3">
            <div className="p-3 bg-muted rounded-lg text-center">
              <p className="text-2xl font-bold text-primary">10min</p>
              <p className="text-xs text-muted-foreground">Average build time</p>
            </div>
            <div className="p-3 bg-muted rounded-lg text-center">
              <p className="text-2xl font-bold text-primary">0</p>
              <p className="text-xs text-muted-foreground">Lines of code needed</p>
            </div>
            <div className="p-3 bg-muted rounded-lg text-center">
              <p className="text-2xl font-bold text-primary">∞</p>
              <p className="text-xs text-muted-foreground">Possibilities</p>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
