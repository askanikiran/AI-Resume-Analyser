import api from "../services/api";

type Result = { id: string; cached?: boolean };

// Called only on the explicit Analyse / Reanalyse action, with the data-use
// notice beside it. Never submit automatically when selecting a file.
export function useAnalysis() {
  async function submit(
    url: string,
    body: FormData | { text: string },
    signal: AbortSignal,
  ) {
    let payload: FormData | { text: string; confirmedEligible: true };
    if (body instanceof FormData) {
      body.set("confirmedEligible", "true");
      payload = body;
    } else {
      payload = { ...body, confirmedEligible: true };
    }
    return (await api.post<Result>(url, payload, { signal, timeout: 90000 })).data;
  }
  return { submit };
}
