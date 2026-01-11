import { useState } from 'react';
import { AlertOctagon, Loader2, CheckCircle, XCircle } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { useToast } from '@/hooks/use-toast';
import { supabase } from '@/integrations/supabase/client';

interface PanicButtonProps {
  onPanicComplete?: () => void;
  rollbackCount?: number;
}

interface RollbackResult {
  id: string;
  path: string;
  status: string;
}

export function PanicButton({ onPanicComplete, rollbackCount = 5 }: PanicButtonProps) {
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState<RollbackResult[] | null>(null);
  const { toast } = useToast();

  const handlePanic = async () => {
    setLoading(true);
    setResults(null);

    try {
      const { data: session } = await supabase.auth.getSession();
      if (!session?.session?.access_token) {
        throw new Error('Not authenticated');
      }

      const { data, error } = await supabase.functions.invoke('control-room-apply', {
        body: {
          action: 'panic_rollback',
          rollbackCount,
        },
      });

      if (error) throw error;

      setResults(data.results || []);

      const rolledBack = data.results?.filter((r: RollbackResult) => r.status === 'rolled_back').length || 0;
      
      toast({
        title: 'Emergency Rollback Complete',
        description: `Reverted ${rolledBack} of ${data.results?.length || 0} changes.`,
        variant: rolledBack > 0 ? 'default' : 'destructive',
      });

      onPanicComplete?.();
    } catch (err) {
      toast({
        title: 'Panic Rollback Failed',
        description: err instanceof Error ? err.message : 'Unknown error occurred',
        variant: 'destructive',
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <Button 
          variant="destructive" 
          size="lg" 
          className="gap-2 shadow-lg shadow-destructive/25"
          disabled={loading}
        >
          {loading ? (
            <Loader2 className="h-5 w-5 animate-spin" />
          ) : (
            <AlertOctagon className="h-5 w-5" />
          )}
          PANIC BUTTON
        </Button>
      </AlertDialogTrigger>
      <AlertDialogContent className="max-w-lg">
        <AlertDialogHeader>
          <AlertDialogTitle className="flex items-center gap-2 text-destructive">
            <AlertOctagon className="h-5 w-5" />
            Emergency Rollback
          </AlertDialogTitle>
          <AlertDialogDescription className="space-y-4">
            <p>
              This will immediately revert the last <strong>{rollbackCount}</strong> deployed 
              changes made through the Control Room.
            </p>
            <div className="bg-destructive/10 border border-destructive/30 rounded-lg p-3 text-sm">
              <strong className="text-destructive">⚠️ Use this only if:</strong>
              <ul className="list-disc list-inside mt-1 text-muted-foreground">
                <li>The site is broken after recent changes</li>
                <li>You need to quickly restore functionality</li>
                <li>Individual rollbacks aren't working</li>
              </ul>
            </div>
            {results && (
              <div className="border border-border rounded-lg p-3 space-y-2">
                <strong className="text-sm">Rollback Results:</strong>
                <div className="space-y-1">
                  {results.map((result) => (
                    <div key={result.id} className="flex items-center gap-2 text-xs">
                      {result.status === 'rolled_back' ? (
                        <CheckCircle className="h-3 w-3 text-green-500" />
                      ) : (
                        <XCircle className="h-3 w-3 text-muted-foreground" />
                      )}
                      <span className="truncate flex-1">{result.path}</span>
                      <span className="text-muted-foreground capitalize">{result.status.replace('_', ' ')}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AlertDialogFooter>
          <AlertDialogCancel disabled={loading}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={handlePanic}
            disabled={loading}
            className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
          >
            {loading ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                Reverting...
              </>
            ) : (
              'Confirm Emergency Rollback'
            )}
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
