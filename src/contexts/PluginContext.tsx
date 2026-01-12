import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from '@/contexts/AuthContext';

interface PluginManifest {
  category?: string;
  icon?: string;
  commands?: PluginCommand[];
  panels?: PluginPanel[];
  hooks?: string[];
}

interface PluginCommand {
  name: string;
  description: string;
  handler: string;
}

interface PluginPanel {
  id: string;
  title: string;
  component: string;
  position: 'left' | 'right' | 'bottom';
}

interface Plugin {
  id: string;
  slug: string;
  name: string;
  description: string;
  version: string;
  is_official: boolean;
  manifest: PluginManifest;
  is_active: boolean;
  settings: Record<string, unknown>;
}

interface PluginContextType {
  plugins: Plugin[];
  activePlugins: Plugin[];
  loading: boolean;
  installPlugin: (pluginId: string) => Promise<void>;
  uninstallPlugin: (pluginId: string) => Promise<void>;
  togglePlugin: (pluginId: string, active: boolean) => Promise<void>;
  updatePluginSettings: (pluginId: string, settings: Record<string, unknown>) => Promise<void>;
  getPluginCommands: () => PluginCommand[];
  getPluginPanels: () => PluginPanel[];
  executePluginCommand: (commandName: string, args?: unknown) => void;
}

const PluginContext = createContext<PluginContextType | undefined>(undefined);

export function PluginProvider({ children }: { children: ReactNode }) {
  const { user } = useAuth();
  const [plugins, setPlugins] = useState<Plugin[]>([]);
  const [loading, setLoading] = useState(true);
  
  useEffect(() => {
    if (user) {
      fetchUserPlugins();
    } else {
      setPlugins([]);
      setLoading(false);
    }
  }, [user]);
  
  const fetchUserPlugins = async () => {
    if (!user) return;
    
    try {
      const { data, error } = await supabase
        .from('user_plugins')
        .select(`
          id,
          is_active,
          settings,
          plugin:plugins(*)
        `)
        .eq('user_id', user.id);
      
      if (error) throw error;
      
      const formattedPlugins: Plugin[] = (data || []).map((up: any) => ({
        ...up.plugin,
        is_active: up.is_active,
        settings: up.settings || {},
      }));
      
      setPlugins(formattedPlugins);
    } catch (error) {
      console.error('Error fetching plugins:', error);
    } finally {
      setLoading(false);
    }
  };
  
  const installPlugin = async (pluginId: string) => {
    if (!user) return;
    
    const { error } = await supabase
      .from('user_plugins')
      .insert({
        user_id: user.id,
        plugin_id: pluginId,
        is_active: true,
      });
    
    if (error) throw error;
    await fetchUserPlugins();
  };
  
  const uninstallPlugin = async (pluginId: string) => {
    if (!user) return;
    
    const { error } = await supabase
      .from('user_plugins')
      .delete()
      .eq('user_id', user.id)
      .eq('plugin_id', pluginId);
    
    if (error) throw error;
    await fetchUserPlugins();
  };
  
  const togglePlugin = async (pluginId: string, active: boolean) => {
    if (!user) return;
    
    const { error } = await supabase
      .from('user_plugins')
      .update({ is_active: active })
      .eq('user_id', user.id)
      .eq('plugin_id', pluginId);
    
    if (error) throw error;
    await fetchUserPlugins();
  };
  
  const updatePluginSettings = async (pluginId: string, settings: Record<string, unknown>) => {
    if (!user) return;
    
    const { error } = await supabase
      .from('user_plugins')
      .update({ settings: settings as unknown as import('@/integrations/supabase/types').Json })
      .eq('user_id', user.id)
      .eq('plugin_id', pluginId);
    
    if (error) throw error;
    await fetchUserPlugins();
  };
  
  const activePlugins = plugins.filter(p => p.is_active);
  
  const getPluginCommands = (): PluginCommand[] => {
    return activePlugins.flatMap(p => p.manifest?.commands || []);
  };
  
  const getPluginPanels = (): PluginPanel[] => {
    return activePlugins.flatMap(p => p.manifest?.panels || []);
  };
  
  const executePluginCommand = (commandName: string, args?: unknown) => {
    // Plugin command execution logic
    console.log(`Executing plugin command: ${commandName}`, args);
  };
  
  return (
    <PluginContext.Provider
      value={{
        plugins,
        activePlugins,
        loading,
        installPlugin,
        uninstallPlugin,
        togglePlugin,
        updatePluginSettings,
        getPluginCommands,
        getPluginPanels,
        executePluginCommand,
      }}
    >
      {children}
    </PluginContext.Provider>
  );
}

export function usePlugins() {
  const context = useContext(PluginContext);
  if (!context) {
    throw new Error('usePlugins must be used within PluginProvider');
  }
  return context;
}
