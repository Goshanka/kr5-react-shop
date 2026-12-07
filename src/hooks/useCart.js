import { useEffect, useState } from "react";
import { maxQuantity, promoCode, readCart, readStorage, writeStorage } from "../utils/cart.js";

export function useCart() {
  const [items, setItems] = useState(readCart);
  const [promo, setPromo] = useState(() => readStorage("promoApplied") === "1" ? promoCode : "");
  const count = items.reduce((sum, item) => sum + item.qty, 0);

  useEffect(() => writeStorage("cart", JSON.stringify(items)), [items]);
  useEffect(() => writeStorage("promoApplied", promo ? "1" : null), [promo]);

  function changeQuantity(id, delta) {
    setItems((current) => {
      const item = current.find((entry) => entry.id === id);
      if (!item) return delta > 0 ? [...current, { id, qty: 1 }] : current;

      const qty = Math.min(maxQuantity, item.qty + delta);
      return current.map((entry) => entry.id === id ? { id, qty } : entry)
        .filter((entry) => entry.qty > 0);
    });
  }

  function remove(id) {
    setItems((current) => current.filter((entry) => entry.id !== id));
  }

  function clear() {
    setItems([]);
    setPromo("");
  }

  function completeOrder(orderedItems) {
    setItems((current) => current.map((entry) => {
      const ordered = orderedItems.find((item) => item.productId === entry.id);
      return { ...entry, qty: entry.qty - (ordered?.qty ?? 0) };
    }).filter((entry) => entry.qty > 0));
    setPromo("");
  }

  return { items, promo, count, setPromo, changeQuantity, remove, clear, completeOrder };
}
