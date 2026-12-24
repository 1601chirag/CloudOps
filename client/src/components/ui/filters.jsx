import { Search } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Options } from './Field.jsx';

const TYPING_PAUSE_MS = 300;
const CONTROL = 'h-9 rounded-md border border-slate-300 bg-white text-sm';

export function SearchFilter({ value, onChange, label }) {
  const [text, setText] = useState(value);
  const timer = useRef();
  const latestOnChange = useRef(onChange);
  useEffect(() => {
    latestOnChange.current = onChange;
  });

  useEffect(() => setText((current) => (current.trim() === value ? current : value)), [value]);
  useEffect(() => () => clearTimeout(timer.current), []);

  function handleChange(event) {
    const next = event.target.value;
    setText(next);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => latestOnChange.current(next.trim()), TYPING_PAUSE_MS);
  }

  return (
    <div className="relative w-full sm:w-64">
      <Search
        className="pointer-events-none absolute top-2.5 left-3 size-4 text-slate-400"
        aria-hidden="true"
      />
      <input
        type="search"
        aria-label={label}
        placeholder={label}
        maxLength={100}
        value={text}
        onChange={handleChange}
        className={`${CONTROL} w-full pr-3 pl-9`}
      />
    </div>
  );
}

export function SelectFilter({ value, onChange, label, allLabel, options }) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(event) => onChange(event.target.value)}
      className={`${CONTROL} max-w-full px-2.5`}
    >
      <option value="">{allLabel}</option>
      <Options options={options} />
    </select>
  );
}
