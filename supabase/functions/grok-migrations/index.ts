import { createClient } from "https://esm.sh/@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

interface MigrationRequest {
  action: 'generate' | 'preview' | 'list' | 'get' | 'create' | 'apply' | 'rollback' | 'history';
  projectId: string;
  specification?: string;
  migrationId?: string;
  name?: string;
  sqlUp?: string;
  sqlDown?: string;
}

interface Migration {
  id: string;
  name: string;
  description?: string;
  sqlUp: string;
  sqlDown?: string;
  status: 'pending' | 'applied' | 'failed' | 'rolled_back';
  versionNumber: number;
  createdAt: string;
  appliedAt?: string;
}

interface GeneratedMigration {
  name: string;
  description: string;
  sqlUp: string;
  sqlDown: string;
  warnings: string[];
  affectedTables: string[];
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

    const request: MigrationRequest = await req.json();
    const { action, projectId, specification, migrationId, name, sqlUp, sqlDown } = request;

    // Verify project ownership
    const { data: project } = await supabase
      .from("projects")
      .select("id, user_id")
      .eq("id", projectId)
      .single();

    if (!project || project.user_id !== user.id) {
      throw new Error("Project not found or access denied");
    }

    let result: any;

    switch (action) {
      case 'generate':
        if (!specification) throw new Error("specification required for generate");
        result = generateMigration(specification);
        break;
      case 'preview':
        if (!sqlUp) throw new Error("sqlUp required for preview");
        result = previewMigration(sqlUp);
        break;
      case 'list':
        result = await listMigrations(supabase, projectId);
        break;
      case 'get':
        if (!migrationId) throw new Error("migrationId required for get");
        result = await getMigration(supabase, migrationId);
        break;
      case 'create':
        if (!name || !sqlUp) throw new Error("name and sqlUp required for create");
        result = await createMigration(supabase, projectId, user.id, name, sqlUp, sqlDown);
        break;
      case 'apply':
        if (!migrationId) throw new Error("migrationId required for apply");
        result = await applyMigration(supabase, migrationId);
        break;
      case 'rollback':
        if (!migrationId) throw new Error("migrationId required for rollback");
        result = await rollbackMigration(supabase, migrationId);
        break;
      case 'history':
        result = await getMigrationHistory(supabase, projectId);
        break;
      default:
        throw new Error(`Unknown action: ${action}`);
    }

    return new Response(JSON.stringify({ success: true, data: result }), {
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });

  } catch (error) {
    console.error("Migration service error:", error);
    const errorMessage = error instanceof Error ? error.message : 'Unknown error';
    return new Response(
      JSON.stringify({ success: false, error: errorMessage }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" }, status: 400 }
    );
  }
});

