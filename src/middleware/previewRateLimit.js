function createPreviewRateLimit({ limitPerMinute = 10 }) {
  const buckets = new Map();

  function cleanup(now) {
    for (const [key, entry] of buckets.entries()) {
      if (now - entry.windowStartMs > 60_000) buckets.delete(key);
    }
  }

  return function previewRateLimit(req, res, next) {
    const now = Date.now();
    cleanup(now);
    const key = req.ip || req.socket?.remoteAddress || "unknown";
    let entry = buckets.get(key);
    if (!entry || now - entry.windowStartMs > 60_000) {
      entry = { windowStartMs: now, count: 0 };
      buckets.set(key, entry);
    }
    entry.count += 1;
    if (entry.count > limitPerMinute) {
      return res.status(429).json({
        error: {
          code: "RATE_LIMITED",
          message: "미리보기 요청 한도를 초과했습니다. 잠시 후 다시 시도해 주세요.",
          details: {},
          requestId: res.getHeader("x-request-id"),
        },
      });
    }
    return next();
  };
}

module.exports = { createPreviewRateLimit };
