const { getDefaultConfig } = require('expo/metro-config');
const { withNativeWind } = require('nativewind/metro');

const config = getDefaultConfig(__dirname);

// The browser preview runs SQLite as WebAssembly, which needs these two headers. Phones do not.
config.resolver.assetExts.push('wasm');
const { enhanceMiddleware } = config.server;
config.server.enhanceMiddleware = (middleware, server) => {
  const next = enhanceMiddleware ? enhanceMiddleware(middleware, server) : middleware;
  return (request, response, done) => {
    response.setHeader('Cross-Origin-Embedder-Policy', 'credentialless');
    response.setHeader('Cross-Origin-Opener-Policy', 'same-origin');
    return next(request, response, done);
  };
};

module.exports = withNativeWind(config, { input: './global.css' });
