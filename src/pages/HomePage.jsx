import { Link } from "react-router-dom";
import { getProducts } from "../api/productsApi.js";
import ProductList from "../components/ProductList.jsx";
import ResourceState from "../components/ResourceState.jsx";
import { useResource } from "../hooks/useResource.js";

const advantages = [
  ["Бесплатная доставка", "По городу привезём и занесём диван в удобное для вас время."],
  ["Гарантия 12 месяцев", "На каркас и механизмы всех моделей из каталога."],
  ["Прочные ткани", "Бархат и другие износостойкие обивки."],
  ["Сборка в подарок", "Соберём мебель на месте и поможем с подъёмом на этаж."],
];

export default function HomePage({ cartItems, addProduct }) {
  const resource = useResource(getProducts);

  return (
    <>
      <section className="hero">
        <h1>ShopProject — магазин диванов</h1>
        <p>Классика, скандинавский стиль и современные модели. Подберите диван для своего дома и оставьте заявку онлайн.</p>
        <Link className="button button--primary" to="/catalog">Перейти к товарам</Link>
      </section>

      <section className="section">
        <h2>Популярные товары</h2>
        <ResourceState resource={resource}>
          {(products) => {
            const popular = products.filter(({ isHit }) => isHit).slice(0, 3);
            return popular.length
              ? <ProductList products={popular} cartItems={cartItems} addProduct={addProduct} />
              : <p>Подборка пока пуста.</p>;
          }}
        </ResourceState>
      </section>

      <section className="section">
        <h2>Почему выбирают нас</h2>
        <div className="advantages-list">
          {advantages.map(([title, description]) => (
            <article className="advantage" key={title}>
              <h3 className="advantage__title">{title}</h3>
              <p className="advantage__text">{description}</p>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}
