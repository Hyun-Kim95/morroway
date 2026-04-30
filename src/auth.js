const jwt = require("jsonwebtoken");

let authConfig = {
  jwtSecret: "morroway-dev-secret-change-me",
  jwtExpiresInSeconds: 3600,
  issuer: "morroway-runtime",
  audience: "morroway-web",
};

function setAuthConfig(nextConfig) {
  authConfig = { ...authConfig, ...nextConfig };
}

function signAccessToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      displayName: user.displayName,
    },
    authConfig.jwtSecret,
    {
      issuer: authConfig.issuer,
      audience: authConfig.audience,
      expiresIn: authConfig.jwtExpiresInSeconds,
    },
  );
}

function verifyAccessToken(token) {
  return jwt.verify(token, authConfig.jwtSecret, {
    issuer: authConfig.issuer,
    audience: authConfig.audience,
  });
}

module.exports = { signAccessToken, verifyAccessToken, setAuthConfig };
