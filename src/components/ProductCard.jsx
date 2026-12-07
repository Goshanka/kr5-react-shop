import { Link } from "react-router-dom";
import { AddToCart, Availability } from "./ProductActions.jsx";
import { categoryNames, formatPrice } from "../utils/productUtils.js";

export default function ProductCard({ product, addProduct, quantity }) {
  const { id, title, description, images, price, category, isHit, isAvailable } = product;

  return (
    <article className="product-card">
      {isHit && <span className="badge badge--hit">Хит</span>}
      <img className="product-card__image" src={images[0]} alt={title}
        width="640" height="480" loading="lazy" />
      <h3 className="product-card__title">{title}</h3>
      <p className="product-card__description">{description}</p>
      <p className="product-card__status">{categoryNames[category]} · <Availability isAvailable={isAvailable} /></p>
      <p className="product-card__price">{formatPrice(price)}</p>
      <div className="product-card__actions">
        <Link className="button button--secondary" to={"/catalog/" + id}
          aria-label={"Подробнее: " + title}>Подробнее</Link>
        <AddToCart product={product} quantity={quantity} addProduct={addProduct} />
      </div>
    </article>
  );
}
