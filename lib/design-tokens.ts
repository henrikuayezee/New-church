export const designTokens = {
  // Colors - Church theme with professional appearance
  colors: {
    primary: {
      50: 'rgb(245, 245, 255)',
      100: 'rgb(233, 233, 255)',
      200: 'rgb(211, 211, 255)',
      300: 'rgb(177, 177, 255)',
      400: 'rgb(131, 131, 255)',
      500: 'rgb(79, 70, 229)', // Primary brand color
      600: 'rgb(67, 56, 202)',
      700: 'rgb(55, 48, 163)',
      800: 'rgb(49, 46, 129)',
      900: 'rgb(42, 40, 102)',
      950: 'rgb(30, 27, 75)',
    },
    secondary: {
      50: 'rgb(248, 250, 252)',
      100: 'rgb(241, 245, 249)',
      200: 'rgb(226, 232, 240)',
      300: 'rgb(203, 213, 225)',
      400: 'rgb(148, 163, 184)',
      500: 'rgb(100, 116, 139)',
      600: 'rgb(71, 85, 105)',
      700: 'rgb(51, 65, 85)',
      800: 'rgb(30, 41, 59)',
      900: 'rgb(15, 23, 42)',
      950: 'rgb(2, 6, 23)',
    },
    success: 'rgb(34, 197, 94)',
    warning: 'rgb(245, 158, 11)',
    error: 'rgb(239, 68, 68)',
    info: 'rgb(59, 130, 246)',
  },

  // Typography
  typography: {
    fontFamily: {
      sans: ['Inter', 'system-ui', 'sans-serif'],
      mono: ['JetBrains Mono', 'monospace'],
    },
    fontSize: {
      xs: ['0.75rem', { lineHeight: '1rem' }],
      sm: ['0.875rem', { lineHeight: '1.25rem' }],
      base: ['1rem', { lineHeight: '1.5rem' }],
      lg: ['1.125rem', { lineHeight: '1.75rem' }],
      xl: ['1.25rem', { lineHeight: '1.75rem' }],
      '2xl': ['1.5rem', { lineHeight: '2rem' }],
      '3xl': ['1.875rem', { lineHeight: '2.25rem' }],
      '4xl': ['2.25rem', { lineHeight: '2.5rem' }],
      '5xl': ['3rem', { lineHeight: '1' }],
    },
    fontWeight: {
      normal: '400',
      medium: '500',
      semibold: '600',
      bold: '700',
    },
  },

  // Spacing
  spacing: {
    xs: '0.5rem',   // 8px
    sm: '0.75rem',  // 12px
    md: '1rem',     // 16px
    lg: '1.5rem',   // 24px
    xl: '2rem',     // 32px
    '2xl': '3rem',  // 48px
    '3xl': '4rem',  // 64px
    '4xl': '6rem',  // 96px
  },

  // Border radius
  borderRadius: {
    none: '0',
    sm: '0.25rem',
    md: '0.375rem',
    lg: '0.5rem',
    xl: '0.75rem',
    full: '9999px',
  },

  // Shadows
  boxShadow: {
    sm: '0 1px 2px 0 rgba(0, 0, 0, 0.05)',
    md: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
    lg: '0 10px 15px -3px rgba(0, 0, 0, 0.1), 0 4px 6px -2px rgba(0, 0, 0, 0.05)',
    xl: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
  },

  // Component-specific tokens
  components: {
    header: {
      height: '4rem', // 64px
      background: 'rgb(255, 255, 255)',
      borderColor: 'rgb(226, 232, 240)',
    },
    sidebar: {
      width: '16rem', // 256px
      collapsedWidth: '4rem', // 64px
      background: 'rgb(248, 250, 252)',
      borderColor: 'rgb(226, 232, 240)',
    },
    card: {
      background: 'rgb(255, 255, 255)',
      borderColor: 'rgb(226, 232, 240)',
      shadow: '0 1px 3px 0 rgba(0, 0, 0, 0.1), 0 1px 2px 0 rgba(0, 0, 0, 0.06)',
    },
    button: {
      height: {
        sm: '2rem',   // 32px
        md: '2.5rem', // 40px
        lg: '3rem',   // 48px
      },
      padding: {
        sm: '0.5rem 1rem',
        md: '0.75rem 1.5rem',
        lg: '1rem 2rem',
      },
    },
  },

  // Breakpoints
  breakpoints: {
    sm: '640px',
    md: '768px',
    lg: '1024px',
    xl: '1280px',
    '2xl': '1536px',
  },

  // Z-index scale
  zIndex: {
    dropdown: 1000,
    sticky: 1020,
    fixed: 1030,
    modalBackdrop: 1040,
    modal: 1050,
    popover: 1060,
    tooltip: 1070,
  },
} as const;

// Helper functions for accessing tokens
export const getSpacing = (size: keyof typeof designTokens.spacing) => designTokens.spacing[size];
export const getColor = (color: string) => {
  // Helper to get color values, e.g., getColor('primary.500')
  const [colorName, shade] = color.split('.');
  if (shade && colorName in designTokens.colors) {
    const colorGroup = designTokens.colors[colorName as keyof typeof designTokens.colors];
    if (typeof colorGroup === 'object' && shade in colorGroup) {
      return (colorGroup as any)[shade];
    }
  }
  return color;
};