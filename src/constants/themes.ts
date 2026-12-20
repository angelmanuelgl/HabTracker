export const APP_THEMES = {
  'light-default': { label: 'Light Default', isDark: false },
  'dark-default': { label: 'Dark Default', isDark: true },
  'soft-dark': { label: 'Soft Dark', isDark: true },
  'nord-arctic': { label: 'Nord Arctic', isDark: true },
  'dracula-purple': { label: 'Dracula Purple', isDark: true },
  'solarized-sepia': { label: 'Solarized Sepia', isDark: false },
} as const;

export type AppTheme = keyof typeof APP_THEMES;

export function isAppTheme(value: unknown): value is AppTheme {
  return typeof value === 'string' && Object.prototype.hasOwnProperty.call(APP_THEMES, value);
}