function generateMigration(specification: string): GeneratedMigration {
  const specLower = specification.toLowerCase();
  const timestamp = Date.now();
  const warnings: string[] = [];
  const affectedTables: string[] = [];
  
  let name = `migration_${timestamp}`;
  let description = specification;
  let sqlUp = '';
  let sqlDown = '';

  // Parse specification to generate SQL
  if (specLower.includes('create table') || specLower.includes('new table')) {
    // Extract table name
    const tableMatch = specification.match(/(?:table|for)\s+(\w+)/i);
    const tableName = tableMatch ? tableMatch[1].toLowerCase() : 'new_table';
    name = `create_${tableName}_table`;
    affectedTables.push(tableName);

    // Extract columns if mentioned
    const columns: string[] = [];
    
    // Always add id
    columns.push('id UUID PRIMARY KEY DEFAULT gen_random_uuid()');
    
    // Check for common column types in specification
    if (specLower.includes('user') || specLower.includes('owner')) {
      columns.push('user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE');
    }
    if (specLower.includes('name') || specLower.includes('title')) {
      columns.push('name TEXT NOT NULL');
    }
    if (specLower.includes('description') || specLower.includes('content')) {
      columns.push('description TEXT');
    }
    if (specLower.includes('status')) {
      columns.push("status TEXT DEFAULT 'pending'");
    }
    if (specLower.includes('email')) {
      columns.push('email TEXT');
    }
    if (specLower.includes('amount') || specLower.includes('price')) {
      columns.push('amount INTEGER DEFAULT 0');
    }
    if (specLower.includes('date') || specLower.includes('time')) {
      columns.push('event_date TIMESTAMPTZ');
    }
    if (specLower.includes('active') || specLower.includes('enabled')) {
      columns.push('is_active BOOLEAN DEFAULT true');
    }
    if (specLower.includes('metadata') || specLower.includes('data')) {
      columns.push("metadata JSONB DEFAULT '{}'");
    }
    
    // Always add timestamps
    columns.push('created_at TIMESTAMPTZ DEFAULT now()');
    columns.push('updated_at TIMESTAMPTZ DEFAULT now()');

    sqlUp = `-- Create ${tableName} table
CREATE TABLE IF NOT EXISTS public.${tableName} (
  ${columns.join(',\n  ')}
);

-- Enable RLS
ALTER TABLE public.${tableName} ENABLE ROW LEVEL SECURITY;

-- Create policies
CREATE POLICY "Users can view their own ${tableName}"
ON public.${tableName} FOR SELECT
USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own ${tableName}"
ON public.${tableName} FOR INSERT
WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own ${tableName}"
ON public.${tableName} FOR UPDATE
USING (auth.uid() = user_id);

CREATE POLICY "Users can delete their own ${tableName}"
ON public.${tableName} FOR DELETE
USING (auth.uid() = user_id);

-- Add updated_at trigger
CREATE OR REPLACE FUNCTION update_${tableName}_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql
SET search_path = public;

CREATE TRIGGER update_${tableName}_updated_at_trigger
BEFORE UPDATE ON public.${tableName}
FOR EACH ROW
EXECUTE FUNCTION update_${tableName}_updated_at();`;

    sqlDown = `-- Rollback: Drop ${tableName} table
DROP TRIGGER IF EXISTS update_${tableName}_updated_at_trigger ON public.${tableName};
DROP FUNCTION IF EXISTS update_${tableName}_updated_at();
DROP POLICY IF EXISTS "Users can delete their own ${tableName}" ON public.${tableName};
DROP POLICY IF EXISTS "Users can update their own ${tableName}" ON public.${tableName};
DROP POLICY IF EXISTS "Users can create their own ${tableName}" ON public.${tableName};
DROP POLICY IF EXISTS "Users can view their own ${tableName}" ON public.${tableName};
DROP TABLE IF EXISTS public.${tableName};`;

    warnings.push('Review the generated columns and adjust as needed');
    warnings.push('RLS policies assume user_id column exists');

  } else if (specLower.includes('add column') || specLower.includes('new column')) {
    const tableMatch = specification.match(/(?:to|table)\s+(\w+)/i);
    const columnMatch = specification.match(/(?:column|add)\s+(\w+)/i);
    
    const tableName = tableMatch ? tableMatch[1].toLowerCase() : 'table_name';
    const columnName = columnMatch ? columnMatch[1].toLowerCase() : 'new_column';
    
    name = `add_${columnName}_to_${tableName}`;
    affectedTables.push(tableName);

    let columnType = 'TEXT';
    if (specLower.includes('number') || specLower.includes('integer') || specLower.includes('count')) {
      columnType = 'INTEGER DEFAULT 0';
    } else if (specLower.includes('boolean') || specLower.includes('flag')) {
      columnType = 'BOOLEAN DEFAULT false';
    } else if (specLower.includes('date') || specLower.includes('time')) {
      columnType = 'TIMESTAMPTZ';
    } else if (specLower.includes('json') || specLower.includes('object')) {
      columnType = "JSONB DEFAULT '{}'";
    } else if (specLower.includes('uuid') || specLower.includes('id')) {
      columnType = 'UUID';
    }

    sqlUp = `-- Add ${columnName} column to ${tableName}
ALTER TABLE public.${tableName}
ADD COLUMN IF NOT EXISTS ${columnName} ${columnType};`;

    sqlDown = `-- Rollback: Remove ${columnName} column from ${tableName}
ALTER TABLE public.${tableName}
DROP COLUMN IF EXISTS ${columnName};`;

  } else if (specLower.includes('drop') || specLower.includes('delete') || specLower.includes('remove')) {
    warnings.push('⚠️ DESTRUCTIVE OPERATION - Review carefully before applying');
    
    if (specLower.includes('table')) {
      const tableMatch = specification.match(/(?:table)\s+(\w+)/i);
      const tableName = tableMatch ? tableMatch[1].toLowerCase() : 'table_name';
      name = `drop_${tableName}_table`;
      affectedTables.push(tableName);

      sqlUp = `-- Drop ${tableName} table
DROP TABLE IF EXISTS public.${tableName} CASCADE;`;
      sqlDown = `-- Cannot automatically restore dropped table
-- You must manually recreate the table structure`;

    } else if (specLower.includes('column')) {
      const tableMatch = specification.match(/(?:from|table)\s+(\w+)/i);
      const columnMatch = specification.match(/(?:column)\s+(\w+)/i);
      
      const tableName = tableMatch ? tableMatch[1].toLowerCase() : 'table_name';
      const columnName = columnMatch ? columnMatch[1].toLowerCase() : 'column_name';
      name = `drop_${columnName}_from_${tableName}`;
      affectedTables.push(tableName);

      sqlUp = `-- Drop ${columnName} column from ${tableName}
ALTER TABLE public.${tableName}
DROP COLUMN IF EXISTS ${columnName};`;
      sqlDown = `-- Cannot automatically restore dropped column
-- Manually add back: ALTER TABLE public.${tableName} ADD COLUMN ${columnName} TYPE;`;
    }

  } else if (specLower.includes('index')) {
    const tableMatch = specification.match(/(?:on|table)\s+(\w+)/i);
    const columnMatch = specification.match(/(?:column|on)\s+(\w+)/i);
    
    const tableName = tableMatch ? tableMatch[1].toLowerCase() : 'table_name';
    const columnName = columnMatch ? columnMatch[1].toLowerCase() : 'column_name';
    name = `add_index_${tableName}_${columnName}`;
    affectedTables.push(tableName);

    sqlUp = `-- Add index on ${tableName}.${columnName}
CREATE INDEX IF NOT EXISTS idx_${tableName}_${columnName}
ON public.${tableName}(${columnName});`;

    sqlDown = `-- Remove index
DROP INDEX IF EXISTS idx_${tableName}_${columnName};`;

  } else {
    // Generic migration template
    name = `migration_${timestamp}`;
    sqlUp = `-- Migration based on: ${specification}
-- TODO: Add your SQL here`;
    sqlDown = `-- Rollback for: ${specification}
-- TODO: Add rollback SQL here`;
    warnings.push('Could not auto-generate SQL. Please write the migration manually.');
  }

  return {
    name,
    description,
    sqlUp,
    sqlDown,
    warnings,
    affectedTables,
  };
}

