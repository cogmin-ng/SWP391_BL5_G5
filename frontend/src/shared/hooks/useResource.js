import { useCallback, useEffect, useState } from "react";
import { useGateway } from "./GatewayContext.js";
/** Reads only the injected contract; ignores stale requests after navigation. */
export function useResource(method, ...args) {
  const { gateway, revision } = useGateway();
  const key = JSON.stringify(args);
  const [state, setState] = useState({ status: "loading", data: null });
  const [retry, setRetry] = useState(0);
  const reload = useCallback(() => setRetry((v) => v + 1), []);
  useEffect(() => {
    let active = true;
    gateway[method](...JSON.parse(key))
      .then((data) => {
        if (active) setState({ status: "ready", data });
      })
      .catch((error) => {
        if (active)
          setState({
            status: error.code || "error",
            error: error.message,
            data: null,
          });
      });
    return () => {
      active = false;
    };
  }, [gateway, method, key, revision, retry]);
  return { ...state, reload };
}
