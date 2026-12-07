import { useCallback } from "react";
import { Link, useParams } from "react-router-dom";
import { getProductById } from "../api/productsApi.js";
import ProductGallery from "../components/ProductGallery.jsx";
import { AddToCart, Availability } from "../components/ProductActions.jsx";
import ResourceState from "../components/ResourceState.jsx";
import { useResource } from "../hooks/useResource.js";
import { categoryNames, formatPrice } from "../utils/productUtils.js";

export default function ProductPage({ cartItems, addProduct }) {
  const { productId } = useParams();
  const load = useCallback((signal) => getProductById(productId, signal), [productId]);
  const resource = useResource(load);

  return (
    <section className="section">
      <p><Link to="/catalog">← Назад в каталог</Link></p>
      <ResourceState resource={resource} loadingText="Загружаем товар…">
        {(product) => product ? (
          <>
            <div className="product-detail">
              <ProductGallery key={product.id} images={product.images} title={product.title} />
              <div className="product-detail__info">
                <h1 className="product-detail__title">{product.title}</h1>
                <p className="product-detail__description">{product.description}</p>
                <p className="product-detail__price">{formatPrice(product.price)}</p>
                <p><Availability isAvailable={product.isAvailable} /></p>
                <div className="product-detail__actions">
                  <AddToCart product={product} addProduct={addProduct}
                    quantity={cartItems.find(({ id }) => id === product.id)?.qty ?? 0} />
                  {product.isAvailable &&
                    <Link className="button button--secondary" to={"/order?product=" + product.id}>
                      Заказать сразу
                    </Link>}
                </div>
              </div>
            </div>
            <div className="table-wrapper">
              <table className="product-specs">
                <caption>Характеристики товара</caption>
                <tbody>
                  <tr><th scope="row">Категория</th><td>{categoryNames[product.category]}</td></tr>
                  <tr><th scope="row">Артикул</th><td>{product.sku}</td></tr>
                  <tr><th scope="row">Гарантия, мес.</th><td>{product.warrantyMonths}</td></tr>
                </tbody>
              </table>
            </div>
          </>
        ) : <h1>Товар не найден</h1>}
      </ResourceState>
    </section>
  );
}
