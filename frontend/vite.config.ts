import { defineConfig, loadEnv } from "vite";
import { resolve } from "node:path";

export default defineConfig(({ mode }) => {
  const envDir = resolve(process.cwd(), "..");
  const env = loadEnv(mode, envDir, "STUDYFLOW_");
  const proxy = { "/api": env.STUDYFLOW_API_TARGET || "http://127.0.0.1:8000" };
  return { envDir, server: { proxy }, preview: { proxy } };
});
