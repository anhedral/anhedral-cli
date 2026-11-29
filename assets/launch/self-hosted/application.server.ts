export async function readApplicationStatus(_context: unknown) {
  let api = false;
  if (process.env.API_URL) {
    try {
      const response = await fetch(new URL('/api/health', process.env.API_URL), {
        signal: AbortSignal.timeout(5000),
      });
      api = response.ok && (await response.json()).ok === true;
    } catch {
      /* The page stays available during API restarts. */
    }
  }
  return { api, authentication: true, storage: true, payment: false };
}
