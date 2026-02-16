const getEnv = (key: string): string | undefined => {
  try {
    return (process as any).env[key];
  } catch {
    return undefined;
  }
};

export const environment = {
  production: getEnv('NODE_ENV') === 'production',
  apiUrl: getEnv('NG_APP_API_URL') || `http://${typeof window !== 'undefined' ? window.location.hostname : 'localhost'}:3000/api`
};
