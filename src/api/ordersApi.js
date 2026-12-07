import { calculateTotals } from "../utils/cart.js";
import { authorizationHeader } from "./accountApi.js";
import { apiBase, ApiError, requestJson } from "./client.js";

function orderHistoryKey(session) {
  return "shop.orders." + (session?.user.id ?? "guest");
}

function readOrders(key) {
  return JSON.parse(localStorage.getItem(key) ?? "[]");
}

export async function submitOrder(order, lines, session) {
  const auth = authorizationHeader(session);
  if (apiBase) {
    return requestJson(apiBase + "/orders", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...auth },
      body: JSON.stringify(order),
    });
  }

  const created = {
    id: "ORD-" + crypto.randomUUID().slice(0, 8).toUpperCase(),
    createdAt: new Date().toISOString(),
    ...calculateTotals(lines, order.promoCode),
  };
  const entry = {
    ...created,
    topic: order.topic,
    items: lines.map(({ id, qty, product }) => ({ productId: id, qty, title: product.title })),
  };
  const key = orderHistoryKey(session);
  localStorage.setItem(key, JSON.stringify([entry, ...readOrders(key)]));
  return created;
}

export async function getOrderHistory(session, signal) {
  if (!session) throw new ApiError(401, { message: "Войдите, чтобы посмотреть историю заявок." });
  const headers = authorizationHeader(session);

  return apiBase
    ? requestJson(apiBase + "/orders", { headers, signal })
    : readOrders(orderHistoryKey(session));
}
