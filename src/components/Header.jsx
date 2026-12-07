import { useEffect, useState } from "react";
import { Link, NavLink, useLocation } from "react-router-dom";
import { readStorage, writeStorage } from "../utils/cart.js";

const links = [
  ["/", "Главная"],
  ["/catalog", "Каталог"],
  ["/order", "Оформить заявку"],
  ["/contacts", "Контакты"],
];

export default function Header({ count, signedIn }) {
  const location = useLocation();
  const [expandedAt, setExpandedAt] = useState(null);
  const expanded = expandedAt === location.key;
  const [theme, setTheme] = useState(() => readStorage("theme"));
  const [systemDark, setSystemDark] = useState(() => matchMedia("(prefers-color-scheme: dark)").matches);
  const dark = theme === "dark" || (theme !== "light" && systemDark);

  useEffect(() => {
    const media = matchMedia("(prefers-color-scheme: dark)");
    const update = (event) => setSystemDark(event.matches);
    media.addEventListener("change", update);
    return () => media.removeEventListener("change", update);
  }, []);

  useEffect(() => {
    document.documentElement.dataset.theme = dark ? "dark" : "light";
  }, [dark]);

  function toggleTheme() {
    const next = dark ? "light" : "dark";
    setTheme(next);
    writeStorage("theme", next);
  }

  return (
    <header className="site-header" id="top">
      <div className="site-header__inner">
        <Link className="site-header__logo" to="/">ShopProject</Link>
        <nav className="site-nav" aria-label="Основная навигация">
          <button type="button" className="site-nav__toggle spa-menu" aria-expanded={expanded}
            aria-controls="main-nav" onClick={() => setExpandedAt(expanded ? null : location.key)}>
            <span className="site-nav__burger" aria-hidden="true" />Меню
          </button>
          <ul id="main-nav" className={expanded ? "site-nav__list spa-menu-open" : "site-nav__list"}>
            {[...links, ["/cart", "Корзина (" + count + ")"], ["/account", signedIn ? "Кабинет" : "Войти"]].map(([to, label]) => (
              <li className="site-nav__item" key={to}>
                <NavLink to={to} end={to === "/"} onClick={() => setExpandedAt(null)}
                  className={({ isActive }) => "site-nav__link" + (isActive ? " site-nav__link--active" : "")}>
                  {label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>
        <button className="theme-toggle" type="button" onClick={toggleTheme}
          aria-label="Тёмная тема" aria-pressed={dark}>
          <span className="theme-toggle__icon" aria-hidden="true" />
        </button>
      </div>
    </header>
  );
}
