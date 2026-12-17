export default function ModulePlaceholder({ title }) {
  return (
    <section className="placeholder-panel">
      <div className="placeholder-icon" aria-hidden="true">O</div>
      <p className="eyebrow">PRÓXIMA ETAPA</p>
      <h2>{title}</h2>
      <p>Este módulo está preparado dentro de la navegación ORBI IT. Su funcionalidad se desarrollará en la siguiente etapa.</p>
    </section>
  );
}
