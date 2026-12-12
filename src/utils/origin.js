/** Origin diizinkan bila kosong, ada di daftar, atau sama dengan host server sendiri. */
export const isOriginAllowed = ({ origin, host, allowed = [] }) => {
  if (!origin) return true;
  if (allowed.includes(origin)) return true;

  try {
    return Boolean(host) && new URL(origin).host === host;
  } catch {
    return false;
  }
};
