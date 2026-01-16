import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface GeneratorRequest {
  action: 'component' | 'page' | 'hook' | 'context' | 'utility' | 'type' | 'form' | 'layout';
  projectId: string;
  specification: string;
  name: string;
  targetPath?: string;
  options?: {
    useTypeScript?: boolean;
    useTailwind?: boolean;
    useShadcn?: boolean;
    includeTests?: boolean;
    includeStories?: boolean;
  };
}

interface GeneratedFile {
  path: string;
  content: string;
  type: string;
}

interface GeneratorResult {
  success: boolean;
  files: GeneratedFile[];
  imports: string[];
  exports: string[];
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      throw new Error("No authorization header");
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    const token = authHeader.replace("Bearer ", "");
    const { data: { user }, error: userError } = await supabase.auth.getUser(token);
    if (userError || !user) {
      throw new Error("Unauthorized");
    }

    const request: GeneratorRequest = await req.json();
    const { action, projectId, specification, name, targetPath, options = {} } = request;

    // Verify project ownership
    const { data: project } = await supabase
      .from("projects")
      .select("id, user_id")
      .eq("id", projectId)
      .single();

    if (!project || project.user_id !== user.id) {
      throw new Error("Project not found or access denied");
    }

    // Set default options
    const opts = {
      useTypeScript: true,
      useTailwind: true,
      useShadcn: true,
      includeTests: false,
      includeStories: false,
      ...options,
    };

    let result: GeneratorResult;

    switch (action) {
      case 'component':
        result = generateComponent(name, specification, targetPath, opts);
        break;
      case 'page':
        result = generatePage(name, specification, targetPath, opts);
        break;
      case 'hook':
        result = generateHook(name, specification, targetPath, opts);
        break;
      case 'context':
        result = generateContext(name, specification, targetPath, opts);
        break;
      case 'utility':
        result = generateUtility(name, specification, targetPath, opts);
        break;
      case 'type':
        result = generateTypes(name, specification, targetPath);
        break;
      case 'form':
        result = generateForm(name, specification, targetPath, opts);
        break;
      case 'layout':
        result = generateLayout(name, specification, targetPath, opts);
        break;
      default:
        throw new Error(`Unknown action: ${action}`);
    }

    return new Response(JSON.stringify({ success: true, data: result }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (error) {
    console.error("React generator error:", error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ success: false, error: errorMessage }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 400 }
    );
  }
});

function generateComponent(
  name: string,
  specification: string,
  targetPath?: string,
  options?: any
): GeneratorResult {
  const componentName = toPascalCase(name);
  const fileName = `${componentName}.tsx`;
  const path = targetPath || `src/components/${fileName}`;

  // Parse specification for props
  const hasProps = specification.toLowerCase().includes('prop');
  const hasState = specification.toLowerCase().includes('state');
  const hasEffect = specification.toLowerCase().includes('effect') || specification.toLowerCase().includes('fetch');

  let imports = [`import React${hasState ? ', { useState }' : ''}${hasEffect ? ', { useEffect }' : ''} from 'react';`];
  if (options?.useTailwind) {
    imports.push(`import { cn } from '@/lib/utils';`);
  }

  const propsInterface = hasProps ? `
interface ${componentName}Props {
  className?: string;
  // Add your props here based on: ${specification}
}
` : '';

  const propsArg = hasProps ? `{ className }: ${componentName}Props` : '';
  const stateHook = hasState ? `\n  const [state, setState] = useState<any>(null);` : '';
  const effectHook = hasEffect ? `
  useEffect(() => {
    // Add effect logic based on: ${specification}
  }, []);` : '';

  const content = `${imports.join('\n')}
${propsInterface}
export function ${componentName}(${propsArg}) {${stateHook}${effectHook}
  return (
    <div${hasProps ? ` className={cn("", className)}` : ''}>
      {/* ${componentName} - ${specification} */}
      <p>${componentName} Component</p>
    </div>
  );
}

export default ${componentName};
`;

  return {
    success: true,
    files: [{ path, content, type: 'component' }],
    imports: [`import { ${componentName} } from '@/components/${componentName}';`],
    exports: [componentName],
  };
}

function generatePage(
  name: string,
  specification: string,
  targetPath?: string,
  options?: any
): GeneratorResult {
  const pageName = toPascalCase(name);
  const fileName = `${pageName}.tsx`;
  const path = targetPath || `src/pages/${fileName}`;

  const content = `import React from 'react';
import { useNavigate } from 'react-router-dom';

/**
 * ${pageName} Page
 * ${specification}
 */
export default function ${pageName}() {
  const navigate = useNavigate();

  return (
    <div className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8">
        <h1 className="text-3xl font-bold text-foreground mb-6">${pageName}</h1>
        
        {/* Page content based on: ${specification} */}
        <div className="space-y-6">
          <p className="text-muted-foreground">
            This is the ${pageName} page.
          </p>
        </div>
      </div>
    </div>
  );
}
`;

  return {
    success: true,
    files: [{ path, content, type: 'page' }],
    imports: [],
    exports: [pageName],
  };
}

