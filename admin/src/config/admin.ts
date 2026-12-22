export const adminConfig = {
  brandName: 'ACONFLEX®',
  portalLabel: 'Executive Console',
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL || '/api/v1',
  basePath: import.meta.env.VITE_BASE_PATH || '/admin/',
} as const;
