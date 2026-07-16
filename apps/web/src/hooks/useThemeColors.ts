import { useEffect, useState } from 'react';
import { useUiStore } from '@/store/ui.store';

const VARS = [
  'primary',
  'success',
  'warning',
  'info',
  'muted-foreground',
  'border',
] as const;

type VarName = (typeof VARS)[number];
export type ThemeColors = Record<VarName, string>;

function read(): ThemeColors {
  const styles = getComputedStyle(document.documentElement);
  return VARS.reduce((acc, name) => {
    const raw = styles.getPropertyValue(`--${name}`).trim();
    acc[name] = raw ? `hsl(${raw})` : 'currentColor';
    return acc;
  }, {} as ThemeColors);
}

/**
 * Resolves design-token colors to concrete hsl() strings for use in SVG
 * charts (Recharts), recomputing whenever the theme changes.
 */
export function useThemeColors(): ThemeColors {
  const theme = useUiStore((s) => s.theme);
  const [colors, setColors] = useState<ThemeColors>(() =>
    typeof window === 'undefined'
      ? ({} as ThemeColors)
      : read(),
  );

  useEffect(() => {
    // Defer a frame so the `.dark` class toggle has been applied.
    const id = requestAnimationFrame(() => setColors(read()));
    return () => cancelAnimationFrame(id);
  }, [theme]);

  return colors;
}
