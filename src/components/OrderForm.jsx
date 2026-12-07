import { useState } from "react";
import { Link } from "react-router-dom";
import { submitOrder } from "../api/ordersApi.js";
import { prepareOrder, topics, validateOrder } from "../utils/formValidation.js";
import FormField from "./FormField.jsx";

const emptyValues = { name: "", email: "", phone: "", topic: "", message: "", agreement: false };

export default function OrderForm({ lines, promo, blocked, initialTopic, onSuccess, session }) {
  const initialValues = { ...emptyValues, email: session?.user.email ?? "", topic: initialTopic };
  const [values, setValues] = useState(initialValues);
  const [errors, setErrors] = useState({});
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState(null);
  const [failure, setFailure] = useState("");

  function change(event) {
    const { name, value, checked, type } = event.target;
    setValues((current) => ({ ...current, [name]: type === "checkbox" ? checked : value }));
    setErrors((current) => ({ ...current, [name]: undefined }));
    setFailure("");
    setResult(null);
  }

  async function send(event) {
    event.preventDefault();
    if (sending || blocked || result) return;
    const order = prepareOrder(values, lines, promo);
    const validationErrors = validateOrder(order);
    setResult(null);
    setErrors(validationErrors);
    setFailure("");

    const firstError = Object.keys(validationErrors)[0];
    if (firstError) {
      setFailure("Исправьте ошибки в форме.");
      event.currentTarget.elements.namedItem(firstError)?.focus();
      return;
    }

    setSending(true);
    try {
      const response = await submitOrder(order, lines, session);
      setValues(initialValues);
      setResult(response);
      onSuccess?.(order.items);
    } catch (error) {
      setErrors(error.fields ?? {});
      setFailure(error.status ? error.message : "Не удалось отправить заявку. Проверьте подключение и повторите.");
    } finally {
      setSending(false);
    }
  }

  function input(name, label, type, autoComplete, maxLength) {
    return (
      <FormField name={name} label={label} error={errors[name]}>
        {(attrs) => <input {...attrs} className="order-form__input" type={type} autoComplete={autoComplete}
          maxLength={maxLength} value={values[name]} onChange={change} />}
      </FormField>
    );
  }

  return (
    <form className="order-form" noValidate onSubmit={send} aria-busy={sending}>
      <p className={"form-status" + (failure ? " is-error" : "")} role={failure ? "alert" : "status"}>
        {failure || (result && "Заявка оформлена. Номер: " + result.id)}
      </p>
      {result && session && <p><Link to="/account">Посмотреть историю заявок</Link></p>}
      {(errors.items || errors.promoCode) && (
        <p className="field-error" role="alert">{[errors.items, errors.promoCode].filter(Boolean).join(" ")}</p>
      )}
      <fieldset className="order-fields" disabled={sending}>
        <div className="order-form__grid">
          {input("name", "Имя", "text", "name", 100)}
          {input("email", "E-mail", "email", "email", 254)}
          {input("phone", "Телефон", "tel", "tel", 30)}
          <FormField name="topic" label="Тема заявки" error={errors.topic}>
            {(attrs) => (
              <select {...attrs} className="order-form__select" value={values.topic}
                onChange={change} disabled={lines.length > 0}>
                <option value="">Выберите тему</option>
                {Object.entries(topics).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
              </select>
            )}
          </FormField>
          <FormField name="message" label="Комментарий" error={errors.message} wide>
            {(attrs) => <textarea {...attrs} className="order-form__textarea" rows={4} maxLength={2000}
              value={values.message} onChange={change} />}
          </FormField>
          <div className="order-form__field order-form__field--wide">
            <label className="order-form__checkbox">
              <input name="agreement" type="checkbox" checked={values.agreement} onChange={change} required
                aria-invalid={errors.agreement ? true : undefined}
                aria-describedby={errors.agreement ? "agreement-error" : undefined} />
              Согласен на обработку данных
            </label>
            {errors.agreement && <small id="agreement-error" className="field-error" role="alert">{errors.agreement}</small>}
          </div>
        </div>
        <div className="order-form__actions">
          <button className="button button--primary" type="submit" disabled={sending || blocked || Boolean(result)}>
            {sending ? "Отправляем…" : "Отправить заявку"}
          </button>
        </div>
      </fieldset>
    </form>
  );
}
