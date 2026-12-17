export default function SearchBar({ value, onChange, placeholder = "Buscar..." }) {
  return (
    <label className="search-box">
      <span aria-hidden="true">⌕</span>
      <input
        value={value}
        onChange={event => onChange(event.target.value)}
        placeholder={placeholder}
        aria-label={placeholder}
      />
    </label>
  );
}
