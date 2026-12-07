import { authorizationHeader } from "./accountApi.js";
import { apiBase, requestJson } from "./client.js";

export function getProducts(signal) {
  const path = apiBase ? apiBase + "/products" : "/products.json";
  return requestJson(path, { signal });
}

export async function createProduct(product, session) {
  return requestJson(apiBase + "/products", {
    method: "POST",
    headers: { "Content-Type": "application/json", ...authorizationHeader(session) },
    body: JSON.stringify(product),
  });
}

export async function getProductById(productId, signal) {
  if (!/^[1-9]\d*$/.test(productId) || !Number.isSafeInteger(Number(productId))) return null;

  if (!apiBase) {
    const products = await getProducts(signal);
    return products.find((product) => product.id === Number(productId)) ?? null;
  }

  try {
    return await requestJson(apiBase + "/products/" + productId, { signal });
  } catch (error) {
    if (error.status === 404) return null;
    throw error;
  }
}
