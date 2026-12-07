export const apiBase = (import.meta.env.VITE_API_BASE_URL ?? "").trim().replace(/\/+$/, "");

export class ApiError extends Error {
  constructor(status, body) {
    super(body?.message || "Сервис недоступен. Попробуйте ещё раз.");
    this.status = status;
    this.fields = body?.fields ?? {};
  }
}

export async function requestJson(path, options) {
  const response = await fetch(path, options);
  if (!response.ok) {
    const body = await response.json().catch(() => null);
    throw new ApiError(response.status, body);
  }
  return response.json();
}
