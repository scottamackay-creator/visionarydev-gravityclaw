import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";

interface CommandPrefs {
  favorite_commands: string[];
  recent_commands: string[];
  custom_aliases: Record<string, string>;
  default_chat_mode: 'chat' | 'create';
  voice_mode_enabled: boolean;
  grok_speaks_enabled: boolean;
}

const DEFAULT_PREFS: CommandPrefs = {
  favorite_commands: [],
  recent_commands: [],
  custom_aliases: {},
  default_chat_mode: 'create',
  voice_mode_enabled: true,
  grok_speaks_enabled: true,
};

export function useUserCommandPrefs() {
  const { user } = useAuth();
  const [prefs, setPrefs] = useState<CommandPrefs>(DEFAULT_PREFS);
  const [loading, setLoading] = useState(false);

  // Load preferences
  useEffect(() => {
    if (!user?.id) return;

    const loadPrefs = async () => {
      setLoading(true);
      try {
        const { data, error } = await supabase
          .from('user_command_prefs')
          .select('*')
          .eq('user_id', user.id)
          .maybeSingle();

        if (error && error.code !== 'PGRST116') throw error;

        if (data) {
          setPrefs({
            favorite_commands: data.favorite_commands || [],
            recent_commands: (data.recent_commands as string[]) || [],
            custom_aliases: (data.custom_aliases as Record<string, string>) || {},
            default_chat_mode: (data.default_chat_mode as 'chat' | 'create') || 'create',
            voice_mode_enabled: data.voice_mode_enabled ?? true,
            grok_speaks_enabled: data.grok_speaks_enabled ?? true,
          });
        }
      } catch (error) {
        console.error('Failed to load command prefs:', error);
      } finally {
        setLoading(false);
      }
    };

    loadPrefs();
  }, [user?.id]);

  // Save preferences
  const savePrefs = useCallback(async (newPrefs: Partial<CommandPrefs>) => {
    if (!user?.id) return;

    const updatedPrefs = { ...prefs, ...newPrefs };
    setPrefs(updatedPrefs);

    try {
      const { error } = await supabase
        .from('user_command_prefs')
        .upsert({
          user_id: user.id,
          favorite_commands: updatedPrefs.favorite_commands,
          recent_commands: updatedPrefs.recent_commands,
          custom_aliases: updatedPrefs.custom_aliases,
          default_chat_mode: updatedPrefs.default_chat_mode,
          voice_mode_enabled: updatedPrefs.voice_mode_enabled,
          grok_speaks_enabled: updatedPrefs.grok_speaks_enabled,
          updated_at: new Date().toISOString(),
        }, {
          onConflict: 'user_id',
        });

      if (error) throw error;
    } catch (error) {
      console.error('Failed to save command prefs:', error);
    }
  }, [user?.id, prefs]);

  // Add to recent commands
  const addRecentCommand = useCallback((command: string) => {
    const recent = [
      command,
      ...prefs.recent_commands.filter(c => c !== command)
    ].slice(0, 20);
    
    savePrefs({ recent_commands: recent });
  }, [prefs.recent_commands, savePrefs]);

  // Toggle favorite
  const toggleFavorite = useCallback((command: string) => {
    const favorites = prefs.favorite_commands.includes(command)
      ? prefs.favorite_commands.filter(c => c !== command)
      : [...prefs.favorite_commands, command];
    
    savePrefs({ favorite_commands: favorites });
  }, [prefs.favorite_commands, savePrefs]);

  // Add custom alias
  const addAlias = useCallback((alias: string, command: string) => {
    savePrefs({
      custom_aliases: {
        ...prefs.custom_aliases,
        [alias]: command,
      },
    });
  }, [prefs.custom_aliases, savePrefs]);

  // Remove custom alias
  const removeAlias = useCallback((alias: string) => {
    const { [alias]: _, ...rest } = prefs.custom_aliases;
    savePrefs({ custom_aliases: rest });
  }, [prefs.custom_aliases, savePrefs]);

  // Resolve alias to command
  const resolveAlias = useCallback((input: string): string => {
    const alias = input.replace(/^\//, '').split(' ')[0];
    if (prefs.custom_aliases[alias]) {
      return input.replace(alias, prefs.custom_aliases[alias]);
    }
    return input;
  }, [prefs.custom_aliases]);

  return {
    prefs,
    loading,
    addRecentCommand,
    toggleFavorite,
    addAlias,
    removeAlias,
    resolveAlias,
    isFavorite: (cmd: string) => prefs.favorite_commands.includes(cmd),
  };
}
