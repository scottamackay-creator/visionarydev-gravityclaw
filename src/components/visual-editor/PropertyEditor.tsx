import { useState } from 'react';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Slider } from '@/components/ui/slider';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { Button } from '@/components/ui/button';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  Type,
  Palette,
  Box,
  Sparkles,
  AlignLeft,
  AlignCenter,
  AlignRight,
  AlignJustify,
  Bold,
  Italic,
  Underline,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import type { CanvasElement } from './CanvasEditor';

interface PropertyEditorProps {
  element: CanvasElement;
  onUpdate: (updates: Partial<CanvasElement>) => void;
}

const FONT_FAMILIES = [
  'Inter',
  'Arial',
  'Helvetica',
  'Georgia',
  'Times New Roman',
  'Courier New',
  'Verdana',
];

const FONT_SIZES = ['12', '14', '16', '18', '20', '24', '28', '32', '36', '48', '64'];

export function PropertyEditor({ element, onUpdate }: PropertyEditorProps) {
  const [aiPrompt, setAiPrompt] = useState('');

  const updateStyle = (key: string, value: string) => {
    onUpdate({
      styles: { ...element.styles, [key]: value },
    });
  };

  const handleAiEnhance = () => {
    if (!aiPrompt.trim()) return;
    // In a real implementation, this would call an AI service
    console.log('AI enhance:', aiPrompt);
    setAiPrompt('');
  };

  return (
    <div className="h-full flex flex-col">
      <div className="p-3 border-b border-border">
        <h3 className="font-medium text-sm">Properties</h3>
        <p className="text-xs text-muted-foreground mt-0.5 capitalize">{element.type}</p>
      </div>

      <Tabs defaultValue="style" className="flex-1 flex flex-col">
        <TabsList className="grid grid-cols-4 mx-3 mt-2">
          <TabsTrigger value="style" className="text-xs px-2">
            <Palette className="w-3 h-3" />
          </TabsTrigger>
          <TabsTrigger value="typography" className="text-xs px-2">
            <Type className="w-3 h-3" />
          </TabsTrigger>
          <TabsTrigger value="layout" className="text-xs px-2">
            <Box className="w-3 h-3" />
          </TabsTrigger>
          <TabsTrigger value="ai" className="text-xs px-2">
            <Sparkles className="w-3 h-3" />
          </TabsTrigger>
        </TabsList>

        <ScrollArea className="flex-1">
          <TabsContent value="style" className="p-3 space-y-4 mt-0">
            {/* Content */}
            <div className="space-y-2">
              <Label className="text-xs">Content</Label>
              <Input
                value={element.content}
                onChange={(e) => onUpdate({ content: e.target.value })}
                className="h-8 text-sm"
              />
            </div>

            {/* Background Color */}
            <div className="space-y-2">
              <Label className="text-xs">Background</Label>
              <div className="flex gap-2">
                <Input
                  type="color"
                  value={element.styles.backgroundColor || '#ffffff'}
                  onChange={(e) => updateStyle('backgroundColor', e.target.value)}
                  className="w-10 h-8 p-1 cursor-pointer"
                />
                <Input
                  value={element.styles.backgroundColor || ''}
                  onChange={(e) => updateStyle('backgroundColor', e.target.value)}
                  placeholder="#ffffff"
                  className="flex-1 h-8 text-sm"
                />
              </div>
            </div>

            {/* Text Color */}
            <div className="space-y-2">
              <Label className="text-xs">Text Color</Label>
              <div className="flex gap-2">
                <Input
                  type="color"
                  value={element.styles.color || '#000000'}
                  onChange={(e) => updateStyle('color', e.target.value)}
                  className="w-10 h-8 p-1 cursor-pointer"
                />
                <Input
                  value={element.styles.color || ''}
                  onChange={(e) => updateStyle('color', e.target.value)}
                  placeholder="#000000"
                  className="flex-1 h-8 text-sm"
                />
              </div>
            </div>

            {/* Border */}
            <div className="space-y-2">
              <Label className="text-xs">Border Radius</Label>
              <div className="flex gap-2 items-center">
                <Slider
                  value={[parseInt(element.styles.borderRadius || '0')]}
                  onValueChange={([v]) => updateStyle('borderRadius', `${v}px`)}
                  max={32}
                  step={1}
                  className="flex-1"
                />
                <span className="text-xs w-8">{parseInt(element.styles.borderRadius || '0')}px</span>
              </div>
            </div>

            {/* Opacity */}
            <div className="space-y-2">
              <Label className="text-xs">Opacity</Label>
              <div className="flex gap-2 items-center">
                <Slider
                  value={[parseFloat(element.styles.opacity || '1') * 100]}
                  onValueChange={([v]) => updateStyle('opacity', String(v / 100))}
                  max={100}
                  step={1}
                  className="flex-1"
                />
                <span className="text-xs w-8">{Math.round(parseFloat(element.styles.opacity || '1') * 100)}%</span>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="typography" className="p-3 space-y-4 mt-0">
            {/* Font Family */}
            <div className="space-y-2">
              <Label className="text-xs">Font Family</Label>
              <Select
                value={element.styles.fontFamily || 'Inter'}
                onValueChange={(v) => updateStyle('fontFamily', v)}
              >
                <SelectTrigger className="h-8 text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-popover">
                  {FONT_FAMILIES.map(font => (
                    <SelectItem key={font} value={font} style={{ fontFamily: font }}>
                      {font}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Font Size */}
            <div className="space-y-2">
              <Label className="text-xs">Font Size</Label>
              <Select
                value={element.styles.fontSize?.replace('px', '') || '16'}
                onValueChange={(v) => updateStyle('fontSize', `${v}px`)}
              >
                <SelectTrigger className="h-8 text-sm">
                  <SelectValue />
                </SelectTrigger>
                <SelectContent className="bg-popover">
                  {FONT_SIZES.map(size => (
                    <SelectItem key={size} value={size}>
                      {size}px
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Font Style */}
            <div className="space-y-2">
              <Label className="text-xs">Style</Label>
              <div className="flex gap-1">
                <Button
                  variant={element.styles.fontWeight === 'bold' ? 'secondary' : 'outline'}
                  size="icon"
                  onClick={() => updateStyle('fontWeight', element.styles.fontWeight === 'bold' ? 'normal' : 'bold')}
                  className="h-8 w-8"
                >
                  <Bold className="w-3.5 h-3.5" />
                </Button>
                <Button
                  variant={element.styles.fontStyle === 'italic' ? 'secondary' : 'outline'}
                  size="icon"
                  onClick={() => updateStyle('fontStyle', element.styles.fontStyle === 'italic' ? 'normal' : 'italic')}
                  className="h-8 w-8"
                >
                  <Italic className="w-3.5 h-3.5" />
                </Button>
                <Button
                  variant={element.styles.textDecoration === 'underline' ? 'secondary' : 'outline'}
                  size="icon"
                  onClick={() => updateStyle('textDecoration', element.styles.textDecoration === 'underline' ? 'none' : 'underline')}
                  className="h-8 w-8"
                >
                  <Underline className="w-3.5 h-3.5" />
                </Button>
              </div>
            </div>

            {/* Text Align */}
            <div className="space-y-2">
              <Label className="text-xs">Alignment</Label>
              <div className="flex gap-1">
                {[
                  { value: 'left', icon: AlignLeft },
                  { value: 'center', icon: AlignCenter },
                  { value: 'right', icon: AlignRight },
                  { value: 'justify', icon: AlignJustify },
                ].map(({ value, icon: Icon }) => (
                  <Button
                    key={value}
                    variant={element.styles.textAlign === value ? 'secondary' : 'outline'}
                    size="icon"
                    onClick={() => updateStyle('textAlign', value)}
                    className="h-8 w-8"
                  >
                    <Icon className="w-3.5 h-3.5" />
                  </Button>
                ))}
              </div>
            </div>

            {/* Line Height */}
            <div className="space-y-2">
              <Label className="text-xs">Line Height</Label>
              <div className="flex gap-2 items-center">
                <Slider
                  value={[parseFloat(element.styles.lineHeight || '1.5') * 10]}
                  onValueChange={([v]) => updateStyle('lineHeight', String(v / 10))}
                  min={10}
                  max={30}
                  step={1}
                  className="flex-1"
                />
                <span className="text-xs w-8">{parseFloat(element.styles.lineHeight || '1.5').toFixed(1)}</span>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="layout" className="p-3 space-y-4 mt-0">
            {/* Size */}
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label className="text-xs">Width</Label>
                <Input
                  type="number"
                  value={element.size.width}
                  onChange={(e) => onUpdate({ size: { ...element.size, width: parseInt(e.target.value) || 100 } })}
                  className="h-8 text-sm"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Height</Label>
                <Input
                  type="number"
                  value={element.size.height}
                  onChange={(e) => onUpdate({ size: { ...element.size, height: parseInt(e.target.value) || 50 } })}
                  className="h-8 text-sm"
                />
              </div>
            </div>

            {/* Position */}
            <div className="grid grid-cols-2 gap-2">
              <div className="space-y-1">
                <Label className="text-xs">X Position</Label>
                <Input
                  type="number"
                  value={element.position.x}
                  onChange={(e) => onUpdate({ position: { ...element.position, x: parseInt(e.target.value) || 0 } })}
                  className="h-8 text-sm"
                />
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Y Position</Label>
                <Input
                  type="number"
                  value={element.position.y}
                  onChange={(e) => onUpdate({ position: { ...element.position, y: parseInt(e.target.value) || 0 } })}
                  className="h-8 text-sm"
                />
              </div>
            </div>

            {/* Padding */}
            <div className="space-y-2">
              <Label className="text-xs">Padding</Label>
              <div className="flex gap-2 items-center">
                <Slider
                  value={[parseInt(element.styles.padding || '0')]}
                  onValueChange={([v]) => updateStyle('padding', `${v}px`)}
                  max={48}
                  step={4}
                  className="flex-1"
                />
                <span className="text-xs w-8">{parseInt(element.styles.padding || '0')}px</span>
              </div>
            </div>

            {/* Margin */}
            <div className="space-y-2">
              <Label className="text-xs">Margin</Label>
              <div className="flex gap-2 items-center">
                <Slider
                  value={[parseInt(element.styles.margin || '0')]}
                  onValueChange={([v]) => updateStyle('margin', `${v}px`)}
                  max={48}
                  step={4}
                  className="flex-1"
                />
                <span className="text-xs w-8">{parseInt(element.styles.margin || '0')}px</span>
              </div>
            </div>
          </TabsContent>

          <TabsContent value="ai" className="p-3 space-y-4 mt-0">
            <div className="space-y-2">
              <Label className="text-xs">AI Enhancement</Label>
              <p className="text-xs text-muted-foreground">
                Describe how you want to modify this element
              </p>
              <textarea
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                placeholder="e.g., Make this button more eye-catching with a gradient background"
                className="w-full h-24 p-2 text-sm border border-border rounded-md resize-none focus:outline-none focus:ring-2 focus:ring-ring bg-background"
              />
              <Button
                onClick={handleAiEnhance}
                disabled={!aiPrompt.trim()}
                className="w-full gap-2"
              >
                <Sparkles className="w-4 h-4" />
                Enhance with AI
              </Button>
            </div>

            <div className="space-y-2">
              <Label className="text-xs">Quick Enhancements</Label>
              <div className="grid grid-cols-2 gap-2">
                {[
                  'Make bolder',
                  'Add shadow',
                  'Round corners',
                  'Add gradient',
                  'Increase contrast',
                  'Make subtle',
                ].map(preset => (
                  <Button
                    key={preset}
                    variant="outline"
                    size="sm"
                    className="text-xs"
                    onClick={() => {
                      // Quick preset actions
                      if (preset === 'Add shadow') {
                        updateStyle('boxShadow', '0 4px 12px rgba(0,0,0,0.15)');
                      } else if (preset === 'Round corners') {
                        updateStyle('borderRadius', '12px');
                      } else if (preset === 'Make bolder') {
                        updateStyle('fontWeight', 'bold');
                      }
                    }}
                  >
                    {preset}
                  </Button>
                ))}
              </div>
            </div>
          </TabsContent>
        </ScrollArea>
      </Tabs>
    </div>
  );
}