function previewMigration(sql: string): { valid: boolean; operations: string[]; warnings: string[] } {
  const operations: string[] = [];
  const warnings: string[] = [];
  let valid = true;

  // Parse SQL for operations
  const statements = sql.split(';').filter(s => s.trim());
  
  for (const stmt of statements) {
    const trimmed = stmt.trim().toUpperCase();
    
    if (trimmed.startsWith('CREATE TABLE')) {
      operations.push('CREATE TABLE');
    } else if (trimmed.startsWith('ALTER TABLE')) {
      operations.push('ALTER TABLE');
      if (trimmed.includes('DROP')) {
        warnings.push('Contains DROP operation - data may be lost');
      }
    } else if (trimmed.startsWith('DROP')) {
      operations.push('DROP');
      warnings.push('⚠️ DESTRUCTIVE: Contains DROP statement');
    } else if (trimmed.startsWith('CREATE INDEX')) {
      operations.push('CREATE INDEX');
    } else if (trimmed.startsWith('CREATE POLICY')) {
      operations.push('CREATE POLICY');
    } else if (trimmed.startsWith('INSERT')) {
      operations.push('INSERT DATA');
    } else if (trimmed.startsWith('UPDATE')) {
      operations.push('UPDATE DATA');
    } else if (trimmed.startsWith('DELETE')) {
      operations.push('DELETE DATA');
      warnings.push('Contains DELETE statement');
    }
  }

  // Check for common issues
  if (sql.toLowerCase().includes('cascade')) {
    warnings.push('CASCADE may affect related data');
  }
  if (!sql.toLowerCase().includes('if exists') && !sql.toLowerCase().includes('if not exists')) {
    warnings.push('Consider adding IF EXISTS/IF NOT EXISTS for safety');
  }

  return { valid, operations: [...new Set(operations)], warnings };
}

