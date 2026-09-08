export interface FilterSteps {
  syntax: boolean;
  gmail_only: boolean;
  junk_pattern: boolean;
  duplicate: boolean;
  smtp: boolean;
}

export interface FilterConfig {
  steps: FilterSteps;
  custom_junk_patterns: string[];
  domain_whitelist: string[];
  domain_blacklist: string[];
}

export interface FilterTemplate {
  id: string;
  user_id: string | null;
  name: string;
  description: string | null;
  config: FilterConfig;
  is_global: boolean;
  created_at: string;
}

export interface TemplateListMeta {
  total: number;
}

export const DEFAULT_FILTER_CONFIG: FilterConfig = {
  steps: {
    syntax: true,
    gmail_only: true,
    junk_pattern: true,
    duplicate: true,
    smtp: true,
  },
  custom_junk_patterns: [],
  domain_whitelist: [],
  domain_blacklist: [],
};
