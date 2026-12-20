import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// GitHub Pages에 올릴 때는 저장소 이름이 경로가 되므로 base를 맞춘다.
export default defineConfig({
  plugins: [react()],
  base: process.env.GITHUB_PAGES ? "/withsee/" : "/",
});
