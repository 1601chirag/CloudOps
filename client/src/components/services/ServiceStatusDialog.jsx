import { useToast } from '../../context/ToastContext.jsx';
import { useForm } from '../../hooks/useForm.js';
import { updateService } from '../../services/catalogService.js';
import { SERVICE_STATUSES } from '../../utils/constants.js';
import { FormDialog } from '../ui/Dialog.jsx';
import { SelectField } from '../ui/Field.jsx';

export function ServiceStatusDialog({ service, onSaved, onClose }) {
  const notify = useToast();
  const form = useForm({ status: service.status }, async ({ status }) => {
    const updated = await updateService(service.id, { status });
    notify.success(`${updated.name} is ${updated.status}`);
    onSaved();
    onClose();
  });

  return (
    <FormDialog
      title={`Change status of ${service.name}`}
      submitLabel="Change status"
      form={form}
      onClose={onClose}
    >
      <SelectField
        label="Status"
        options={SERVICE_STATUSES}
        hint="Stays in place until someone changes it. Active incidents can make a service look worse than this, never better."
        {...form.field('status')}
      />
    </FormDialog>
  );
}
