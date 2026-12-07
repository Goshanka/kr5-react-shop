import { maxQuantity } from "../utils/cart.js";

export function Availability({ isAvailable }) {
  return (
    <span className={"product-availability " + (isAvailable ? "is-available" : "is-unavailable")}>
      {isAvailable ? "В наличии" : "Нет в наличии"}
    </span>
  );
}

export function AddToCart({ product, quantity, addProduct }) {
  if (!product.isAvailable) return null;
  return (
    <button className="button button--primary" type="button" disabled={quantity >= maxQuantity}
      aria-label={"Добавить в корзину: " + product.title + (quantity ? ", в корзине " + quantity + " шт." : "")}
      onClick={() => addProduct(product)}>
      {quantity ? "В корзине: " + quantity + " шт." : "В корзину"}
    </button>
  );
}
