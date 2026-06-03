const path = require("node:path");

function readRequiredEnv(name) {
  const value = process.env[name];
  if (!value || !value.trim()) {
    throw new Error(`[config] Missing required env: ${name}`);
  }
  return value.trim();
}

function readOptionalEnv(name, fallback) {
  const value = process.env[name];
  if (!value || !value.trim()) return fallback;
  return value.trim();
}

function readPositiveInt(name, fallback) {
  const value = readOptionalEnv(name, String(fallback));
  const parsed = Number(value);
  if (!Number.isInteger(parsed) || parsed <= 0) {
    throw new Error(`[config] ${name} must be a positive integer`);
  }
  return parsed;
}

function loadConfig() {
  const nodeEnv = readOptionalEnv("NODE_ENV", "development");
  const isProduction = nodeEnv === "production";
  const jwtSecret = isProduction
    ? readRequiredEnv("JWT_SECRET")
    : readOptionalEnv("JWT_SECRET", "morroway-dev-secret-change-me");

  const jwtExpiresIn = readOptionalEnv("JWT_EXPIRES_IN", "3600");
  const jwtExpiresInSeconds = readPositiveInt("JWT_EXPIRES_IN", Number(jwtExpiresIn));
  const databasePath = readOptionalEnv(
    "DATABASE_PATH",
    path.join(__dirname, "..", "data", "morroway.db"),
  );
  const port = readPositiveInt("PORT", 4173);
  const plannerMode = readOptionalEnv("PLANNER_MODE", "rule");
  if (!["rule", "llm", "hybrid"].includes(plannerMode)) {
    throw new Error("[config] PLANNER_MODE must be rule, llm, or hybrid");
  }

  return {
    nodeEnv,
    isProduction,
    port,
    ai: {
      plannerMode,
      provider: readOptionalEnv("LLM_PROVIDER", "ollama"),
      baseUrl: readOptionalEnv("LLM_BASE_URL", "http://127.0.0.1:11434/v1"),
      model: readOptionalEnv("LLM_MODEL", "llama3.2"),
      apiKey: readOptionalEnv("LLM_API_KEY", ""),
      timeoutMs: readPositiveInt("LLM_TIMEOUT_MS", 15000),
      maxRetries: readPositiveInt("LLM_MAX_RETRIES", 1),
      previewRateLimitPerMinute: readPositiveInt("PREVIEW_RATE_LIMIT_PER_MINUTE", 10),
    },
    auth: {
      jwtSecret,
      jwtExpiresInSeconds,
      issuer: readOptionalEnv("JWT_ISSUER", "morroway-runtime"),
      audience: readOptionalEnv("JWT_AUDIENCE", "morroway-web"),
    },
    db: {
      databasePath,
    },
  };
}

module.exports = { loadConfig };
