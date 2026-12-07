import { useEffect, useState } from "react";
import { Route, Routes, useLocation } from "react-router-dom";
import { readSession, saveSession } from "./api/accountApi.js";
import Header from "./components/Header.jsx";
import { useCart } from "./hooks/useCart.js";
import AccountPage from "./pages/AccountPage.jsx";
import CartPage from "./pages/CartPage.jsx";
import CatalogPage from "./pages/CatalogPage.jsx";
import ContactsPage from "./pages/ContactsPage.jsx";
import HomePage from "./pages/HomePage.jsx";
import NotFoundPage from "./pages/NotFoundPage.jsx";
import OrderPage from "./pages/OrderPage.jsx";
import ProductPage from "./pages/ProductPage.jsx";

export default function App() {
  const { pathname, search } = useLocation();
  const cart = useCart();
  const [notice, setNotice] = useState(null);
  const [session, setSession] = useState(readSession);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, [pathname]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 2200);
    return () => clearTimeout(timer);
  }, [notice]);

  function addProduct(product) {
    if (!product.isAvailable) return;
    cart.changeQuantity(product.id, 1);
    setNotice({ text: "В корзину добавлен «" + product.title + "»" });
  }

  function signIn(nextSession) {
    saveSession(nextSession);
    setSession(nextSession);
  }

  function signOut() {
    saveSession(null);
    setSession(null);
  }

  return (
    <>
      <a className="skip-link" href="#main-content">Перейти к основному содержимому</a>
      <Header count={cart.count} signedIn={Boolean(session)} />
      <main id="main-content" tabIndex={-1}>
        <Routes>
          <Route path="/" element={<HomePage cartItems={cart.items} addProduct={addProduct} />} />
          <Route path="/catalog" element={<CatalogPage cartItems={cart.items} addProduct={addProduct} />} />
          <Route path="/catalog/:productId" element={<ProductPage cartItems={cart.items} addProduct={addProduct} />} />
          <Route path="/cart" element={<CartPage cart={cart} />} />
          <Route path="/order" element={<OrderPage key={search} cart={cart} session={session} />} />
          <Route path="/contacts" element={<ContactsPage />} />
          <Route path="/account" element={<AccountPage session={session} onSignIn={signIn} onSignOut={signOut} />} />
          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </main>
      <footer className="site-footer"><p>© 2026 ShopProject. Все права защищены.</p></footer>
      <a className="back-to-top" href="#top" aria-label="Наверх">↑</a>
      <p className="cart-toast" role="status" hidden={!notice}>{notice?.text}</p>
    </>
  );
}
