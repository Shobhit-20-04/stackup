'use client';

export type ThemeMode = 'dark' | 'light';

export interface ThemeToggleProps {
  variant?: 'switch' | 'button';
  className?: string;
  showLabel?: boolean;
}

export function getActiveTheme(): { isDark: boolean; themeId: string } {
  return { isDark: false, themeId: 'lavender' };
}

export function setThemeMode(_mode: ThemeMode) {
  void _mode;
  if (typeof window === 'undefined') return;
  const root = document.documentElement;
  root.setAttribute('data-theme', 'lavender');
  root.classList.remove('dark');
  root.classList.add('light');
  try {
    localStorage.setItem('stackup-theme', 'lavender');
  } catch {
    // ignore
  }
  window.dispatchEvent(
    new CustomEvent('stackup-theme-change', {
      detail: { mode: 'light', themeId: 'lavender', isDark: false },
    })
  );
}

export default function ThemeToggle({
  variant = 'switch',
  className = '',
  showLabel = false,
}: ThemeToggleProps) {
  void variant;
  void className;
  void showLabel;
  return null;
}
