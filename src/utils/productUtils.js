export const categoryNames = {
  classic: "Классика",
  scandi: "Скандинавский стиль",
  modern: "Современные",
};

export const defaultFilters = { search: "", category: "", sort: "" };

const currency = new Intl.NumberFormat("ru-RU", {
  style: "currency",
  currency: "RUB",
  maximumFractionDigits: 0,
});

export const formatPrice = (value) => currency.format(value);

export function filterProducts(products, { search, category, sort }) {
  const query = search.trim().toLocaleLowerCase("ru");
  const matches = products.filter((product) =>
    (!category || product.category === category) &&
    product.title.toLocaleLowerCase("ru").includes(query),
  );

  if (sort === "price-asc") matches.sort((a, b) => a.price - b.price);
  if (sort === "price-desc") matches.sort((a, b) => b.price - a.price);
  if (sort === "title") matches.sort((a, b) => a.title.localeCompare(b.title, "ru"));
  return matches;
}
