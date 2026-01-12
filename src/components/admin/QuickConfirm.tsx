import { useState, useEffect, useCallback } from 'react';
import { Check, X, Clock, Undo2, AlertTriangle, Loader2, Zap } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { cn } from '@/lib/utils';

interface QuickConfirmProps {
  title: string;
  description?: string;
  code?: string;
  onConfirm: () => Promise<void>;
  onCancel: () => void;
  onUndo?: () => Promise<void>;
  timeoutSeconds?: number;
  undoWindowSeconds?: number;
  isCritical?: boolean;
}

type ConfirmState = 'pending' | 'confirmed' | 'cancelled' | 'undo_available' | 'completed';

export function QuickConfirm({
  title,
  description,
  code,
  onConfirm,
  onCancel,
  onUndo,
  timeoutSeconds = 30,
  undoWindowSeconds = 10,
  isCritical = false,
}: QuickConfirmProps) {
  const [state, setState] = useState<ConfirmState>('pending');
  const [timeLeft, setTimeLeft] = useState(timeoutSeconds);
  const [undoTimeLeft, setUndoTimeLeft] = useState(undoWindowSeconds);
  const [loading, setLoading] = useState(false);

  // Countdown for pending state
  useEffect(() => {
    if (state !== 'pending') return;

    const interval = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setState('cancelled');
          onCancel();
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [state, onCancel]);

  // Countdown for undo window
  useEffect(() => {
    if (state !== 'undo_available') return;

    const interval = setInterval(() => {
      setUndoTimeLeft((prev) => {
        if (prev <= 1) {
          setState('completed');
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(interval);
  }, [state]);

  const handleConfirm = useCallback(async () => {
    setLoading(true);
    try {
      await onConfirm();
      if (onUndo) {
        setState('undo_available');
        setUndoTimeLeft(undoWindowSeconds);
      } else {
        setState('completed');
      }
    } catch (err) {
      console.error('Confirm failed:', err);
    } finally {
      setLoading(false);
    }
  }, [onConfirm, onUndo, undoWindowSeconds]);

  const handleUndo = useCallback(async () => {
    if (!onUndo) return;
    setLoading(true);
    try {
      await onUndo();
      setState('cancelled');
    } catch (err) {
      console.error('Undo failed:', err);
    } finally {
      setLoading(false);
    }
  }, [onUndo]);

  const handleCancel = useCallback(() => {
    setState('cancelled');
    onCancel();
  }, [onCancel]);

  if (state === 'completed' || state === 'cancelled') {
    return null;
  }

  return (
    <Card className={cn(
      "border-2 transition-colors",
      isCritical ? "border-destructive/50 bg-destructive/5" : "border-primary/50 bg-primary/5"
    )}>
      <CardContent className="p-4 space-y-4">
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-2">
            {isCritical ? (
              <AlertTriangle className="h-5 w-5 text-destructive" />
            ) : (
              <Zap className="h-5 w-5 text-primary" />
            )}
            <div>
              <h4 className="font-semibold">{title}</h4>
              {description && (
                <p className="text-sm text-muted-foreground">{description}</p>
              )}
            </div>
          </div>
          {isCritical && (
            <Badge variant="destructive">Critical Change</Badge>
          )}
        </div>

        {/* Code preview */}
        {code && (
          <pre className="p-3 rounded-lg bg-muted text-xs font-mono overflow-x-auto max-h-32">
            {code.slice(0, 500)}{code.length > 500 ? '...' : ''}
          </pre>
        )}

        {/* Pending state */}
        {state === 'pending' && (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-muted-foreground flex items-center gap-1">
                <Clock className="h-4 w-4" />
                Auto-cancel in {timeLeft}s
              </span>
              <span className="text-muted-foreground">
                {Math.round((timeLeft / timeoutSeconds) * 100)}%
              </span>
            </div>
            <Progress value={(timeLeft / timeoutSeconds) * 100} className="h-1" />

            <div className="flex gap-2">
              <Button
                onClick={handleCancel}
                variant="outline"
                className="flex-1"
                disabled={loading}
              >
                <X className="h-4 w-4 mr-2" />
                Cancel
              </Button>
              <Button
                onClick={handleConfirm}
                className={cn("flex-1", isCritical ? "bg-destructive hover:bg-destructive/90" : "")}
                disabled={loading}
              >
                {loading ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Check className="h-4 w-4 mr-2" />
                )}
                {isCritical ? 'Confirm Critical Change' : 'Deploy'}
              </Button>
            </div>
          </div>
        )}

        {/* Undo available state */}
        {state === 'undo_available' && (
          <div className="space-y-3">
            <div className="p-3 rounded-lg bg-green-500/10 border border-green-500/20">
              <div className="flex items-center gap-2 text-green-500 mb-1">
                <Check className="h-4 w-4" />
                <span className="font-medium">Deployed successfully!</span>
              </div>
              <p className="text-sm text-muted-foreground">
                Undo available for {undoTimeLeft} seconds
              </p>
            </div>

            <Progress value={(undoTimeLeft / undoWindowSeconds) * 100} className="h-1" />

            <Button
              onClick={handleUndo}
              variant="outline"
              className="w-full"
              disabled={loading}
            >
              {loading ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Undo2 className="h-4 w-4 mr-2" />
              )}
              Undo Change
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
