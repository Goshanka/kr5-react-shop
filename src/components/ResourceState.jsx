export default function ResourceState({ resource, loadingText = "Загружаем данные…", children }) {
  if (resource.loading) return <p role="status">{loadingText}</p>;
  if (resource.error) {
    return (
      <div>
        <p role="alert">Не удалось загрузить данные. {resource.error.status ? resource.error.message : ""}</p>
        <button type="button" className="button button--secondary" onClick={resource.retry}>
          Повторить загрузку
        </button>
      </div>
    );
  }
  return children(resource.data);
}
