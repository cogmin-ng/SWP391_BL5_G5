import { useMemo, useSyncExternalStore } from "react";
import { GatewayContext } from "../shared/hooks/GatewayContext.js";
import { createMockGateway } from "../../mocks/implementations/createMockGateway.js";
function browserStorage() {
  try {
    return globalThis.localStorage;
  } catch {
    return undefined;
  }
}
let defaultGateway;
function getDemoGateway() {
  defaultGateway ??= createMockGateway("guest", { rememberStorage: browserStorage() });
  return defaultGateway;
}

export function AppProviders({ children, gateway = getDemoGateway() }) {
  const revision = useSyncExternalStore(gateway.subscribe, gateway.getSnapshot);
  const value = useMemo(
    () => ({ gateway, revision, user: gateway.session() }),
    [gateway, revision],
  );
  return (
    <GatewayContext.Provider value={value}>{children}</GatewayContext.Provider>
  );
}
