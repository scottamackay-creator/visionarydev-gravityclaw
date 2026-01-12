import { useState, useEffect } from 'react';
import { Book, Search, RefreshCw, FileCode, Loader2, Sparkles, Clock } from 'lucide-react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { formatDistanceToNow } from 'date-fns';

interface DocEntry {
  id: string;
  doc_type: string;
  title: string;
  description: string | null;
  content: string | null;
  related_path: string | null;
  auto_generated: boolean;
  last_analyzed_at: string | null;
  updated_at: string;
}

export function LivingDocs() {
  const [docs, setDocs] = useState<DocEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [generating, setGenerating] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedDoc, setSelectedDoc] = useState<DocEntry | null>(null);

  const fetchDocs = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('living_docs')
        .select('*')
        .order('updated_at', { ascending: false });

      if (error) throw error;
      setDocs(data || []);
    } catch (err) {
      console.error('Failed to fetch docs:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchDocs();
  }, []);

  const generateDocs = async () => {
    setGenerating(true);
    try {
      // Fetch all components
      const { data: components } = await supabase
        .from('site_components')
        .select('*');

      if (!components || components.length === 0) {
        toast.info('No components to document');
        return;
      }

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Not authenticated');

      // Generate docs for each component
      for (const component of components) {
        // Check if doc already exists
        const { data: existing } = await supabase
          .from('living_docs')
          .select('id')
          .eq('related_path', component.component_path)
          .maybeSingle();

        const docData = {
          doc_type: 'component',
          title: component.component_name,
          description: `${component.component_type} component${component.is_critical ? ' (Critical)' : ''}`,
          content: `# ${component.component_name}\n\n**Path:** \`${component.component_path}\`\n\n**Type:** ${component.component_type}\n\n**Critical:** ${component.is_critical ? 'Yes' : 'No'}\n\n${component.dependencies?.length ? `**Dependencies:**\n${component.dependencies.map((d: string) => `- ${d}`).join('\n')}` : ''}`,
          related_path: component.component_path,
          auto_generated: true,
          last_analyzed_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };

        if (existing) {
          await supabase.from('living_docs').update(docData).eq('id', existing.id);
        } else {
          await supabase.from('living_docs').insert(docData);
        }
      }

      toast.success('Documentation generated!', {
        description: `Documented ${components.length} components`,
      });

      fetchDocs();
    } catch (err) {
      toast.error('Generation failed', { description: String(err) });
    } finally {
      setGenerating(false);
    }
  };

  const filteredDocs = docs.filter(
    (doc) =>
      doc.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      doc.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      doc.related_path?.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const docTypes = [...new Set(docs.map((d) => d.doc_type))];

  const getTypeIcon = (type: string) => {
    switch (type) {
      case 'component':
        return <FileCode className="h-4 w-4" />;
      case 'function':
        return <Sparkles className="h-4 w-4" />;
      default:
        return <Book className="h-4 w-4" />;
    }
  };

  return (
    <Card className="border-border bg-card h-full">
      <CardHeader>
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Book className="h-5 w-5 text-primary" />
            <CardTitle>Living Documentation</CardTitle>
          </div>
          <Button onClick={generateDocs} disabled={generating} size="sm">
            {generating ? (
              <Loader2 className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Sparkles className="h-4 w-4 mr-2" />
            )}
            {generating ? 'Generating...' : 'Generate Docs'}
          </Button>
        </div>
        <CardDescription>
          Auto-generated documentation that stays in sync with your code
        </CardDescription>
      </CardHeader>

      <CardContent className="space-y-4">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search documentation..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-primary" />
          </div>
        ) : docs.length === 0 ? (
          <div className="text-center py-12 text-muted-foreground">
            <Book className="h-12 w-12 mx-auto mb-4 opacity-50" />
            <p>No documentation yet</p>
            <p className="text-sm">Click "Generate Docs" to auto-document your components</p>
          </div>
        ) : (
          <div className="grid md:grid-cols-3 gap-4 h-[500px]">
            {/* Doc List */}
            <div className="md:col-span-1">
              <Tabs defaultValue={docTypes[0] || 'all'}>
                <TabsList className="w-full">
                  {docTypes.slice(0, 3).map((type) => (
                    <TabsTrigger key={type} value={type} className="flex-1 text-xs">
                      {type}
                    </TabsTrigger>
                  ))}
                </TabsList>

                {docTypes.map((type) => (
                  <TabsContent key={type} value={type}>
                    <ScrollArea className="h-[440px] pr-2">
                      <div className="space-y-2">
                        {filteredDocs
                          .filter((d) => d.doc_type === type)
                          .map((doc) => (
                            <div
                              key={doc.id}
                              onClick={() => setSelectedDoc(doc)}
                              className={`p-3 rounded-lg cursor-pointer transition-colors ${
                                selectedDoc?.id === doc.id
                                  ? 'bg-primary/10 border border-primary/30'
                                  : 'bg-muted/50 hover:bg-muted'
                              }`}
                            >
                              <div className="flex items-center gap-2 mb-1">
                                {getTypeIcon(doc.doc_type)}
                                <span className="font-medium text-sm truncate">
                                  {doc.title}
                                </span>
                              </div>
                              {doc.description && (
                                <p className="text-xs text-muted-foreground truncate">
                                  {doc.description}
                                </p>
                              )}
                            </div>
                          ))}
                      </div>
                    </ScrollArea>
                  </TabsContent>
                ))}
              </Tabs>
            </div>

            {/* Doc Content */}
            <div className="md:col-span-2">
              <ScrollArea className="h-[500px] pr-4">
                {selectedDoc ? (
                  <div className="space-y-4">
                    <div className="flex items-start justify-between">
                      <div>
                        <h3 className="text-xl font-bold">{selectedDoc.title}</h3>
                        {selectedDoc.description && (
                          <p className="text-muted-foreground">{selectedDoc.description}</p>
                        )}
                      </div>
                      <div className="flex items-center gap-2">
                        <Badge variant="outline">{selectedDoc.doc_type}</Badge>
                        {selectedDoc.auto_generated && (
                          <Badge variant="secondary" className="gap-1">
                            <Sparkles className="h-3 w-3" />
                            Auto
                          </Badge>
                        )}
                      </div>
                    </div>

                    {selectedDoc.related_path && (
                      <div className="text-sm">
                        <span className="text-muted-foreground">Path: </span>
                        <code className="px-1 py-0.5 bg-muted rounded text-xs">
                          {selectedDoc.related_path}
                        </code>
                      </div>
                    )}

                    <div className="flex items-center gap-4 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        Updated {formatDistanceToNow(new Date(selectedDoc.updated_at), { addSuffix: true })}
                      </span>
                      {selectedDoc.last_analyzed_at && (
                        <span>
                          Analyzed {formatDistanceToNow(new Date(selectedDoc.last_analyzed_at), { addSuffix: true })}
                        </span>
                      )}
                    </div>

                    {selectedDoc.content && (
                      <div className="prose prose-sm dark:prose-invert max-w-none">
                        <pre className="p-4 rounded-lg bg-muted text-sm whitespace-pre-wrap">
                          {selectedDoc.content}
                        </pre>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="h-full flex items-center justify-center text-muted-foreground">
                    <div className="text-center">
                      <Book className="h-12 w-12 mx-auto mb-4 opacity-50" />
                      <p>Select a document to view</p>
                    </div>
                  </div>
                )}
              </ScrollArea>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
