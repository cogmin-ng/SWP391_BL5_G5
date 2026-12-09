import { BrowserRouter } from "react-router-dom";
import { AppProviders } from "./providers.jsx";
import { AppRouter } from "./router.jsx";
import { DevTools } from "./DevTools.jsx";
export function App({ gateway }) {
  return (
    <AppProviders gateway={gateway}>
      <BrowserRouter>
        <AppRouter />
        <DevTools />
      </BrowserRouter>
    </AppProviders>
  );
}
