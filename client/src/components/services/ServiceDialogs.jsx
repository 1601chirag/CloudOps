import { deleteService } from '../../services/catalogService.js';
import { ConfirmDialog } from '../ui/Dialog.jsx';
import { ServiceFormDialog } from './ServiceFormDialog.jsx';
import { ServiceStatusDialog } from './ServiceStatusDialog.jsx';

export function ServiceDialogs({ dialog, onClose, onSaved, onDeleted = onSaved }) {
  if (!dialog) return null;
  const { type, service } = dialog;

  if (type === 'status') {
    return <ServiceStatusDialog service={service} onSaved={onSaved} onClose={onClose} />;
  }
  if (type === 'delete') {
    return (
      <ConfirmDialog
        title="Delete service"
        message={`Delete ${service.name} from ${service.environment}? Its past incidents and deployments stay in the history. This cannot be undone.`}
        confirmLabel="Delete service"
        onClose={onClose}
        onConfirm={async () => {
          await deleteService(service.id);
          onDeleted();
          return `${service.name} deleted`;
        }}
      />
    );
  }
  return <ServiceFormDialog service={service} onSaved={onSaved} onClose={onClose} />;
}
