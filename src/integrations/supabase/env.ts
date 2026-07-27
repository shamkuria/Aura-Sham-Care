type RuntimeEnvValue = string | boolean | undefined;
type RuntimeEnv = Record<string, RuntimeEnvValue>;

function firstDefined(...values: Array<RuntimeEnvValue>): string | undefined {
  for (const value of values) {
    if (typeof value === 'string' && value.trim().length > 0) {
      return value;
    }
  }

  return undefined;
}

function readRuntimeEnv(): RuntimeEnv {
  const clientEnv = typeof import.meta !== 'undefined' && 'env' in import.meta
    ? (import.meta.env as RuntimeEnv)
    : {};
  const processEnv = typeof process !== 'undefined' && process.env
    ? (process.env as RuntimeEnv)
    : {};

  return {
    ...processEnv,
    ...clientEnv,
  };
}

export function getSupabaseEnv() {
  const runtimeEnv = readRuntimeEnv();

  const url = firstDefined(
    runtimeEnv['VITE_SUPABASE_URL'],
    runtimeEnv['SUPABASE_URL'],
  );

  const publishableKey = firstDefined(
    runtimeEnv['VITE_SUPABASE_PUBLISHABLE_KEY'],
    runtimeEnv['VITE_SUPABASE_ANON_KEY'],
    runtimeEnv['SUPABASE_PUBLISHABLE_KEY'],
    runtimeEnv['SUPABASE_ANON_KEY'],
  );

  const serviceRoleKey = firstDefined(
    runtimeEnv['SUPABASE_SERVICE_ROLE_KEY'],
    runtimeEnv['SUPABASE_SECRET_KEY'],
    runtimeEnv['VITE_SUPABASE_SERVICE_ROLE_KEY'],
    runtimeEnv['VITE_SUPABASE_SECRET_KEY'],
  );

  return {
    url,
    publishableKey,
    serviceRoleKey,
    isConfigured: Boolean(url && publishableKey),
  };
}
