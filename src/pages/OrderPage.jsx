import { useCallback, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { getProductById, getProducts } from "../api/productsApi.js";
import OrderForm from "../components/OrderForm.jsx";
import OrderTotals from "../components/OrderTotals.jsx";
import ResourceState from "../components/ResourceState.jsx";
import { useResource } from "../hooks/useResource.js";
import { cartLines } from "../utils/cart.js";
import { formatPrice } from "../utils/productUtils.js";

function SelectedOrder({ cart, productId, session }) {
  const fromCart = productId === null;
  const [completed, setCompleted] = useState(false);
  const load = useCallback(async (signal) => {
    if (fromCart) return getProducts(signal);
    const product = await getProductById(productId, signal);
    return product ? [product] : [];
  }, [fromCart, productId]);
  const resource = useResource(load);

  return (
    <ResourceState resource={resource} loadingText="Загружаем состав заявки…">
      {(products) => {
        const selection = fromCart ? cart.items : [{ id: Number(productId), qty: 1 }];
        const lines = completed ? [] : cartLines(selection, products);
        const available = lines.filter(({ product }) => product?.isAvailable);
        const blocked = completed || lines.length === 0 || available.length !== lines.length;
        const promo = fromCart ? cart.promo : "";

        function complete(items) {
          if (fromCart) cart.completeOrder(items);
          setCompleted(true);
        }

        return (
          <>
            {available.length > 0 && (
              <div className="order-summary">
                <h2>Состав заявки</h2>
                <ul>
                  {available.map(({ id, qty, product }) => (
                    <li key={id}>{product.title} × {qty} — {formatPrice(product.price * qty)}</li>
                  ))}
                </ul>
                <OrderTotals lines={available} promo={promo} />
              </div>
            )}
            {!completed && blocked && (
              <p role="alert">
                {fromCart ? "Заявка из корзины пуста или содержит недоступные товары. " : "Выбранный товар недоступен. "}
                <Link to={fromCart ? "/cart" : "/catalog"}>{fromCart ? "Вернуться в корзину" : "Перейти в каталог"}</Link>
              </p>
            )}
            <OrderForm lines={available} promo={promo} blocked={blocked} initialTopic="product"
              onSuccess={complete} session={session} />
          </>
        );
      }}
    </ResourceState>
  );
}

export default function OrderPage({ cart, session }) {
  const [params] = useSearchParams();
  const productId = params.get("product");
  const isSelectedOrder = productId !== null || params.get("from") === "cart";

  return (
    <section className="section">
      <h1>Оформить заявку</h1>
      {!session && <p><Link to="/account">Войдите</Link>, чтобы заявка появилась в вашей истории.</p>}
      {isSelectedOrder
        ? <SelectedOrder cart={cart} productId={productId} session={session} />
        : <OrderForm lines={[]} promo="" session={session}
            initialTopic={params.get("topic") === "consultation" ? "consultation" : ""} />}
    </section>
  );
}
