import { useState } from 'react';
import { 
  Download, Upload, Package, Check, AlertTriangle, 
  Loader2, FileArchive, Database, FileCode, History
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Progress } from '@/components/ui/progress';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { supabase } from '@/integrations/supabase/client';
import { useToast } from '@/hooks/use-toast';

interface SitePackage {
  version: string;
  exportedAt: string;
  files: Array<{ path: string; content: string; type: string }>;
  versions: Array<{ name: string; number: number; html: string; css: string; js: string }>;
  components: Array<{ path: string; name: string; type: string }>;
  settings: Record<string, unknown>;
}

export function SiteBackupRestore() {
  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);
  const [progress, setProgress] = useState(0);
  const [importDialogOpen, setImportDialogOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const { toast } = useToast();

  const exportSite = async () => {
    setExporting(true);
    setProgress(0);

    try {
      // Step 1: Fetch all project files
      setProgress(10);
      const { data: files } = await supabase
        .from('project_files')
        .select('file_path, content, file_type')
        .eq('is_directory', false);

      // Step 2: Fetch project versions
      setProgress(30);
      const { data: versions } = await supabase
        .from('project_versions')
        .select('version_name, version_number, html_content, css_content, js_content')
        .order('version_number', { ascending: false })
        .limit(50);

      // Step 3: Fetch site components
      setProgress(50);
      const { data: components } = await supabase
        .from('site_components')
        .select('component_path, component_name, component_type, dependencies, is_critical');

      // Step 4: Fetch control room changes (for audit trail)
      setProgress(70);
      const { data: changes } = await supabase
        .from('control_room_changes')
        .select('component_path, change_type, status, created_at, grok_prompt')
        .order('created_at', { ascending: false })
        .limit(100);

      // Step 5: Build the package
      setProgress(90);
      const sitePackage: SitePackage = {
        version: '1.0.0',
        exportedAt: new Date().toISOString(),
        files: (files || []).map(f => ({
          path: f.file_path,
          content: f.content || '',
          type: f.file_type,
        })),
        versions: (versions || []).map(v => ({
          name: v.version_name,
          number: v.version_number,
          html: v.html_content || '',
          css: v.css_content || '',
          js: v.js_content || '',
        })),
        components: (components || []).map(c => ({
          path: c.component_path,
          name: c.component_name,
          type: c.component_type,
        })),
        settings: {
          auditTrail: changes || [],
        },
      };

      // Step 6: Download as JSON
      const blob = new Blob([JSON.stringify(sitePackage, null, 2)], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `site-backup-${new Date().toISOString().split('T')[0]}.json`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);

      setProgress(100);
      toast({
        title: 'Export Complete',
        description: `Exported ${sitePackage.files.length} files, ${sitePackage.versions.length} versions`,
      });
    } catch (err) {
      toast({
        title: 'Export Failed',
        description: err instanceof Error ? err.message : 'Failed to export site',
        variant: 'destructive',
      });
    } finally {
      setExporting(false);
      setProgress(0);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && file.type === 'application/json') {
      setSelectedFile(file);
    } else {
      toast({
        title: 'Invalid File',
        description: 'Please select a valid JSON backup file',
        variant: 'destructive',
      });
    }
  };

  const importSite = async () => {
    if (!selectedFile) return;

    setImporting(true);
    setProgress(0);

    try {
      // Read the file
      const content = await selectedFile.text();
      const sitePackage: SitePackage = JSON.parse(content);

      // Validate package structure
      if (!sitePackage.version || !sitePackage.files) {
        throw new Error('Invalid backup file format');
      }

      setProgress(10);

      // Step 1: Get current user
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      // Step 2: Import files - we'll update existing or skip if not found
      setProgress(30);
      for (let i = 0; i < sitePackage.files.length; i++) {
        const file = sitePackage.files[i];
        // Check if file exists first
        const { data: existing } = await supabase
          .from('project_files')
          .select('id')
          .eq('file_path', file.path)
          .single();

        if (existing) {
          await supabase.from('project_files')
            .update({
              content: file.content,
              file_type: file.type,
              size_bytes: file.content.length,
              updated_at: new Date().toISOString(),
            })
            .eq('id', existing.id);
        }
        setProgress(30 + (i / sitePackage.files.length) * 30);
      }

      // Step 3: Import components - update existing only
      setProgress(60);
      for (const component of sitePackage.components) {
        const { data: existingComp } = await supabase
          .from('site_components')
          .select('id')
          .eq('component_path', component.path)
          .single();

        if (existingComp) {
          await supabase.from('site_components').update({
            component_name: component.name,
            component_type: component.type,
            updated_at: new Date().toISOString(),
          }).eq('id', existingComp.id);
        }
      }

      setProgress(80);

      // Step 4: Log the import
      await supabase.from('control_room_changes').insert({
        admin_id: user.id,
        component_path: 'site-import',
        change_type: 'import',
        status: 'deployed',
        grok_reasoning: `Imported backup from ${sitePackage.exportedAt}`,
        deployed_at: new Date().toISOString(),
      });

      setProgress(100);
      toast({
        title: 'Import Complete',
        description: `Imported ${sitePackage.files.length} files and ${sitePackage.components.length} components`,
      });

      setImportDialogOpen(false);
      setSelectedFile(null);
    } catch (err) {
      toast({
        title: 'Import Failed',
        description: err instanceof Error ? err.message : 'Failed to import site',
        variant: 'destructive',
      });
    } finally {
      setImporting(false);
      setProgress(0);
    }
  };

  return (
    <Card className="border-zinc-800 bg-zinc-900/50">
      <CardHeader>
        <CardTitle className="flex items-center gap-2 text-zinc-100">
          <FileArchive className="h-5 w-5 text-blue-500" />
          Site Backup & Restore
        </CardTitle>
        <CardDescription className="text-zinc-500">
          Export your entire site or restore from a previous backup
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Export Section */}
        <div className="p-4 rounded-lg bg-zinc-800/50 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-green-500/10">
                <Download className="h-5 w-5 text-green-500" />
              </div>
              <div>
                <p className="font-medium text-zinc-200">Export Site Package</p>
                <p className="text-sm text-zinc-500">
                  Download all files, versions, and settings
                </p>
              </div>
            </div>
            <Button
              onClick={exportSite}
              disabled={exporting}
              className="bg-green-600 hover:bg-green-700"
            >
              {exporting ? (
                <Loader2 className="h-4 w-4 mr-2 animate-spin" />
              ) : (
                <Package className="h-4 w-4 mr-2" />
              )}
              {exporting ? 'Exporting...' : 'Export'}
            </Button>
          </div>
          {exporting && (
            <div className="space-y-1">
              <Progress value={progress} className="h-2" />
              <p className="text-xs text-zinc-500 text-right">{progress}%</p>
            </div>
          )}
        </div>

        {/* What's Included */}
        <div className="grid grid-cols-2 gap-2">
          <div className="flex items-center gap-2 p-2 rounded bg-zinc-800/30 text-sm text-zinc-400">
            <FileCode className="h-4 w-4" />
            <span>Project Files</span>
          </div>
          <div className="flex items-center gap-2 p-2 rounded bg-zinc-800/30 text-sm text-zinc-400">
            <History className="h-4 w-4" />
            <span>Version History</span>
          </div>
          <div className="flex items-center gap-2 p-2 rounded bg-zinc-800/30 text-sm text-zinc-400">
            <Database className="h-4 w-4" />
            <span>Components</span>
          </div>
          <div className="flex items-center gap-2 p-2 rounded bg-zinc-800/30 text-sm text-zinc-400">
            <Check className="h-4 w-4" />
            <span>Audit Trail</span>
          </div>
        </div>

        {/* Import Section */}
        <div className="p-4 rounded-lg bg-zinc-800/50 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="p-2 rounded-lg bg-blue-500/10">
                <Upload className="h-5 w-5 text-blue-500" />
              </div>
              <div>
                <p className="font-medium text-zinc-200">Restore from Backup</p>
                <p className="text-sm text-zinc-500">
                  Import a previously exported site package
                </p>
              </div>
            </div>
            <Dialog open={importDialogOpen} onOpenChange={setImportDialogOpen}>
              <DialogTrigger asChild>
                <Button variant="outline" className="border-zinc-700 hover:bg-zinc-800">
                  <Upload className="h-4 w-4 mr-2" />
                  Import
                </Button>
              </DialogTrigger>
              <DialogContent className="bg-zinc-900 border-zinc-800">
                <DialogHeader>
                  <DialogTitle className="text-zinc-100">Import Site Backup</DialogTitle>
                  <DialogDescription className="text-zinc-400">
                    This will merge the backup with your current site
                  </DialogDescription>
                </DialogHeader>

                <div className="space-y-4 py-4">
                  <div className="p-4 rounded-lg bg-yellow-500/10 border border-yellow-500/30">
                    <div className="flex items-center gap-2 text-yellow-400 mb-2">
                      <AlertTriangle className="h-4 w-4" />
                      <span className="font-medium">Warning</span>
                    </div>
                    <p className="text-xs text-zinc-400">
                      Importing will overwrite existing files with matching paths.
                      Consider exporting a backup first.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <Label className="text-zinc-300">Select Backup File</Label>
                    <Input
                      type="file"
                      accept=".json"
                      onChange={handleFileSelect}
                      className="bg-zinc-800 border-zinc-700 text-zinc-100 file:bg-zinc-700 file:text-zinc-100 file:border-0"
                    />
                    {selectedFile && (
                      <div className="flex items-center gap-2 text-sm text-green-400">
                        <Check className="h-4 w-4" />
                        <span>{selectedFile.name}</span>
                        <Badge variant="secondary">{(selectedFile.size / 1024).toFixed(1)} KB</Badge>
                      </div>
                    )}
                  </div>

                  {importing && (
                    <div className="space-y-1">
                      <Progress value={progress} className="h-2" />
                      <p className="text-xs text-zinc-500 text-right">{progress}%</p>
                    </div>
                  )}
                </div>

                <DialogFooter>
                  <Button 
                    variant="outline" 
                    onClick={() => setImportDialogOpen(false)}
                    className="border-zinc-700"
                    disabled={importing}
                  >
                    Cancel
                  </Button>
                  <Button
                    onClick={importSite}
                    disabled={!selectedFile || importing}
                    className="bg-blue-600 hover:bg-blue-700"
                  >
                    {importing ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <Upload className="h-4 w-4 mr-2" />
                    )}
                    {importing ? 'Importing...' : 'Start Import'}
                  </Button>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
