import { defineConfig } from "tsdown";

export default defineConfig({
  platform: "neutral",
  // Check the published package: fail the build on publint warnings and type problems
  publint: true,
  attw: { profile: "esm-only", level: "error" },
  failOnWarn: true,
});
