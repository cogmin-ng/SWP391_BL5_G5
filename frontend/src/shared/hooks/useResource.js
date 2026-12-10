import { useCallback, useEffect, useState } from "react";
import { useGateway } from "./GatewayContext.js";
const loading = { status: "loading", data: null };
/** Reads only the injected contract; ignores stale requests after navigation. */
export function useResource(method, ...args) {
  const { gateway, revision } = useGateway();
  const key = JSON.stringify(args);
  const [state, setState] = useState(null);
  const [retry, setRetry] = useState(0);
  const reload = useCallback(() => setRetry((v) => v + 1), []);
  useEffect(() => {
    if (!method) return;
    let active = true;
    const request = { gateway, method, key, retry };
    Promise.resolve()
      .then(() => {
        if (active) return gateway[method](...JSON.parse(key));
      })
      .then((data) => {
        if (active) setState({ request, status: "ready", data });
      })
      .catch((error) => {
        if (active)
          setState({
            request,
            status: error.code || "error",
            error: error.message,
            data: null,
          });
      });
    return () => {
      active = false;
    };
  }, [gateway, method, key, revision, retry]);
  const request = state?.request;
  const current = request?.gateway === gateway && request.method === method
    && request.key === key && request.retry === retry;
  return {
    ...(current ? { status: state.status, data: state.data, error: state.error } : loading),
    reload,
  };
}
