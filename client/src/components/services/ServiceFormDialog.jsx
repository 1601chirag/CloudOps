import { useToast } from '../../context/ToastContext.jsx';
import { useForm } from '../../hooks/useForm.js';
import { createService, updateService } from '../../services/catalogService.js';
import { changedFields } from '../../utils/changedFields.js';
import { CHECK_INTERVALS, ENVIRONMENTS, SERVICE_STATUSES } from '../../utils/constants.js';
import { FormDialog } from '../ui/Dialog.jsx';
import { SelectField, TextAreaField, TextField } from '../ui/Field.jsx';

const NEW_SERVICE = {
  name: '',
  description: '',
  environment: 'Development',
  region: '',
  monitorUrl: '',
  checkIntervalSeconds: '60',
  status: 'Operational',
};

export function ServiceFormDialog({ service, onSaved, onClose }) {
  const notify = useToast();
  const initialValues = service
    ? {
        name: service.name,
        description: service.description,
        environment: service.environment,
        region: service.region,
        monitorUrl: service.monitorUrl,
        checkIntervalSeconds: String(service.checkIntervalSeconds),
      }
    : NEW_SERVICE;

  const form = useForm(initialValues, async (values) => {
    if (service) {
      const changes = changedFields(initialValues, values);
      if (Object.keys(changes).length > 0) {
        await updateService(service.id, changes);
        notify.success(`${values.name} updated`);
      }
    } else {
      await createService(values);
      notify.success(`${values.name} added`);
    }
    onSaved();
    onClose();
  });

  return (
    <FormDialog
      title={service ? 'Edit service' : 'Add service'}
      submitLabel={service ? 'Save changes' : 'Add service'}
      form={form}
      onClose={onClose}
    >
      <TextField label="Name" required maxLength={80} placeholder="Payments API" {...form.field('name')} />
      <TextAreaField label="Description (optional)" rows={3} maxLength={500} {...form.field('description')} />
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField label="Environment" options={ENVIRONMENTS} {...form.field('environment')} />
        <TextField label="Region" required maxLength={60} placeholder="ap-south-1" {...form.field('region')} />
      </div>
      <TextField
        label="Web address to monitor (optional)"
        type="url"
        maxLength={500}
        placeholder="https://example.com/health"
        hint="The server requests this address on a schedule. Two failures in a row open an incident."
        {...form.field('monitorUrl')}
      />
      {form.values.monitorUrl && (
        <SelectField label="Check" options={CHECK_INTERVALS} {...form.field('checkIntervalSeconds')} />
      )}
      {!service && (
        <SelectField label="Current status" options={SERVICE_STATUSES} {...form.field('status')} />
      )}
    </FormDialog>
  );
}
