const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const phonePattern = /^(?:\+7|7|8)\d{10}$/;

export const isValidEmail = (email) => email.length <= 254 && emailPattern.test(email);

export const topics = {
  product: "Заказ товара",
  consultation: "Консультация",
  delivery: "Доставка",
};

export function normalizePhone(value) {
  const cleaned = value.replace(/[\s()-]/g, "");
  return phonePattern.test(cleaned) ? "+7" + cleaned.slice(-10) : "";
}

export function prepareOrder(values, lines, promo) {
  return {
    name: values.name.trim(),
    email: values.email.trim(),
    phone: normalizePhone(values.phone),
    topic: values.topic,
    message: values.message.trim(),
    agreement: values.agreement,
    items: lines.map(({ id, qty }) => ({ productId: id, qty })),
    ...(promo && { promoCode: promo }),
  };
}

export function validateOrder(order) {
  const errors = {};
  if (order.name.length < 2 || order.name.length > 100) errors.name = "Введите имя от 2 до 100 символов.";
  if (!isValidEmail(order.email)) errors.email = "Введите корректный e-mail.";
  if (!order.phone) errors.phone = "Введите телефон в формате +7 (900) 000-00-00.";
  if (!Object.hasOwn(topics, order.topic)) errors.topic = "Выберите тему заявки.";
  if (order.message.length < 5 || order.message.length > 2000) errors.message = "Введите комментарий от 5 до 2000 символов.";
  if (!order.agreement) errors.agreement = "Подтвердите согласие на обработку данных.";
  return errors;
}
