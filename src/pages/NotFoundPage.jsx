import { Link } from "react-router-dom";

export default function NotFoundPage() {
  return (
    <section className="section">
      <h1>404 — Страница не найдена</h1>
      <Link className="button button--primary" to="/">На главную</Link>
    </section>
  );
}
