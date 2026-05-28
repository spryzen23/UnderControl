export default function TriStateControl({ value, onChange, name }) {
  const options = [
    { id: "off", label: "Off" },
    { id: "auto", label: "Auto" },
    { id: "on", label: "On" },
  ];

  return (
    <div className="uc-tri-state" role="radiogroup" aria-label={name}>
      {options.map((opt) => (
        <label key={opt.id} className="uc-tri-state-option">
          <input
            type="radio"
            name={name}
            value={opt.id}
            checked={value === opt.id}
            onChange={() => onChange(opt.id)}
          />
          <span>{opt.label}</span>
        </label>
      ))}
    </div>
  );
}
