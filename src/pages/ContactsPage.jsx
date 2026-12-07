import { Link } from "react-router-dom";

export default function ContactsPage() {
  return (
    <section className="section">
      <h1>Контакты</h1>
      <ul className="contacts-info">
        <li>Телефон: <a href="tel:+79000000000">+7 (900) 000-00-00</a></li>
        <li>E-mail: <a href="mailto:info@example.com">info@example.com</a></li>
        <li>Адрес: г. Москва</li>
      </ul>
      <Link className="button button--primary" to="/order?topic=consultation">Обратная связь</Link>
    </section>
  );
}
