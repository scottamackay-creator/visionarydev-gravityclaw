import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "@/hooks/use-toast";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { 
  Settings, 
  Layout, 
  Plus, 
  Trash2, 
  Edit,
  RefreshCw,
  Save
} from "lucide-react";

interface Template {
  id: string;
  name: string;
  description: string | null;
  category: string;
  difficulty: string | null;
  is_featured: boolean | null;
}

interface SystemSettings {
  maintenanceMode: boolean;
  registrationEnabled: boolean;
  defaultTier: string;
}

export default function SystemSettings() {
  const [templates, setTemplates] = useState<Template[]>([]);
  const [loading, setLoading] = useState(true);
  const [settings, setSettings] = useState<SystemSettings>({
    maintenanceMode: false,
    registrationEnabled: true,
    defaultTier: 'free',
  });
  const [templateDialogOpen, setTemplateDialogOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<Template | null>(null);
  const [templateForm, setTemplateForm] = useState({
    name: '',
    description: '',
    category: '',
    difficulty: 'Beginner',
    is_featured: false,
  });

  const fetchTemplates = async () => {
    setLoading(true);
    const { data, error } = await supabase
      .from("templates")
      .select("*")
      .order("created_at", { ascending: false });

    if (!error && data) {
      setTemplates(data);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchTemplates();
  }, []);

  const handleSaveTemplate = async () => {
    if (!templateForm.name || !templateForm.category) {
      toast({
        title: "Missing required fields",
        description: "Name and category are required",
        variant: "destructive",
      });
      return;
    }

    if (editingTemplate) {
      const { error } = await supabase
        .from("templates")
        .update({
          name: templateForm.name,
          description: templateForm.description || null,
          category: templateForm.category,
          difficulty: templateForm.difficulty,
          is_featured: templateForm.is_featured,
        })
        .eq("id", editingTemplate.id);

      if (error) {
        toast({ title: "Error updating template", description: error.message, variant: "destructive" });
      } else {
        toast({ title: "Template updated successfully" });
        fetchTemplates();
      }
    } else {
      const { error } = await supabase
        .from("templates")
        .insert({
          name: templateForm.name,
          description: templateForm.description || null,
          category: templateForm.category,
          difficulty: templateForm.difficulty,
          is_featured: templateForm.is_featured,
          content: { elements: [] },
        });

      if (error) {
        toast({ title: "Error creating template", description: error.message, variant: "destructive" });
      } else {
        toast({ title: "Template created successfully" });
        fetchTemplates();
      }
    }

    setTemplateDialogOpen(false);
    setEditingTemplate(null);
    setTemplateForm({
      name: '',
      description: '',
      category: '',
      difficulty: 'Beginner',
      is_featured: false,
    });
  };

  const handleEditTemplate = (template: Template) => {
    setEditingTemplate(template);
    setTemplateForm({
      name: template.name,
      description: template.description || '',
      category: template.category,
      difficulty: template.difficulty || 'Beginner',
      is_featured: template.is_featured || false,
    });
    setTemplateDialogOpen(true);
  };

  const handleDeleteTemplate = async (id: string) => {
    const { error } = await supabase
      .from("templates")
      .delete()
      .eq("id", id);

    if (error) {
      toast({ title: "Error deleting template", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Template deleted" });
      setTemplates(templates.filter(t => t.id !== id));
    }
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-background/80 backdrop-blur-md border-b border-border">
        <div className="container mx-auto px-4 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link to="/" className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-primary to-secondary flex items-center justify-center">
                <span className="text-primary-foreground font-bold text-sm">V</span>
              </div>
              <span className="font-bold text-lg text-foreground">VisionaryDev</span>
            </Link>
            <span className="text-muted-foreground">/</span>
            <Link to="/admin" className="text-muted-foreground hover:text-foreground">Admin</Link>
            <span className="text-muted-foreground">/</span>
            <span className="font-medium text-foreground">Settings</span>
          </div>
          
          <Button variant="ghost" asChild>
            <Link to="/admin">← Back to Admin</Link>
          </Button>
        </div>
      </header>

      <main className="container mx-auto px-4 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-foreground flex items-center gap-2">
            <Settings className="w-8 h-8" />
            System Settings
          </h1>
          <p className="text-muted-foreground">
            Configure application settings and manage templates
          </p>
        </div>

        <div className="grid gap-8 xl:grid-cols-3">
          {/* Left Column - Settings */}
          <div className="space-y-6">
            <Card className="border-border/50">
              <CardHeader>
                <CardTitle>Application Settings</CardTitle>
                <CardDescription>
                  Configure global application behavior
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="flex items-center justify-between">
                  <Label htmlFor="maintenance" className="flex flex-col gap-1">
                    <span>Maintenance Mode</span>
                    <span className="text-xs text-muted-foreground font-normal">
                      Temporarily disable public access
                    </span>
                  </Label>
                  <Switch
                    id="maintenance"
                    checked={settings.maintenanceMode}
                    onCheckedChange={(checked) => 
                      setSettings(s => ({ ...s, maintenanceMode: checked }))
                    }
                  />
                </div>
                <div className="flex items-center justify-between">
                  <Label htmlFor="registration" className="flex flex-col gap-1">
                    <span>Registration Enabled</span>
                    <span className="text-xs text-muted-foreground font-normal">
                      Allow new user registrations
                    </span>
                  </Label>
                  <Switch
                    id="registration"
                    checked={settings.registrationEnabled}
                    onCheckedChange={(checked) => 
                      setSettings(s => ({ ...s, registrationEnabled: checked }))
                    }
                  />
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Right Column - Templates */}
          <div className="xl:col-span-2">
            <Card className="border-border/50 overflow-hidden">
              <CardHeader className="flex flex-row items-center justify-between">
                <div>
                  <CardTitle className="flex items-center gap-2">
                    <Layout className="w-5 h-5" />
                    Templates
                  </CardTitle>
                  <CardDescription>
                    Manage project templates available to users
                  </CardDescription>
                </div>
                <Dialog open={templateDialogOpen} onOpenChange={setTemplateDialogOpen}>
                  <DialogTrigger asChild>
                    <Button 
                      className="gap-2"
                      onClick={() => {
                        setEditingTemplate(null);
                        setTemplateForm({
                          name: '',
                          description: '',
                          category: '',
                          difficulty: 'Beginner',
                          is_featured: false,
                        });
                      }}
                    >
                      <Plus className="w-4 h-4" />
                      Add Template
                    </Button>
                  </DialogTrigger>
                  <DialogContent>
                    <DialogHeader>
                      <DialogTitle>
                        {editingTemplate ? 'Edit Template' : 'Add New Template'}
                      </DialogTitle>
                      <DialogDescription>
                        {editingTemplate 
                          ? 'Update the template details below' 
                          : 'Create a new project template'}
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                      <div className="space-y-2">
                        <Label htmlFor="name">Name *</Label>
                        <Input
                          id="name"
                          value={templateForm.name}
                          onChange={(e) => setTemplateForm(f => ({ ...f, name: e.target.value }))}
                          placeholder="Template name"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="category">Category *</Label>
                        <Input
                          id="category"
                          value={templateForm.category}
                          onChange={(e) => setTemplateForm(f => ({ ...f, category: e.target.value }))}
                          placeholder="e.g., Portfolio, Landing Page"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="description">Description</Label>
                        <Textarea
                          id="description"
                          value={templateForm.description}
                          onChange={(e) => setTemplateForm(f => ({ ...f, description: e.target.value }))}
                          placeholder="Brief description of the template"
                        />
                      </div>
                      <div className="space-y-2">
                        <Label htmlFor="difficulty">Difficulty</Label>
                        <Input
                          id="difficulty"
                          value={templateForm.difficulty}
                          onChange={(e) => setTemplateForm(f => ({ ...f, difficulty: e.target.value }))}
                          placeholder="Beginner, Intermediate, Advanced"
                        />
                      </div>
                      <div className="flex items-center gap-2">
                        <Switch
                          id="featured"
                          checked={templateForm.is_featured}
                          onCheckedChange={(checked) => 
                            setTemplateForm(f => ({ ...f, is_featured: checked }))
                          }
                        />
                        <Label htmlFor="featured">Featured template</Label>
                      </div>
                    </div>
                    <DialogFooter>
                      <Button variant="outline" onClick={() => setTemplateDialogOpen(false)}>
                        Cancel
                      </Button>
                      <Button onClick={handleSaveTemplate} className="gap-2">
                        <Save className="w-4 h-4" />
                        {editingTemplate ? 'Update' : 'Create'}
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </CardHeader>
              <CardContent className="overflow-x-auto">
                <div className="rounded-md border overflow-x-auto">
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Name</TableHead>
                        <TableHead>Category</TableHead>
                        <TableHead>Difficulty</TableHead>
                        <TableHead>Featured</TableHead>
                        <TableHead className="w-24">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {loading ? (
                        <TableRow>
                          <TableCell colSpan={5} className="text-center py-8">
                            <RefreshCw className="w-6 h-6 animate-spin mx-auto text-muted-foreground" />
                          </TableCell>
                        </TableRow>
                      ) : templates.length === 0 ? (
                        <TableRow>
                          <TableCell colSpan={5} className="text-center py-8 text-muted-foreground">
                            No templates found
                          </TableCell>
                        </TableRow>
                      ) : (
                        templates.map((template) => (
                          <TableRow key={template.id}>
                            <TableCell className="font-medium">{template.name}</TableCell>
                            <TableCell>{template.category}</TableCell>
                            <TableCell>{template.difficulty}</TableCell>
                            <TableCell>
                              {template.is_featured ? (
                                <span className="text-primary">Yes</span>
                              ) : (
                                <span className="text-muted-foreground">No</span>
                              )}
                            </TableCell>
                            <TableCell>
                              <div className="flex gap-1">
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => handleEditTemplate(template)}
                                >
                                  <Edit className="w-4 h-4" />
                                </Button>
                                <Button
                                  variant="ghost"
                                  size="icon"
                                  onClick={() => handleDeleteTemplate(template.id)}
                                  className="text-destructive hover:text-destructive"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                              </div>
                            </TableCell>
                          </TableRow>
                        ))
                      )}
                    </TableBody>
                  </Table>
                </div>
              </CardContent>
            </Card>
          </div>
        </div>
      </main>
    </div>
  );
}
