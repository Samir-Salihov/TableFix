export const validateEmail = (value: string): string | null => {
  const trimmed = value.trim();
  if (!trimmed) {
    return "required";
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
    return "invalidEmail";
  }
  return null;
};

export const validatePassword = (value: string): string | null => {
  if (!value) {
    return "required";
  }
  if (value.length < 8) {
    return "minLength";
  }
  return null;
};

export const validateName = (value: string): string | null => {
  if (!value.trim()) {
    return "required";
  }
  return null;
};

export const validateAssigneeName = (value: string): string | null => {
  if (!value.trim()) {
    return "required";
  }
  if (value.trim().length < 2) {
    return "minLength";
  }
  return null;
};

export const validateUrl = (value: string): string | null => {
  if (!value.trim()) {
    return null;
  }
  try {
    new URL(value);
    return null;
  } catch {
    return "invalidUrl";
  }
};
