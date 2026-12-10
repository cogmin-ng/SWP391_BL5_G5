import { useMemo, useSyncExternalStore } from "react";
import { GatewayContext } from "../shared/hooks/GatewayContext.js";
import { createMockGateway } from "../../mocks/implementations/createMockGateway.js";
import { createApiGateway } from "./createApiGateway.js";
function browserStorage() {
  try {
    return globalThis.localStorage;
  } catch {
    return undefined;
  }
}
const configuredMode = import.meta.env.VITE_DATA_MODE || "mock";
const configuredApiBaseUrl =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8080/api/v1";

export function createConfiguredGateway(
  mode = configuredMode,
  { baseUrl = configuredApiBaseUrl, fetchImpl, authProvider } = {},
) {
  if (mode === "mock")
    return createMockGateway("guest", { rememberStorage: browserStorage() });
  if (mode === "api")
    return createApiGateway({ baseUrl, fetchImpl, authProvider });
  throw new Error(`VITE_DATA_MODE không hợp lệ: ${mode}`);
}

let defaultGateway;
function getDefaultGateway() {
  defaultGateway ??= createConfiguredGateway();
  return defaultGateway;
}

export function AppProviders({
  children,
  gateway = getDefaultGateway(),
  dataMode = gateway.mode || "mock",
}) {
  const revision = useSyncExternalStore(gateway.subscribe, gateway.getSnapshot);
  const value = useMemo(
    () => ({ gateway, revision, user: gateway.session(), dataMode }),
    [gateway, revision, dataMode],
  );
  return (
    <GatewayContext.Provider value={value}>{children}</GatewayContext.Provider>
  );
}
