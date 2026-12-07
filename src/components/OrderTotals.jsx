import { calculateTotals } from "../utils/cart.js";
import { formatPrice } from "../utils/productUtils.js";

export default function OrderTotals({ lines, promo }) {
  const { subtotal, discount, total } = calculateTotals(lines, promo);

  return (
    <div className="order-totals">
      <p>Товары: {formatPrice(subtotal)}</p>
      {discount > 0 && <p>Скидка {promo}: −{formatPrice(discount)}</p>}
      <p><strong>Итого: {formatPrice(total)}</strong></p>
    </div>
  );
}
