export const Colors = {
  bgPrimary:     '#121212',  // Rich dark slate
  bgSecondary:   '#1a1a1a',  // Dark charcoal cards
  bgGlass:       'rgba(255, 255, 255, 0.04)', // Semi-transparent glass overlay
  bgGlassHover:  'rgba(255, 255, 255, 0.08)',
  maroon:        '#800020',  // Crimson red primary accent
  maroonLight:   '#a31536',  // Hover crimson red
  maroonNeon:    '#d91a42',  // Fluorescent selected status
  seatBooked:    '#4a1c26',  // Muted dark red for booked seats
  seatAvailable: 'rgba(255, 255, 255, 0.12)', // Default grey seat
  textPrimary:   '#ffffff',
  textSecondary: '#b3b3b3',
  textMuted:     '#666666',
  borderGlass:   'rgba(255, 255, 255, 0.08)', // Thin white stroke
  success:       '#22c55e',
  warning:       '#eab308',
  danger:        '#ef4444',
} as const;

export const Typography = {
  fontSans: '"Inter", system-ui, sans-serif',
  fontMono: '"JetBrains Mono", monospace'
} as const;
