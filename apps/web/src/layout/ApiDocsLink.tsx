import { $Endpoints, API_BASE_URL } from '@/modules/core/api';

export const ApiDocsLink = () => (
  <a
    href={`${API_BASE_URL}${$Endpoints.docs}`}
    className="text-sm text-ink-300 underline-offset-4 hover:text-ink-100 hover:underline"
  >
    API docs
  </a>
);
