/** Read a JSON response safely. A non-JSON body (an HTML error page, a crash) becomes a friendly error. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any -- callers read route-specific fields
export async function readJson<T = Record<string, any>>(res: Response): Promise<T & { error?: string; code?: string }> {
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch {
    return {
      error: res.ok ? "Unexpected response. Please try again." : "Something went wrong on our side. Please try again in a moment.",
    } as T & { error?: string };
  }
}
