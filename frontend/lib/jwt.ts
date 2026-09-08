export const getJwtExpiryMs = (token: string): number | null => {
  try {
    const payload = token.split(".")[1];
    if (!payload) {
      return null;
    }

    const decoded = JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/"))) as {
      exp?: number;
    };

    if (typeof decoded.exp !== "number") {
      return null;
    }

    return decoded.exp * 1000;
  } catch {
    return null;
  }
};

export const isJwtExpired = (token: string, skewMs = 60_000): boolean => {
  const expiry = getJwtExpiryMs(token);
  if (expiry === null) {
    return true;
  }

  return Date.now() >= expiry - skewMs;
};
