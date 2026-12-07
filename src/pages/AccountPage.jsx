import { useCallback, useState } from "react";
import { Link } from "react-router-dom";
import { authenticate } from "../api/accountApi.js";
import { getOrderHistory } from "../api/ordersApi.js";
import AdminProductForm from "../components/AdminProductForm.jsx";
import ResourceState from "../components/ResourceState.jsx";
import { useResource } from "../hooks/useResource.js";
import { topics } from "../utils/formValidation.js";
import { formatPrice } from "../utils/productUtils.js";

const dateFormat = new Intl.DateTimeFormat("ru-RU", { dateStyle: "medium", timeStyle: "short" });

function SignInForm({ onSignIn }) {
  const [mode, setMode] = useState("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const registering = mode === "register";

  function switchMode() {
    setMode(registering ? "login" : "register");
    setPassword("");
    setError("");
  }

  async function submit(event) {
    event.preventDefault();
    if (pending) return;
    setError("");
    setPending(true);
    try {
      onSignIn(await authenticate(mode, { email, password }));
    } catch (failure) {
      setError(failure.status ? failure.message : "Не удалось выполнить вход. Попробуйте ещё раз.");
    } finally {
      setPending(false);
    }
  }

  return (
    <form className="account-form" onSubmit={submit}>
      <h2>{registering ? "Регистрация" : "Вход"}</h2>
      <fieldset className="order-fields" disabled={pending}>
        <div className="order-form__field">
          <label className="order-form__label" htmlFor="account-email">E-mail</label>
          <input className="order-form__input" type="email" id="account-email"
            autoComplete="username" required maxLength={254}
            value={email} onChange={(event) => setEmail(event.target.value)} />
        </div>
        <div className="order-form__field">
          <label className="order-form__label" htmlFor="account-password">Пароль</label>
          <input className="order-form__input" type="password" id="account-password"
            autoComplete={registering ? "new-password" : "current-password"}
            required minLength={8} maxLength={128}
            value={password} onChange={(event) => setPassword(event.target.value)} />
        </div>
        {error && <p className="form-status is-error" role="alert">{error}</p>}
        <div className="order-form__actions">
          <button type="submit" className="button button--primary">
            {pending ? "Подождите…" : registering ? "Зарегистрироваться" : "Войти"}
          </button>
          <button type="button" className="button button--secondary" onClick={switchMode}>
            {registering ? "Уже есть аккаунт" : "Создать аккаунт"}
          </button>
        </div>
      </fieldset>
    </form>
  );
}

function OrderHistory({ session }) {
  const load = useCallback((signal) => getOrderHistory(session, signal), [session]);
  const resource = useResource(load);

  return (
    <>
      <h2>История заявок</h2>
      {resource.error?.status === 401
        ? <p role="alert">Сеанс завершён. Выйдите и войдите в аккаунт снова.</p>
        : (
          <ResourceState resource={resource} loadingText="Загружаем историю…">
            {(orders) => orders.length > 0 ? (
              <ul className="account-orders">
                {orders.map((order) => (
                  <li key={order.id}>
                    <h3>{topics[order.topic]} · {order.id}</h3>
                    <time dateTime={order.createdAt}>{dateFormat.format(new Date(order.createdAt))}</time>
                    {order.items.length > 0 && (
                      <ul>
                        {order.items.map((item) => (
                          <li key={item.productId}>{item.title} × {item.qty}</li>
                        ))}
                      </ul>
                    )}
                    {order.items.length > 0 && <p>Итого: {formatPrice(order.total)}</p>}
                  </li>
                ))}
              </ul>
            ) : <p>У вас пока нет заявок. <Link to="/catalog">Перейти в каталог</Link></p>}
          </ResourceState>
        )}
    </>
  );
}

export default function AccountPage({ session, onSignIn, onSignOut }) {
  return (
    <section className="section">
      <h1>Личный кабинет</h1>
      {session ? (
        <>
          <div className="account-bar">
            <p>{session.user.email}{session.user.role === "admin" && " · Администратор"}</p>
            <button type="button" className="button button--secondary" onClick={onSignOut}>Выйти</button>
          </div>
          {session.user.role === "admin" && <AdminProductForm session={session} />}
          <OrderHistory session={session} />
        </>
      ) : <SignInForm onSignIn={onSignIn} />}
    </section>
  );
}
