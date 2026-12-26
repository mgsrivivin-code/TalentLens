export const API_URL = (import.meta.env.VITE_API_URL || "http://localhost:5000/api").replace(/\/$/, "");

export async function apiRequest<T>(path: string, init?: RequestInit): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_URL}${path}`, init);
  } catch {
    throw new Error(`Unable to connect to the backend at ${API_URL}. Check that it is running.`);
  }
  const data = (await response.json().catch(() => null)) as (T & { success?: boolean; message?: string }) | null;
  if (!data) throw new Error("The backend returned an invalid response.");
  if (!response.ok || data.success === false) {
    throw new Error(data.message || `Request failed with status ${response.status}.`);
  }
  return data;
}
