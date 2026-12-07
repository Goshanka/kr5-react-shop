import { useState } from "react";
import { Link } from "react-router-dom";
import { getProducts } from "../api/productsApi.js";
import OrderTotals from "../components/OrderTotals.jsx";
import ResourceState from "../components/ResourceState.jsx";
import { useResource } from "../hooks/useResource.js";
import { cartLines, maxQuantity, promoCode } from "../utils/cart.js";
import { formatPrice } from "../utils/productUtils.js";

function PromoForm({ promo, setPromo }) {
  const [input, setInput] = useState(promo);
  const [message, setMessage] = useState(promo ? "Промокод применён: скидка 10%." : "");

  function apply(event) {
    event.preventDefault();
    const code = input.trim().toUpperCase();
    setPromo(code === promoCode ? code : "");
    setMessage(code === promoCode ? "Промокод применён: скидка 10%." : "Промокод не найден.");
  }

  return (
    <form className="promo-form" onSubmit={apply}>
      <label htmlFor="promo-input">Промокод</label>
      <input id="promo-input" className="order-form__input" value={input}
        onChange={(event) => setInput(event.target.value)} />
      <button className="button button--secondary" type="submit">Применить</button>
      <p className="form-status" role="status">{message}</p>
    </form>
  );
}

function CartContents({ cart }) {
  const resource = useResource(getProducts);
  const { items, promo, setPromo, changeQuantity, remove, clear } = cart;

  return (
    <ResourceState resource={resource}>
      {(products) => {
        const lines = cartLines(items, products);
        const available = lines.filter(({ product }) => product?.isAvailable);
        const canOrder = available.length === lines.length;
        return (
          <>
            <ul id="cart-list">
              {lines.map(({ id, qty, product }) => {
                const title = product?.title ?? "Товар №" + id;
                return (
                  <li className="cart-item" key={id}>
                    <span className="cart-item__title">
                      {product ? <Link to={"/catalog/" + id}>{title}</Link> : title}
                      {!product?.isAvailable && <small> · Недоступен</small>}
                    </span>
                    <button className="button button--secondary" type="button"
                      aria-label={"Уменьшить количество: " + title} onClick={() => changeQuantity(id, -1)}>−</button>
                    <span>{qty} шт.</span>
                    <button className="button button--secondary" type="button" disabled={!product?.isAvailable || qty >= maxQuantity}
                      aria-label={"Увеличить количество: " + title} onClick={() => changeQuantity(id, 1)}>+</button>
                    <span>{product?.isAvailable ? formatPrice(product.price * qty) : "—"}</span>
                    <button className="button button--secondary" type="button"
                      aria-label={"Удалить: " + title} onClick={() => remove(id)}>Удалить</button>
                  </li>
                );
              })}
            </ul>
            {!canOrder && <p role="status">Удалите недоступные товары, чтобы оформить заявку.</p>}
            {available.length > 0 && <PromoForm promo={promo} setPromo={setPromo} />}
            <OrderTotals lines={available} promo={promo} />
            <div className="order-form__actions">
              {canOrder && <Link className="button button--primary" to="/order?from=cart">Оформить заявку</Link>}
              <button className="button button--secondary" type="button" onClick={clear}>Очистить корзину</button>
            </div>
          </>
        );
      }}
    </ResourceState>
  );
}

export default function CartPage({ cart }) {
  return (
    <section className="section">
      <h1>Корзина</h1>
      {cart.items.length > 0 ? <CartContents cart={cart} /> : <p>Ваша корзина пуста.</p>}
      <p><Link to="/catalog">Перейти в каталог</Link></p>
    </section>
  );
}
