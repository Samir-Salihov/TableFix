"use client";

import { useEffect } from "react";

interface LocaleHtmlLangProps {
  locale: string;
}

export const LocaleHtmlLang = ({ locale }: LocaleHtmlLangProps) => {
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  return null;
};
