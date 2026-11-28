import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import "./index.css";
import { redirectToCorrectHost } from "./setup/host-redirect";
import { RoutesManager } from "./setup/routes-manager";
import { AuthProvider } from "./modules/management/auth/auth-context";
import { ToastProvider } from "./shared/components/toast/toast-context";

if (!redirectToCorrectHost()) {
  createRoot(document.getElementById("root")!).render(
    <StrictMode>
      <BrowserRouter basename={import.meta.env.BASE_URL}>
        <AuthProvider>
          <ToastProvider>
            <RoutesManager />
          </ToastProvider>
        </AuthProvider>
      </BrowserRouter>
    </StrictMode>,
  );
}
