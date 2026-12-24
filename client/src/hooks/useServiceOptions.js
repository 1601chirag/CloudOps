import { listServices } from '../services/catalogService.js';
import { useApi } from './useApi.js';

const PARAMS = { limit: 100 };

export function useServiceOptions() {
  const { data, error, loading } = useApi(listServices, PARAMS);
  const services = data?.data ?? [];
  const options = services
    .map(({ id, name, environment }) => ({ value: id, label: `${name} (${environment})` }))
    .sort((a, b) => a.label.localeCompare(b.label));
  return { services, options, error, loading };
}
