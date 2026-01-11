import { useState } from 'react';
import { Play, Pause, RotateCcw, Rocket, Shield, CheckCircle, XCircle, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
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
import { cn } from '@/lib/utils';
import { ValidationResult } from '@/hooks/useChangeValidation';

interface DeploymentControlsProps {
  hasChanges: boolean;
  validationResult: ValidationResult | null;
  isValidating: boolean;
  componentName: string | null;
  isCritical: boolean;
  onValidate: () => void;
  onStage: () => void;
  onDeploy: () => void;
  onReset: () => void;
  status: 'idle' | 'validating' | 'staged' | 'deploying' | 'deployed' | 'failed';
}

export function DeploymentControls({
  hasChanges,
  validationResult,
  isValidating,
  componentName,
  isCritical,
  onValidate,
  onStage,
  onDeploy,
  onReset,
  status,
}: DeploymentControlsProps) {
  const canStage = hasChanges && validationResult?.overall === true;
  const canDeploy = status === 'staged';

  const statusConfig = {
    idle: { label: 'Ready', color: 'bg-muted', icon: null },
    validating: { label: 'Validating', color: 'bg-blue-500', icon: Loader2 },
    staged: { label: 'Staged', color: 'bg-amber-500', icon: Pause },
    deploying: { label: 'Deploying', color: 'bg-blue-500', icon: Loader2 },
    deployed: { label: 'Deployed', color: 'bg-green-500', icon: CheckCircle },
    failed: { label: 'Failed', color: 'bg-destructive', icon: XCircle },
  };

  const currentStatus = statusConfig[status];
  const StatusIcon = currentStatus.icon;

  return (
    <Card>
      <CardHeader className="pb-3">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base">Deployment Pipeline</CardTitle>
          <div className="flex items-center gap-2">
            <div className={cn('h-2 w-2 rounded-full', currentStatus.color)} />
            <span className="text-sm text-muted-foreground">{currentStatus.label}</span>
            {StatusIcon && <StatusIcon className={cn('h-4 w-4', status === 'validating' || status === 'deploying' ? 'animate-spin' : '')} />}
          </div>
        </div>
        {componentName && (
          <CardDescription className="flex items-center gap-2">
            <span>Target: {componentName}</span>
            {isCritical && (
              <Badge variant="outline" className="text-amber-500 border-amber-500">
                Critical
              </Badge>
            )}
          </CardDescription>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Pipeline Steps */}
        <div className="flex items-center gap-2">
          {/* Step 1: Validate */}
          <div
            className={cn(
              'flex-1 p-3 rounded-lg border text-center transition-all',
              validationResult?.overall === true
                ? 'border-green-500 bg-green-500/10'
                : validationResult?.overall === false
                ? 'border-destructive bg-destructive/10'
                : 'border-border'
            )}
          >
            <Shield className={cn(
              'h-5 w-5 mx-auto mb-1',
              validationResult?.overall === true
                ? 'text-green-500'
                : validationResult?.overall === false
                ? 'text-destructive'
                : 'text-muted-foreground'
            )} />
            <div className="text-xs font-medium">Validate</div>
          </div>

          <div className="h-px w-4 bg-border" />

          {/* Step 2: Stage */}
          <div
            className={cn(
              'flex-1 p-3 rounded-lg border text-center transition-all',
              status === 'staged' || status === 'deployed'
                ? 'border-amber-500 bg-amber-500/10'
                : 'border-border'
            )}
          >
            <Pause className={cn(
              'h-5 w-5 mx-auto mb-1',
              status === 'staged' || status === 'deployed'
                ? 'text-amber-500'
                : 'text-muted-foreground'
            )} />
            <div className="text-xs font-medium">Stage</div>
          </div>

          <div className="h-px w-4 bg-border" />

          {/* Step 3: Deploy */}
          <div
            className={cn(
              'flex-1 p-3 rounded-lg border text-center transition-all',
              status === 'deployed'
                ? 'border-green-500 bg-green-500/10'
                : 'border-border'
            )}
          >
            <Rocket className={cn(
              'h-5 w-5 mx-auto mb-1',
              status === 'deployed'
                ? 'text-green-500'
                : 'text-muted-foreground'
            )} />
            <div className="text-xs font-medium">Deploy</div>
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex gap-2">
          <Button
            variant="outline"
            size="sm"
            className="flex-1"
            onClick={onValidate}
            disabled={!hasChanges || isValidating}
          >
            {isValidating ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Shield className="h-4 w-4 mr-2" />
            )}
            Validate
          </Button>

          <Button
            variant="outline"
            size="sm"
            className="flex-1"
            onClick={onStage}
            disabled={!canStage}
          >
            <Pause className="h-4 w-4 mr-2" />
            Stage
          </Button>

          {isCritical ? (
            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button
                  variant="default"
                  size="sm"
                  className="flex-1"
                  disabled={!canDeploy}
                >
                  <Rocket className="h-4 w-4 mr-2" />
                  Deploy
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent>
                <AlertDialogHeader>
                  <AlertDialogTitle>Deploy Critical Component?</AlertDialogTitle>
                  <AlertDialogDescription>
                    You are about to deploy changes to <strong>{componentName}</strong>, which is marked as a critical component.
                    This action may affect core functionality. Are you sure you want to proceed?
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction onClick={onDeploy}>
                    Yes, Deploy
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          ) : (
            <Button
              variant="default"
              size="sm"
              className="flex-1"
              onClick={onDeploy}
              disabled={!canDeploy}
            >
              <Rocket className="h-4 w-4 mr-2" />
              Deploy
            </Button>
          )}
        </div>

        {/* Reset Button */}
        <Button
          variant="ghost"
          size="sm"
          className="w-full"
          onClick={onReset}
          disabled={!hasChanges && status === 'idle'}
        >
          <RotateCcw className="h-4 w-4 mr-2" />
          Reset Changes
        </Button>
      </CardContent>
    </Card>
  );
}
