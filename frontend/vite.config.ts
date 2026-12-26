import { defineConfig, loadEnv } from "vite";

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "STUDYFLOW_");
  const proxy = { "/api": env.STUDYFLOW_API_TARGET || "http://127.0.0.1:8000" };
  return { server: { proxy }, preview: { proxy } };
});
