/**
 * The only place colours and radii are defined. tailwind.config.ts turns them into classes
 * (bg-primary, text-ink-muted...); import them directly only where a prop needs a raw value,
 * such as an icon colour. Names describe a role, so a dark palette can be added beside `light`.
 */
export const light = {
  primary: '#123B35',
  secondary: '#1F7665',
  mint: '#DDF3E8',
  background: '#F7F8F5',
  surface: '#FFFFFF',
  highlight: '#E5A94D',
  danger: '#DC5B5B',
  ink: '#182B27',
  'ink-muted': '#718078',
  line: '#E3E8E3',
} as const;

export const colors = light;

export const radii = {
  field: '14px',
  card: '20px',
} as const;
