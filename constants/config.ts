// CDP Configuration for embedded wallet integration
export const CDP_CONFIG = {
  projectId: process.env.EXPO_PUBLIC_CDP_PROJECT_ID || '',
  basePath: process.env.EXPO_PUBLIC_CDP_BASE_PATH || '',
  createAccountOnLogin: process.env.EXPO_PUBLIC_CDP_CREATE_ACCOUNT_TYPE || 'single',
  useMock: process.env.EXPO_PUBLIC_CDP_USE_MOCK === "true",
};