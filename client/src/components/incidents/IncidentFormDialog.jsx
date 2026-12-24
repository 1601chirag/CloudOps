import { useToast } from '../../context/ToastContext.jsx';
import { useForm } from '../../hooks/useForm.js';
import { useServiceOptions } from '../../hooks/useServiceOptions.js';
import { createIncident, updateIncident } from '../../services/incidentService.js';
import { changedFields } from '../../utils/changedFields.js';
import { INCIDENT_STATUSES, SEVERITIES } from '../../utils/constants.js';
import { FormDialog } from '../ui/Dialog.jsx';
import { SelectField, TextAreaField, TextField } from '../ui/Field.jsx';

const NEW_INCIDENT = { title: '', description: '', severity: 'Medium', service: '' };

export function IncidentFormDialog({ incident, draft, onSaved, onClose }) {
  const notify = useToast();
  const { options, error: servicesError, loading } = useServiceOptions();
  const initialValues = incident
    ? {
        title: incident.title,
        description: incident.description,
        severity: incident.severity,
        service: incident.service?.id ?? '',
        status: incident.status,
      }
    : { ...NEW_INCIDENT, ...draft };

  const form = useForm(initialValues, async (values) => {
    if (incident) {
      const changes = changedFields(initialValues, values);
      if (Object.keys(changes).length > 0) {
        await updateIncident(incident.id, changes);
        notify.success('Incident updated');
      }
    } else {
      await createIncident(values);
      notify.success('Incident reported');
    }
    onSaved();
    onClose();
  });

  const serviceWasDeleted = incident && !incident.service;
  let servicePlaceholder = 'Choose a service';
  if (loading) servicePlaceholder = 'Loading services';
  else if (serviceWasDeleted) servicePlaceholder = `${incident.serviceName} (deleted)`;
  else if (options.length === 0) servicePlaceholder = 'Add a service first';

  return (
    <FormDialog
      title={incident ? 'Edit incident' : 'Report incident'}
      submitLabel={incident ? 'Save changes' : 'Report incident'}
      form={form}
      onClose={onClose}
    >
      <TextField label="Title" required maxLength={120} placeholder="Card payments timing out" {...form.field('title')} />
      <TextAreaField
        label="Description"
        required
        maxLength={2000}
        placeholder="What is happening, and who is affected?"
        {...form.field('description')}
      />
      <SelectField
        label="Affected service"
        required={!serviceWasDeleted}
        placeholder={servicePlaceholder}
        options={options}
        {...form.field('service')}
        error={servicesError?.message ?? form.field('service').error}
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <SelectField
          label="Severity"
          options={SEVERITIES}
          hint="Critical marks the service Down. High and Medium mark it Degraded."
          {...form.field('severity')}
        />
        {incident && (
          <SelectField label="Status" options={INCIDENT_STATUSES} {...form.field('status')} />
        )}
      </div>
    </FormDialog>
  );
}
