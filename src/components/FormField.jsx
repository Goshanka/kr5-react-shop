export default function FormField({ name, label, error, wide = false, children }) {
  const attributes = {
    id: name,
    name,
    "aria-invalid": error ? true : undefined,
    "aria-describedby": error ? name + "-error" : undefined,
    required: true,
  };

  return (
    <div className={"order-form__field" + (wide ? " order-form__field--wide" : "")}>
      <label className="order-form__label" htmlFor={name}>{label}</label>
      {children(attributes)}
      {error && <small id={name + "-error"} className="field-error" role="alert">{error}</small>}
    </div>
  );
}
