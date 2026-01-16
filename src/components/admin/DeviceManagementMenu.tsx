import React, { useState } from 'react';
import { MoreHorizontal, Pencil, EyeOff, Eye, Trash2, ShieldCheck, ShieldOff } from 'lucide-react';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';

interface DeviceManagementMenuProps {
  deviceId: string;
  deviceName: string | null;
  customName: string | null;
  isHidden: boolean;
  isTrusted: boolean;
  isCurrent: boolean;
  onRename: (name: string) => void;
  onHide: (hide: boolean) => void;
  onRemove: () => void;
  onTrust: (trust: boolean) => void;
}

export function DeviceManagementMenu({
  deviceId,
  deviceName,
  customName,
  isHidden,
  isTrusted,
  isCurrent,
  onRename,
  onHide,
  onRemove,
  onTrust,
}: DeviceManagementMenuProps) {
  const [renameOpen, setRenameOpen] = useState(false);
  const [removeOpen, setRemoveOpen] = useState(false);
  const [newName, setNewName] = useState(customName || '');

  const displayName = customName || deviceName || 'Unknown Device';

  const handleRename = () => {
    if (newName.trim()) {
      onRename(newName.trim());
      setRenameOpen(false);
    }
  };

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <Button variant="ghost" size="icon" className="h-6 w-6">
            <MoreHorizontal className="h-4 w-4" />
          </Button>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end" className="w-48">
          <DropdownMenuItem onClick={() => {
            setNewName(customName || '');
            setRenameOpen(true);
          }}>
            <Pencil className="h-4 w-4 mr-2" />
            Rename Device
          </DropdownMenuItem>
          
          <DropdownMenuItem onClick={() => onTrust(!isTrusted)}>
            {isTrusted ? (
              <>
                <ShieldOff className="h-4 w-4 mr-2" />
                Remove Trust
              </>
            ) : (
              <>
                <ShieldCheck className="h-4 w-4 mr-2" />
                Mark as Trusted
              </>
            )}
          </DropdownMenuItem>

          <DropdownMenuItem onClick={() => onHide(!isHidden)}>
            {isHidden ? (
              <>
                <Eye className="h-4 w-4 mr-2" />
                Show Device
              </>
            ) : (
              <>
                <EyeOff className="h-4 w-4 mr-2" />
                Hide Device
              </>
            )}
          </DropdownMenuItem>

          <DropdownMenuSeparator />

          <DropdownMenuItem 
            onClick={() => setRemoveOpen(true)}
            className="text-destructive focus:text-destructive"
            disabled={isCurrent}
          >
            <Trash2 className="h-4 w-4 mr-2" />
            {isCurrent ? "Can't Remove Current" : "Remove Device"}
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>

      {/* Rename Dialog */}
      <Dialog open={renameOpen} onOpenChange={setRenameOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Rename Device</DialogTitle>
            <DialogDescription>
              Give this device a custom name for easy identification.
            </DialogDescription>
          </DialogHeader>
          <div className="py-4">
            <Label htmlFor="device-name">Device Name</Label>
            <Input
              id="device-name"
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder={deviceName || 'My Device'}
              className="mt-2"
            />
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRenameOpen(false)}>
              Cancel
            </Button>
            <Button onClick={handleRename}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Remove Confirmation */}
      <AlertDialog open={removeOpen} onOpenChange={setRemoveOpen}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Remove Device</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to remove "{displayName}"? This device will be forgotten but will reappear if you use it again.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction onClick={onRemove} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
              Remove
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
}
