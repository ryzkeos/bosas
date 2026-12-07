export const API_BASE_URL: string = (import.meta.env.VITE_API_URL as string | undefined) || '/api';
export const REQUEST_TIMEOUT_MS = 15000;
export const DEBOUNCE_MS = 300;
export const REFRESH_MS = 6000;
export const THEME_STORAGE_KEY = 'next_patient_theme';
export const APP_NAME = 'Next Patient';