function generateHook(
  name: string,
  specification: string,
  targetPath?: string,
  options?: any
): GeneratorResult {
  const hookName = name.startsWith('use') ? name : `use${toPascalCase(name)}`;
  const fileName = `${hookName}.ts`;
  const path = targetPath || `src/hooks/${fileName}`;

  const hasState = specification.toLowerCase().includes('state');
  const hasEffect = specification.toLowerCase().includes('effect') || specification.toLowerCase().includes('fetch');
  const hasCallback = specification.toLowerCase().includes('callback') || specification.toLowerCase().includes('action');

  let hookImports = ['useState'];
  if (hasEffect) hookImports.push('useEffect');
  if (hasCallback) hookImports.push('useCallback');

  const content = `import { ${hookImports.join(', ')} } from 'react';

/**
 * ${hookName}
 * ${specification}
 */
export function ${hookName}() {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<Error | null>(null);

${hasEffect ? `  useEffect(() => {
    // Effect logic based on: ${specification}
  }, []);
` : ''}
${hasCallback ? `  const handleAction = useCallback(async () => {
    try {
      setLoading(true);
      // Action logic based on: ${specification}
    } catch (err) {
      setError(err instanceof Error ? err : new Error('Unknown error'));
    } finally {
      setLoading(false);
    }
  }, []);
` : ''}
  return {
    data,
    loading,
    error,${hasCallback ? `
    handleAction,` : ''}
  };
}
`;

  return {
    success: true,
    files: [{ path, content, type: 'hook' }],
    imports: [`import { ${hookName} } from '@/hooks/${hookName}';`],
    exports: [hookName],
  };
}

function generateContext(
  name: string,
  specification: string,
  targetPath?: string,
  options?: any
): GeneratorResult {
  const contextName = toPascalCase(name);
  const fileName = `${contextName}Context.tsx`;
  const path = targetPath || `src/contexts/${fileName}`;

  const content = `import React, { createContext, useContext, useState, useCallback, ReactNode } from 'react';

/**
 * ${contextName} Context
 * ${specification}
 */

interface ${contextName}State {
  // Define state based on: ${specification}
  value: any;
}

interface ${contextName}ContextType extends ${contextName}State {
  setValue: (value: any) => void;
}

const ${contextName}Context = createContext<${contextName}ContextType | undefined>(undefined);

interface ${contextName}ProviderProps {
  children: ReactNode;
}

export function ${contextName}Provider({ children }: ${contextName}ProviderProps) {
  const [value, setValue] = useState<any>(null);

  const contextValue: ${contextName}ContextType = {
    value,
    setValue: useCallback((newValue: any) => setValue(newValue), []),
  };

  return (
    <${contextName}Context.Provider value={contextValue}>
      {children}
    </${contextName}Context.Provider>
  );
}

export function use${contextName}() {
  const context = useContext(${contextName}Context);
  if (context === undefined) {
    throw new Error('use${contextName} must be used within a ${contextName}Provider');
  }
  return context;
}
`;

  return {
    success: true,
    files: [{ path, content, type: 'context' }],
    imports: [
      `import { ${contextName}Provider, use${contextName} } from '@/contexts/${contextName}Context';`
    ],
    exports: [`${contextName}Provider`, `use${contextName}`],
  };
}

function generateUtility(
  name: string,
  specification: string,
  targetPath?: string,
  options?: any
): GeneratorResult {
  const utilName = toCamelCase(name);
  const fileName = `${utilName}.ts`;
  const path = targetPath || `src/lib/${fileName}`;

  const content = `/**
 * ${utilName} utility
 * ${specification}
 */

export function ${utilName}(input: unknown): unknown {
  // Implementation based on: ${specification}
  return input;
}

// Add more utility functions as needed
`;

  return {
    success: true,
    files: [{ path, content, type: 'utility' }],
    imports: [`import { ${utilName} } from '@/lib/${utilName}';`],
    exports: [utilName],
  };
}

