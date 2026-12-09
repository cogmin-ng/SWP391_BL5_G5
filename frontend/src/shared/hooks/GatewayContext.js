import { createContext, useContext } from "react";
export const GatewayContext = createContext(null);
export function useGateway() {
  const value = useContext(GatewayContext);
  if (!value) throw new Error("Missing application data provider");
  return value;
}
