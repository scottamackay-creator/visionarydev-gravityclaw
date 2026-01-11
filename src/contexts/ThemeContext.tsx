import React, { createContext, useContext, useEffect, useState, useCallback } from "react";
import { Theme, ThemeColors, getThemeById, generateThemeCSS, isDarkTheme, trendingThemes } from "@/data/themes";
import { supabase } from "@/integrations/supabase/client";

type ThemeMode = "dark" | "light" | "system";

interface ThemeContextType {
  theme: ThemeMode;
  setTheme: (theme: ThemeMode) => void;
  resolvedTheme: "dark" | "light";
  customTheme: string | null;
  setCustomTheme: (themeId: string | null) => void;
  customColors: ThemeColors | null;
  applyThemeColors: (colors: ThemeColors) => void;
  currentTheme: Theme | null;
}

const ThemeContext = createContext<ThemeContextType | undefined>(undefined);

export function ThemeProvider({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<ThemeMode>(() => {
    if (typeof window !== "undefined") {
      return (localStorage.getItem("themeMode") as ThemeMode) || "system";
    }
    return "system";
  });

  const [resolvedTheme, setResolvedTheme] = useState<"dark" | "light">("dark");
  const [customTheme, setCustomThemeState] = useState<string | null>(() => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("customTheme");
    }
    return null;
  });
  const [customColors, setCustomColors] = useState<ThemeColors | null>(null);
  const [currentTheme, setCurrentTheme] = useState<Theme | null>(null);

  // Apply CSS variables to :root
  const applyThemeColors = useCallback((colors: ThemeColors) => {
    const root = document.documentElement;
    const cssVars = generateThemeCSS(colors);
    
    Object.entries(cssVars).forEach(([property, value]) => {
      root.style.setProperty(property, value);
    });

    // Update light/dark mode based on background brightness
    const shouldBeDark = isDarkTheme({ colors } as Theme);
    root.classList.remove("light", "dark");
    root.classList.add(shouldBeDark ? "dark" : "light");
    setResolvedTheme(shouldBeDark ? "dark" : "light");
  }, []);

  // Clear custom theme CSS variables
  const clearCustomTheme = useCallback(() => {
    const root = document.documentElement;
    const cssVars = [
      '--primary', '--primary-foreground',
      '--secondary', '--secondary-foreground',
      '--accent', '--accent-foreground',
      '--background', '--foreground',
      '--card', '--card-foreground',
      '--muted', '--muted-foreground',
      '--border', '--input', '--ring',
      '--gradient-start', '--gradient-mid', '--gradient-end',
      '--glow-primary', '--glow-secondary'
    ];
    
    cssVars.forEach(prop => root.style.removeProperty(prop));
  }, []);

  // Load custom theme by ID
  const loadTheme = useCallback(async (themeId: string) => {
    let foundTheme: Theme | null = null;

    if (themeId.startsWith("custom:")) {
      // Load from database
      const customId = themeId.replace("custom:", "");
      try {
        const { data, error } = await supabase
          .from("user_custom_themes")
          .select("*")
          .eq("id", customId)
          .single();

        if (!error && data) {
          const colorsData = data.colors as unknown as ThemeColors;
          foundTheme = {
            id: themeId,
            name: data.name,
            description: data.description || "",
            category: data.category || "Custom",
            colors: colorsData
          };
        }
      } catch (err) {
        console.error("Error loading custom theme:", err);
      }
    } else {
      // Load from built-in themes
      foundTheme = getThemeById(themeId) || null;
    }

    if (foundTheme) {
      setCurrentTheme(foundTheme);
      setCustomColors(foundTheme.colors);
      applyThemeColors(foundTheme.colors);
    }

    return foundTheme;
  }, [applyThemeColors]);

  // Set custom theme
  const setCustomTheme = useCallback(async (themeId: string | null) => {
    if (themeId === null) {
      setCustomThemeState(null);
      setCurrentTheme(null);
      setCustomColors(null);
      clearCustomTheme();
      localStorage.removeItem("customTheme");
      
      // Reapply system/manual theme
      const systemDark = window.matchMedia("(prefers-color-scheme: dark)").matches;
      const resolved = theme === "system" ? (systemDark ? "dark" : "light") : theme;
      const root = document.documentElement;
      root.classList.remove("light", "dark");
      root.classList.add(resolved);
      setResolvedTheme(resolved);
      return;
    }

    setCustomThemeState(themeId);
    localStorage.setItem("customTheme", themeId);
    await loadTheme(themeId);
  }, [theme, clearCustomTheme, loadTheme]);

  // Set theme mode (light/dark/system)
  const setTheme = useCallback((newTheme: ThemeMode) => {
    setThemeState(newTheme);
    localStorage.setItem("themeMode", newTheme);
  }, []);

  // Handle theme mode changes
  useEffect(() => {
    const root = document.documentElement;
    
    const updateThemeMode = () => {
      // If we have a custom theme, let it control the mode
      if (customTheme && currentTheme) {
        return;
      }

      let resolved: "dark" | "light";
      
      if (theme === "system") {
        resolved = window.matchMedia("(prefers-color-scheme: dark)").matches
          ? "dark"
          : "light";
      } else {
        resolved = theme;
      }

      setResolvedTheme(resolved);
      root.classList.remove("light", "dark");
      root.classList.add(resolved);
    };

    updateThemeMode();

    const mediaQuery = window.matchMedia("(prefers-color-scheme: dark)");
    const handleChange = () => {
      if (theme === "system" && !customTheme) {
        updateThemeMode();
      }
    };

    mediaQuery.addEventListener("change", handleChange);
    return () => mediaQuery.removeEventListener("change", handleChange);
  }, [theme, customTheme, currentTheme]);

  // Load custom theme on mount
  useEffect(() => {
    if (customTheme) {
      loadTheme(customTheme);
    }
  }, []);

  // Sync with profile when user logs in
  useEffect(() => {
    const loadProfileTheme = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from("profiles")
        .select("theme")
        .eq("user_id", user.id)
        .single();

      if (profile?.theme && profile.theme !== customTheme) {
        setCustomTheme(profile.theme);
      }
    };

    loadProfileTheme();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === "SIGNED_IN") {
        loadProfileTheme();
      }
    });

    return () => subscription.unsubscribe();
  }, []);

  return (
    <ThemeContext.Provider value={{
      theme,
      setTheme,
      resolvedTheme,
      customTheme,
      setCustomTheme,
      customColors,
      applyThemeColors,
      currentTheme
    }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  const context = useContext(ThemeContext);
  if (context === undefined) {
    throw new Error("useTheme must be used within a ThemeProvider");
  }
  return context;
}
