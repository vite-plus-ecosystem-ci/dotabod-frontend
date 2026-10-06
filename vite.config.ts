import { randomUUID } from "node:crypto";

import { cloudflare } from "@cloudflare/vite-plugin";
import { sentryVitePlugin } from "@sentry/vite-plugin";
import vinext from "vinext";
import { defineConfig, lazyPlugins } from "vite-plus";

import oxfmtConfig from "./oxfmt.config.ts";

export default defineConfig({
  staged: {
    "*": "vp check --fix",
  },
  fmt: oxfmtConfig,
  lint: {
    rules: {
      "vite-plus/prefer-vite-plus-imports": "error",
      "vite-plus/vitest-matcher-types": "error",
    },
    jsPlugins: [{ name: "vite-plus", specifier: "vite-plus/oxlint-plugin" }],
    options: { typeAware: true, typeCheck: true },
  },
  build: {
    // Hidden maps leave no sourceMappingURL in the bundle. Sentry matches them to
    // Stack frames by the debug ID the plugin below injects.
    sourcemap: "hidden",
  },
  // HTML references hashed assets, so a new build must never serve a prior build's HTML.
  define: { "process.env.DOTABOD_PAGE_CACHE_VERSION": JSON.stringify(randomUUID()) },
  legacy: {
    inconsistentCjsInterop: true,
  },
  plugins: lazyPlugins(() => [
    vinext(),
    cloudflare(),
    // Without SENTRY_AUTH_TOKEN it skips the upload but still deletes the maps,
    // So a build never deploys them as public assets.
    sentryVitePlugin({
      authToken: process.env.SENTRY_AUTH_TOKEN,
      org: "mgates-llc",
      project: "dotabod-frontend",
      // The release withSentryConfig in next.config.mjs stamps on events. Both fall
      // Back to the git commit SHA when this is unset.
      release: { name: process.env.NEXT_PUBLIC_VERCEL_GIT_COMMIT_SHA },
      sourcemaps: { delete: true },
    }),
  ]),
  resolve: {
    alias: {
      "@ant-design/cssinjs": "@ant-design/cssinjs/lib",
    },
  },
});
