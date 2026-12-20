import { defineConfig, type Plugin } from "vite";
import react from "@vitejs/plugin-react";

// 배포본에는 콘텐츠 보안 정책(CSP)을 넣어, 이 사이트 자신 말고는 어디로도 연결(fetch 등)하지 못하게 막는다.
// 함께봄은 외부 AI·서버를 부르지 않는 시연용 프로토타입이다.
const CSP =
  "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data:; connect-src 'self'; form-action 'none'; base-uri 'self'; object-src 'none'";

function contentSecurityPolicy(): Plugin {
  return {
    name: "withsee-csp",
    apply: "build",
    transformIndexHtml(html) {
      return html.replace("<head>", `<head>\n    <meta http-equiv="Content-Security-Policy" content="${CSP}" />`);
    },
  };
}

// GitHub Pages에 올릴 때는 저장소 이름이 경로가 되므로 base를 맞춘다.
export default defineConfig({
  plugins: [react(), contentSecurityPolicy()],
  base: process.env.GITHUB_PAGES ? "/withsee/" : "/",
});
