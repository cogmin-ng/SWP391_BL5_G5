import { BrowserRouter } from "react-router-dom";
import { AppProviders } from "./providers.jsx";
import { AppRouter } from "./router.jsx";
import { DevTools } from "./DevTools.jsx";
import { useGateway } from "../shared/hooks/GatewayContext.js";

function AppContent() {
  const { dataMode } = useGateway();
  return (
    <>
      <AppRouter />
      {dataMode === "mock" && <DevTools />}
    </>
  );
}

export function App({ gateway }) {
  return (
    <AppProviders gateway={gateway}>
      <BrowserRouter>
        <AppContent />
      </BrowserRouter>
    </AppProviders>
  );
}
