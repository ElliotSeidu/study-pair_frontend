import { useCallback, useEffect, useState } from "react";

/**
 * Runs a (sync or async) loader and exposes the loading / error / ready states
 * every screen renders. Today the data layer is synchronous (localStorage + mock
 * data) so `loading` lasts a single frame; once real API calls replace it the
 * same states drive skeletons and the retry UI without touching the screens.
 *
 * `load` must be referentially stable (module-level fn or useCallback).
 */
export function useLoader(load) {
  const [state, setState] = useState({ status: "loading", data: undefined, error: null });

  const run = useCallback(async () => {
    try {
      const data = await load();
      setState({ status: "ready", data, error: null });
    } catch (error) {
      setState({ status: "error", data: undefined, error });
    }
  }, [load]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    run();
  }, [run]);

  const reload = useCallback(() => {
    setState((s) => ({ ...s, status: "loading" }));
    run();
  }, [run]);

  return { ...state, reload, setData: (data) => setState({ status: "ready", data, error: null }) };
}
