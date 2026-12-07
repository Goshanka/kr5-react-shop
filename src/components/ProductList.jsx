import ProductCard from "./ProductCard.jsx";

export default function ProductList({ products, cartItems, addProduct }) {
  const quantities = new Map(cartItems.map(({ id, qty }) => [id, qty]));
  return (
    <div className="products-grid">
      {products.map((product) => (
        <ProductCard key={product.id} product={product}
          addProduct={addProduct} quantity={quantities.get(product.id) ?? 0} />
      ))}
    </div>
  );
}
