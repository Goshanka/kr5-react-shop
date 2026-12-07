import { categoryNames } from "../utils/productUtils.js";

export default function CatalogControls({ filters, onChange, onReset }) {
  return (
    <aside className="catalog-filters" aria-label="Фильтры каталога">
      <label htmlFor="search">Поиск по названию</label>
      <input id="search" className="order-form__input" type="search" value={filters.search}
        onChange={(event) => onChange("search", event.target.value)} />
      <label htmlFor="category">Категория</label>
      <select id="category" className="order-form__select" value={filters.category}
        onChange={(event) => onChange("category", event.target.value)}>
        <option value="">Все категории</option>
        {Object.entries(categoryNames).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
      </select>
      <label htmlFor="sort">Сортировка</label>
      <select id="sort" className="order-form__select" value={filters.sort}
        onChange={(event) => onChange("sort", event.target.value)}>
        <option value="">По умолчанию</option>
        <option value="price-asc">Сначала дешевле</option>
        <option value="price-desc">Сначала дороже</option>
        <option value="title">По названию</option>
      </select>
      <button className="button button--secondary" type="button" onClick={onReset}>Сбросить фильтры</button>
    </aside>
  );
}
