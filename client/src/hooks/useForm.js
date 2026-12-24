import { useState } from 'react';

export function useForm(initialValues, onSubmit) {
  const [values, setValues] = useState(initialValues);
  const [fieldErrors, setFieldErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function setValue(name, value) {
    setValues((current) => ({ ...current, [name]: value }));
    setFieldErrors(({ [name]: _cleared, ...others }) => others);
  }

  const field = (name) => ({
    name,
    value: values[name],
    error: fieldErrors[name],
    onChange: (event) => setValue(name, event.target.value),
  });

  async function handleSubmit(event) {
    event.preventDefault();
    if (submitting) return;
    setSubmitting(true);
    setFormError('');
    setFieldErrors({});
    try {
      await onSubmit(values);
    } catch (error) {
      const errors = error.fieldErrors ?? {};
      setFieldErrors(errors);
      const allShown =
        Object.keys(errors).length > 0 && Object.keys(errors).every((name) => name in values);
      if (!allShown) setFormError(error.message);
    } finally {
      setSubmitting(false);
    }
  }

  return { values, setValue, field, formError, submitting, handleSubmit };
}