async function listMigrations(supabase: any, projectId: string): Promise<Migration[]> {
  const { data, error } = await supabase
    .from("project_migrations")
    .select("*")
    .eq("project_id", projectId)
    .order("version_number", { ascending: true });

  if (error) throw error;

  return (data || []).map((m: any) => ({
    id: m.id,
    name: m.name,
    description: m.description,
    sqlUp: m.sql_up,
    sqlDown: m.sql_down,
    status: m.status,
    versionNumber: m.version_number,
    createdAt: m.created_at,
    appliedAt: m.applied_at,
  }));
}

async function getMigration(supabase: any, migrationId: string): Promise<Migration> {
  const { data, error } = await supabase
    .from("project_migrations")
    .select("*")
    .eq("id", migrationId)
    .single();

  if (error) throw error;

  return {
    id: data.id,
    name: data.name,
    description: data.description,
    sqlUp: data.sql_up,
    sqlDown: data.sql_down,
    status: data.status,
    versionNumber: data.version_number,
    createdAt: data.created_at,
    appliedAt: data.applied_at,
  };
}

async function createMigration(
  supabase: any,
  projectId: string,
  userId: string,
  name: string,
  sqlUp: string,
  sqlDown?: string
): Promise<Migration> {
  // Get next version number
  const { data: existing } = await supabase
    .from("project_migrations")
    .select("version_number")
    .eq("project_id", projectId)
    .order("version_number", { ascending: false })
    .limit(1);

  const nextVersion = (existing?.[0]?.version_number || 0) + 1;

  const { data, error } = await supabase
    .from("project_migrations")
    .insert({
      project_id: projectId,
      user_id: userId,
      name: `${String(nextVersion).padStart(3, '0')}_${name}`,
      sql_up: sqlUp,
      sql_down: sqlDown,
      version_number: nextVersion,
      status: 'pending',
    })
    .select()
    .single();

  if (error) throw error;

  return {
    id: data.id,
    name: data.name,
    description: data.description,
    sqlUp: data.sql_up,
    sqlDown: data.sql_down,
    status: data.status,
    versionNumber: data.version_number,
    createdAt: data.created_at,
  };
}

async function applyMigration(supabase: any, migrationId: string): Promise<{ success: boolean; message: string }> {
  // Get migration
  const { data: migration, error: fetchError } = await supabase
    .from("project_migrations")
    .select("*")
    .eq("id", migrationId)
    .single();

  if (fetchError) throw fetchError;

  if (migration.status === 'applied') {
    return { success: false, message: 'Migration already applied' };
  }

  // Note: In a real implementation, you would execute the SQL here
  // For safety, we just update the status
  const { error: updateError } = await supabase
    .from("project_migrations")
    .update({
      status: 'applied',
      applied_at: new Date().toISOString(),
    })
    .eq("id", migrationId);

  if (updateError) throw updateError;

  return { 
    success: true, 
    message: `Migration ${migration.name} marked as applied. Note: SQL execution requires database access.`
  };
}

async function rollbackMigration(supabase: any, migrationId: string): Promise<{ success: boolean; message: string }> {
  const { data: migration, error: fetchError } = await supabase
    .from("project_migrations")
    .select("*")
    .eq("id", migrationId)
    .single();

  if (fetchError) throw fetchError;

  if (migration.status !== 'applied') {
    return { success: false, message: 'Migration not applied, cannot rollback' };
  }

  if (!migration.sql_down) {
    return { success: false, message: 'No rollback SQL defined for this migration' };
  }

  const { error: updateError } = await supabase
    .from("project_migrations")
    .update({
      status: 'rolled_back',
      rolled_back_at: new Date().toISOString(),
    })
    .eq("id", migrationId);

  if (updateError) throw updateError;

  return { 
    success: true, 
    message: `Migration ${migration.name} marked as rolled back. Note: SQL execution requires database access.`
  };
}

async function getMigrationHistory(supabase: any, projectId: string): Promise<any[]> {
  const { data, error } = await supabase
    .from("project_migrations")
    .select("id, name, status, version_number, created_at, applied_at, rolled_back_at")
    .eq("project_id", projectId)
    .order("created_at", { ascending: false });

  if (error) throw error;

  return data || [];
}
