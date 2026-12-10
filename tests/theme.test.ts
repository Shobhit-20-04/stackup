/* eslint-disable @typescript-eslint/no-explicit-any */
import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { getActiveTheme, setThemeMode } from '@/components/ThemeToggle';
import { applyTheme, THEMES } from '@/components/ThemeSwitcher';

describe('Theme Toggle & Mode Switching', () => {
  let docElement: any;
  let mockStorage: Record<string, string>;
  let listeners: Record<string, ((e: any) => void)[]>;

  beforeEach(() => {
    mockStorage = {};
    listeners = {};

    const classSet = new Set<string>();
    const attributes: Record<string, string> = {};

    docElement = {
      getAttribute: (k: string) => attributes[k] || null,
      setAttribute: (k: string, v: string) => {
        attributes[k] = v;
      },
      removeAttribute: (k: string) => {
        delete attributes[k];
      },
      classList: {
        contains: (c: string) => classSet.has(c),
        add: (c: string) => classSet.add(c),
        remove: (c: string) => classSet.delete(c),
      },
    };

    (globalThis as any).document = {
      documentElement: docElement,
    };

    (globalThis as any).localStorage = {
      getItem: (k: string) => mockStorage[k] || null,
      setItem: (k: string, v: string) => {
        mockStorage[k] = v;
      },
      removeItem: (k: string) => {
        delete mockStorage[k];
      },
      clear: () => {
        mockStorage = {};
      },
    };

    (globalThis as any).window = {
      addEventListener: (type: string, fn: any) => {
        if (!listeners[type]) listeners[type] = [];
        listeners[type].push(fn);
      },
      removeEventListener: (type: string, fn: any) => {
        if (listeners[type]) {
          listeners[type] = listeners[type].filter((l) => l !== fn);
        }
      },
      dispatchEvent: (event: any) => {
        if (listeners[event.type]) {
          listeners[event.type].forEach((fn) => fn(event));
        }
        return true;
      },
    };

    (globalThis as any).CustomEvent = class CustomEvent {
      type: string;
      detail: any;
      constructor(type: string, params?: { detail?: any }) {
        this.type = type;
        this.detail = params?.detail;
      }
    };
  });

  afterEach(() => {
    delete (globalThis as any).document;
    delete (globalThis as any).localStorage;
    delete (globalThis as any).window;
    delete (globalThis as any).CustomEvent;
  });

  it('should have only the light curated color palette', () => {
    expect(THEMES).toHaveLength(1);
    expect(THEMES.map((t) => t.id)).toEqual(['lavender']);
  });

  it('should always resolve to light theme (dark mode removed)', () => {
    const active = getActiveTheme();
    expect(active.isDark).toBe(false);
    expect(active.themeId).toBe('lavender');
  });

  it('should enforce light mode via setThemeMode', () => {
    setThemeMode('light');

    expect(docElement.getAttribute('data-theme')).toBe('lavender');
    expect(docElement.classList.contains('light')).toBe(true);
    expect(docElement.classList.contains('dark')).toBe(false);
    expect(mockStorage['stackup-theme']).toBe('lavender');

    const active = getActiveTheme();
    expect(active.isDark).toBe(false);
    expect(active.themeId).toBe('lavender');
  });

  it('should keep light mode active even if dark is passed to setThemeMode', () => {
    setThemeMode('dark');
    expect(docElement.getAttribute('data-theme')).toBe('lavender');
    expect(docElement.classList.contains('light')).toBe(true);
    expect(docElement.classList.contains('dark')).toBe(false);
    expect(mockStorage['stackup-theme']).toBe('lavender');

    const active = getActiveTheme();
    expect(active.isDark).toBe(false);
    expect(active.themeId).toBe('lavender');
  });

  it('should dispatch stackup-theme-change custom event with light mode', () => {
    let receivedEvent: any = null;
    const listener = (e: any) => {
      receivedEvent = e.detail;
    };
    (globalThis as any).window.addEventListener('stackup-theme-change', listener);

    setThemeMode('light');
    expect(receivedEvent).not.toBeNull();
    expect(receivedEvent.mode).toBe('light');
    expect(receivedEvent.isDark).toBe(false);
    expect(receivedEvent.themeId).toBe('lavender');
  });

  it('should enforce light mode via applyTheme', () => {
    applyTheme('obsidian');
    expect(docElement.getAttribute('data-theme')).toBe('lavender');
    expect(docElement.classList.contains('light')).toBe(true);
    expect(docElement.classList.contains('dark')).toBe(false);
    expect(mockStorage['stackup-theme']).toBe('lavender');

    const active = getActiveTheme();
    expect(active.isDark).toBe(false);
    expect(active.themeId).toBe('lavender');
  });

  it('should include the crisp near-white and royal blue light palette', () => {
    const lavender = THEMES.find((t) => t.id === 'lavender');
    expect(lavender).toBeDefined();

    // Crisp Near-White & Royal Blue Palette: #FAFAFB, #FFFFFF, #0F172A, #E2E8F0, #1D4ED8
    expect(lavender?.palette).toEqual(['#FAFAFB', '#FFFFFF', '#0F172A', '#E2E8F0', '#1D4ED8']);
  });

  it('should verify WCAG 2.2 AA / AAA contrast ratios for the near-white & royal blue palette', () => {
    function getLuminance(hex: string): number {
      const rgb = [
        parseInt(hex.slice(1, 3), 16) / 255,
        parseInt(hex.slice(3, 5), 16) / 255,
        parseInt(hex.slice(5, 7), 16) / 255,
      ].map((val) => {
        return val <= 0.03928 ? val / 12.92 : Math.pow((val + 0.055) / 1.055, 2.4);
      });
      return 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];
    }

    function getContrastRatio(hex1: string, hex2: string): number {
      const lum1 = getLuminance(hex1);
      const lum2 = getLuminance(hex2);
      const brightest = Math.max(lum1, lum2);
      const darkest = Math.min(lum1, lum2);
      return (brightest + 0.05) / (darkest + 0.05);
    }

    // 1. Deep Slate Ink (#0F172A) on Near-White Canvas (#FAFAFB)
    expect(getContrastRatio('#0F172A', '#FAFAFB')).toBeGreaterThanOrEqual(7.0);

    // 2. Deep Slate Ink (#0F172A) on Pure White Card (#FFFFFF)
    expect(getContrastRatio('#0F172A', '#FFFFFF')).toBeGreaterThanOrEqual(7.0);

    // 3. Pure White (#FFFFFF) on Royal Blue (#1D4ED8) (AA > 4.5:1)
    expect(getContrastRatio('#FFFFFF', '#1D4ED8')).toBeGreaterThanOrEqual(4.5);
  });
});
