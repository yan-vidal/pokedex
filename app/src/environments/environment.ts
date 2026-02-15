export const environment = {
  production: process.env['NODE_ENV'] === 'production',
  apiUrl: process.env['NG_APP_API_URL'] || `http://${window.location.hostname}:3000/api`
};
