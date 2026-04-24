/**
 * Use the same hostname as the Angular app (localhost or LAN IP) and backend port 4000.
 */
export function getSocketBaseUrl(): string {
  if (typeof window === 'undefined' || !window.location?.hostname) {
    return 'http://localhost:4000';
  }
  return `${window.location.protocol}//${window.location.hostname}:4000`;
}

export const environment = {
  production: false,
  socketBaseUrl: getSocketBaseUrl(),
};
