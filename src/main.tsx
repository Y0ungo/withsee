import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { App } from "./App";
import { StoreProvider } from "./state/store";
import "./styles.css";

// 예전 시연본이 이 탭에 남겼을 수 있는 AI 키·모델 값을 지운다 (지금은 외부 AI를 쓰지 않는다).
for (const k of Object.keys(sessionStorage)) if (k.startsWith("withsee.claude")) sessionStorage.removeItem(k);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <StoreProvider>
      <App />
    </StoreProvider>
  </StrictMode>,
);
