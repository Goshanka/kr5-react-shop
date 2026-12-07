export const promoCode = "SOFA10";
export const maxQuantity = 99;

export function readStorage(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function writeStorage(key, value) {
  try {
    if (value === null) localStorage.removeItem(key);
    else localStorage.setItem(key, value);
  } catch {}
}

export function readCart() {
  try {
    const entries = JSON.parse(readStorage("cart"));
    if (!Array.isArray(entries)) return [];

    const quantities = new Map();
    for (const { id, qty } of entries.filter(Boolean)) {
      if (
        Number.isSafeInteger(id) &&
        id > 0 &&
        Number.isSafeInteger(qty) &&
        qty > 0
      ) {
        quantities.set(
          id,
          Math.min(maxQuantity, (quantities.get(id) ?? 0) + qty),
        );
      }
    }
    return Array.from(quantities, ([id, qty]) => ({ id, qty }));
  } catch {
    return [];
  }
}

export function cartLines(cart, products) {
  const byId = new Map(products.map((product) => [product.id, product]));
  return cart.map((entry) => ({ ...entry, product: byId.get(entry.id) }));
}

export function calculateTotals(lines, promo) {
  const subtotal = lines.reduce(
    (sum, { product, qty }) => sum + product.price * qty,
    0,
  );
  const discount = promo === promoCode ? Math.round(subtotal * 0.1) : 0;
  return { subtotal, discount, total: subtotal - discount };
}