function generateTypes(
  name: string,
  specification: string,
  targetPath?: string
): GeneratorResult {
  const typeName = toPascalCase(name);
  const fileName = `${toCamelCase(name)}.ts`;
  const path = targetPath || `src/types/${fileName}`;

  const content = `/**
 * ${typeName} types
 * ${specification}
 */

export interface ${typeName} {
  id: string;
  // Add properties based on: ${specification}
  createdAt: Date;
  updatedAt: Date;
}

export type ${typeName}CreateInput = Omit<${typeName}, 'id' | 'createdAt' | 'updatedAt'>;

export type ${typeName}UpdateInput = Partial<${typeName}CreateInput>;
`;

  return {
    success: true,
    files: [{ path, content, type: 'types' }],
    imports: [`import type { ${typeName} } from '@/types/${toCamelCase(name)}';`],
    exports: [typeName],
  };
}

function generateForm(
  name: string,
  specification: string,
  targetPath?: string,
  options?: any
): GeneratorResult {
  const formName = toPascalCase(name);
  const fileName = `${formName}Form.tsx`;
  const path = targetPath || `src/components/forms/${fileName}`;

  const content = `import React from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from '@/components/ui/form';

/**
 * ${formName} Form
 * ${specification}
 */

const ${toCamelCase(name)}Schema = z.object({
  // Define schema based on: ${specification}
  name: z.string().min(1, 'Name is required'),
  email: z.string().email('Invalid email address'),
});

type ${formName}FormValues = z.infer<typeof ${toCamelCase(name)}Schema>;

interface ${formName}FormProps {
  onSubmit: (data: ${formName}FormValues) => void;
  defaultValues?: Partial<${formName}FormValues>;
  isLoading?: boolean;
}

export function ${formName}Form({ onSubmit, defaultValues, isLoading }: ${formName}FormProps) {
  const form = useForm<${formName}FormValues>({
    resolver: zodResolver(${toCamelCase(name)}Schema),
    defaultValues: {
      name: '',
      email: '',
      ...defaultValues,
    },
  });

  return (
    <Form {...form}>
      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4">
        <FormField
          control={form.control}
          name="name"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Name</FormLabel>
              <FormControl>
                <Input placeholder="Enter name" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <FormField
          control={form.control}
          name="email"
          render={({ field }) => (
            <FormItem>
              <FormLabel>Email</FormLabel>
              <FormControl>
                <Input type="email" placeholder="Enter email" {...field} />
              </FormControl>
              <FormMessage />
            </FormItem>
          )}
        />

        <Button type="submit" disabled={isLoading}>
          {isLoading ? 'Submitting...' : 'Submit'}
        </Button>
      </form>
    </Form>
  );
}

export default ${formName}Form;
`;

  return {
    success: true,
    files: [{ path, content, type: 'form' }],
    imports: [`import { ${formName}Form } from '@/components/forms/${formName}Form';`],
    exports: [`${formName}Form`],
  };
}

function generateLayout(
  name: string,
  specification: string,
  targetPath?: string,
  options?: any
): GeneratorResult {
  const layoutName = toPascalCase(name);
  const fileName = `${layoutName}Layout.tsx`;
  const path = targetPath || `src/layouts/${fileName}`;

  const content = `import React, { ReactNode } from 'react';
import { Outlet } from 'react-router-dom';

/**
 * ${layoutName} Layout
 * ${specification}
 */

interface ${layoutName}LayoutProps {
  children?: ReactNode;
}

export function ${layoutName}Layout({ children }: ${layoutName}LayoutProps) {
  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur">
        <div className="container mx-auto px-4 py-4">
          <nav className="flex items-center justify-between">
            <div className="font-bold text-xl">${layoutName}</div>
            {/* Navigation items */}
          </nav>
        </div>
      </header>

      {/* Main content */}
      <main className="container mx-auto px-4 py-8">
        {children || <Outlet />}
      </main>

      {/* Footer */}
      <footer className="border-t bg-muted/50">
        <div className="container mx-auto px-4 py-6">
          <p className="text-center text-muted-foreground text-sm">
            © {new Date().getFullYear()} ${layoutName}. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}

export default ${layoutName}Layout;
`;

  return {
    success: true,
    files: [{ path, content, type: 'layout' }],
    imports: [`import { ${layoutName}Layout } from '@/layouts/${layoutName}Layout';`],
    exports: [`${layoutName}Layout`],
  };
}

// Helper functions
function toPascalCase(str: string): string {
  return str
    .replace(/[-_\s]+(.)?/g, (_, c) => (c ? c.toUpperCase() : ''))
    .replace(/^(.)/, (c) => c.toUpperCase());
}

function toCamelCase(str: string): string {
  return str
    .replace(/[-_\s]+(.)?/g, (_, c) => (c ? c.toUpperCase() : ''))
    .replace(/^(.)/, (c) => c.toLowerCase());
}
