import { useToast } from '../../context/ToastContext.jsx';
import { useForm } from '../../hooks/useForm.js';
import { useServiceOptions } from '../../hooks/useServiceOptions.js';
import { createDeployment } from '../../services/deploymentService.js';
import { DEPLOYMENT_STATUSES, ENVIRONMENTS } from '../../utils/constants.js';
import { FormDialog } from '../ui/Dialog.jsx';
import { SelectField, TextAreaField, TextField } from '../ui/Field.jsx';

const NEW_DEPLOYMENT = {
  service: '',
  version: '',
  environment: 'Development',
  status: 'In Progress',
  notes: '',
};

export function DeploymentFormDialog({ onSaved, onClose }) {
  const notify = useToast();
  const { services, options, error: servicesError, loading } = useServiceOptions();
  const form = useForm(NEW_DEPLOYMENT, async (values) => {
    const deployment = await createDeployment(values);
    notify.success(`${deployment.serviceName} ${deployment.version} recorded`);
    onSaved();
    onClose();
  });
  const serviceField = form.field('service');

  function chooseService(event) {
    serviceField.onChange(event);
    const service = services.find(({ id }) => id === event.target.value);
    form.setValue('environment', service.environment);
  }

  let servicePlaceholder = 'Choose a service';
  if (loading) servicePlaceholder = 'Loading services';
  else if (options.length === 0) servicePlaceholder = 'Add a service first';

  return (
    <FormDialog title="Record deployment" submitLabel="Record deployment" form={form} onClose={onClose}>
      <SelectField
        label="Service"
        required
        placeholder={servicePlaceholder}
        options={options}
        {...serviceField}
        onChange={chooseService}
        error={servicesError?.message ?? serviceField.error}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <TextField label="Version" required maxLength={50} placeholder="1.4.2" {...form.field('version')} />
        <SelectField label="Environment" options={ENVIRONMENTS} {...form.field('environment')} />
      </div>
      <SelectField
        label="Status"
        options={DEPLOYMENT_STATUSES}
        hint="Successful and Failed are final."
        {...form.field('status')}
      />
      <TextAreaField label="Notes (optional)" rows={3} maxLength={500} {...form.field('notes')} />
    </FormDialog>
  );
}
