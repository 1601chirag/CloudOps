import { Eye, EyeOff } from 'lucide-react';
import { useId, useState } from 'react';
import { IconButton } from './Button.jsx';

const CONTROL =
  'w-full rounded-md border bg-white px-3 text-sm text-ink placeholder:text-slate-400 disabled:bg-canvas';

function Field({ label, hint, error, children }) {
  const id = useId();
  const messageId = `${id}-message`;
  const message = error ?? hint;
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-sm font-medium">
        {label}
      </label>
      {children({
        id,
        'aria-invalid': Boolean(error),
        'aria-describedby': message ? messageId : undefined,
        className: `${CONTROL} ${error ? 'border-red-600' : 'border-slate-300'}`,
      })}
      {message && (
        <p id={messageId} className={`mt-1.5 text-xs ${error ? 'text-red-700' : 'text-muted'}`}>
          {message}
        </p>
      )}
    </div>
  );
}

export function TextField({ label, hint, error, ...props }) {
  return (
    <Field label={label} hint={hint} error={error}>
      {({ className, ...control }) => (
        <input {...props} {...control} className={`${className} h-9`} />
      )}
    </Field>
  );
}

export function PasswordField({ label, hint, error, ...props }) {
  const [visible, setVisible] = useState(false);
  return (
    <Field label={label} hint={hint} error={error}>
      {({ className, ...control }) => (
        <div className="relative">
          <input
            {...props}
            {...control}
            type={visible ? 'text' : 'password'}
            autoCapitalize="none"
            spellCheck={false}
            className={`${className} h-9 pr-10`}
          />
          <div className="absolute inset-y-0 right-0.5 flex items-center">
            <IconButton
              icon={visible ? EyeOff : Eye}
              label={visible ? 'Hide password' : 'Show password'}
              onClick={() => setVisible((current) => !current)}
            />
          </div>
        </div>
      )}
    </Field>
  );
}

export function TextAreaField({ label, hint, error, rows = 4, ...props }) {
  return (
    <Field label={label} hint={hint} error={error}>
      {({ className, ...control }) => (
        <textarea rows={rows} {...props} {...control} className={`${className} py-2`} />
      )}
    </Field>
  );
}

export function SelectField({ label, hint, error, options, placeholder, ...props }) {
  return (
    <Field label={label} hint={hint} error={error}>
      {({ className, ...control }) => (
        <select {...props} {...control} className={`${className} h-9`}>
          {placeholder && (
            <option value="" disabled>
              {placeholder}
            </option>
          )}
          <Options options={options} />
        </select>
      )}
    </Field>
  );
}

export function Options({ options }) {
  return options.map((option) => {
    const { value, label } = typeof option === 'string' ? { value: option, label: option } : option;
    return (
      <option key={value} value={value}>
        {label}
      </option>
    );
  });
}
