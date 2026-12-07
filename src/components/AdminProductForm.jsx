import { useState } from "react";
import { Link } from "react-router-dom";
import { createProduct } from "../api/productsApi.js";
import { categoryNames } from "../utils/productUtils.js";
import FormField from "./FormField.jsx";

export default function AdminProductForm({ session }) {
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState(null);
  const [product, setProduct] = useState(null);

  async function submit(event) {
    event.preventDefault();
    if (saving) return;
    const form = event.currentTarget;
    const data = new FormData(form);
    setError(null);
    setProduct(null);
    setSaving(true);
    try {
      const created = await createProduct({
        title: data.get("title").trim(),
        description: data.get("description").trim(),
        category: data.get("category"),
        price: Number(data.get("price")),
        image: data.get("image").trim(),
        warrantyMonths: Number(data.get("warrantyMonths")),
        isAvailable: data.has("isAvailable"),
        isHit: data.has("isHit"),
      }, session);
      setProduct(created);
      form.reset();
    } catch (failure) {
      setError(failure.status ? failure : { message: "Не удалось добавить диван. Попробуйте ещё раз." });
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="account-form" onSubmit={submit} aria-busy={saving}>
      <h2>Добавить диван</h2>
      <fieldset className="order-fields" disabled={saving}>
        <FormField name="title" label="Название" error={error?.fields?.title}>
          {(attrs) => <input {...attrs} className="order-form__input" minLength={2} maxLength={100} />}
        </FormField>
        <FormField name="category" label="Категория" error={error?.fields?.category}>
          {(attrs) => (
            <select {...attrs} className="order-form__select" defaultValue="">
              <option value="">Выберите категорию</option>
              {Object.entries(categoryNames).map(([id, label]) => <option key={id} value={id}>{label}</option>)}
            </select>
          )}
        </FormField>
        <FormField name="price" label="Цена, ₽" error={error?.fields?.price}>
          {(attrs) => <input {...attrs} className="order-form__input" type="number" min={0} max={100000000} />}
        </FormField>
        <FormField name="image" label="Ссылка на фотографию" error={error?.fields?.image}>
          {(attrs) => <input {...attrs} className="order-form__input" placeholder="/images/sofa-1.jpg" maxLength={2048} />}
        </FormField>
        <FormField name="description" label="Описание" error={error?.fields?.description}>
          {(attrs) => <textarea {...attrs} className="order-form__textarea" rows={3} minLength={5} maxLength={2000} />}
        </FormField>
        <FormField name="warrantyMonths" label="Гарантия, мес." error={error?.fields?.warrantyMonths}>
          {(attrs) => <input {...attrs} className="order-form__input" type="number" min={0} max={120} defaultValue={12} />}
        </FormField>
        <div className="order-form__field">
          <label className="order-form__checkbox"><input type="checkbox" name="isAvailable" defaultChecked /> В наличии</label>
        </div>
        <div className="order-form__field">
          <label className="order-form__checkbox"><input type="checkbox" name="isHit" /> Хит продаж</label>
        </div>
        <div className="order-form__actions">
          <button type="submit" className="button button--primary">{saving ? "Сохраняем…" : "Добавить в каталог"}</button>
        </div>
      </fieldset>
      {error && <p className="form-status is-error" role="alert">{error.message}</p>}
      {product && (
        <p className="form-status" role="status">
          Диван добавлен. <Link to={"/catalog/" + product.id}>Открыть товар</Link>
        </p>
      )}
    </form>
  );
}
