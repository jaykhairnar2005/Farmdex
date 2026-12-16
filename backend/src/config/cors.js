const DEFAULT_DEV_ORIGINS = ['http://localhost:5173', 'http://127.0.0.1:5173'];
const PRODUCTION_FRONTEND_ORIGINS = [
  'https://farmdex-agro.vercel.app',
  'https://farmdex-drab.vercel.app',
];

function normalizeOrigin(origin) {
  return typeof origin === 'string' ? origin.trim().replace(/\/+$/, '') : '';
}

/**
 * Builds the deduplicated CORS allowlist from defaults + CLIENT_URL / CORS_ORIGINS env vars.
 * Supports comma-separated origins so both old/new Vercel domains and localhost remain functional.
 */
export function getAllowedOrigins() {
  const envRaw = [process.env.CLIENT_URL, process.env.CORS_ORIGINS]
    .filter(Boolean)
    .join(',');

  const envOrigins = envRaw
    .split(',')
    .map(normalizeOrigin)
    .filter(Boolean);

  const defaults =
    process.env.NODE_ENV === 'production'
      ? PRODUCTION_FRONTEND_ORIGINS
      : [...DEFAULT_DEV_ORIGINS, ...PRODUCTION_FRONTEND_ORIGINS];

  return [...new Set([...defaults, ...envOrigins])];
}

export const corsOptions = {
  origin(origin, callback) {
    // Allow requests without an Origin header (health probes, curl, server-to-server)
    if (!origin) return callback(null, true);

    const normalized = normalizeOrigin(origin);
    const allowed = getAllowedOrigins();

    if (allowed.includes(normalized)) {
      return callback(null, true);
    }

    // Omit CORS headers for disallowed origins without triggering a 500 error
    return callback(null, false);
  },
  credentials: true,
  methods: ['GET', 'HEAD', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
};
