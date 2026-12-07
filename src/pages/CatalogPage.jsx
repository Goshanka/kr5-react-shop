import { useState } from "react";
import { getProducts } from "../api/productsApi.js";
import CatalogControls from "../components/CatalogControls.jsx";
import ProductList from "../components/ProductList.jsx";
import ResourceState from "../components/ResourceState.jsx";
import { useResource } from "../hooks/useResource.js";
import { defaultFilters, filterProducts } from "../utils/productUtils.js";

export default function CatalogPage({ cartItems, addProduct }) {
  const resource = useResource(getProducts);
  const [filters, setFilters] = useState(defaultFilters);
  const reset = () => setFilters(defaultFilters);

  return (
    <section className="section">
      <h1>Каталог диванов</h1>
      <div className="catalog-layout">
        <CatalogControls filters={filters} onReset={reset}
          onChange={(name, value) => setFilters((current) => ({ ...current, [name]: value }))} />
        <div>
          <ResourceState resource={resource} loadingText="Загружаем каталог…">
            {(products) => {
              const matches = filterProducts(products, filters);
              return (
                <>
                  <p role="status">Найдено товаров: {matches.length}</p>
                  {matches.length > 0
                    ? <ProductList products={matches} cartItems={cartItems} addProduct={addProduct} />
                    : <p>{products.length ? "По вашему запросу ничего не найдено." : "В каталоге пока нет товаров."}</p>}
                </>
              );
            }}
          </ResourceState>
        </div>
      </div>
    </section>
  );
}
