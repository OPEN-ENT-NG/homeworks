import { Explorer } from 'ode-explorer/lib';
import { explorerConfig } from '~/config/explorer';

/**
 * Explorer route — displays the list of homework notebooks.
 * Handles CRUD, sharing, trash, sorting and filtering automatically.
 */
export const ExplorerRoute = () => {
  return <Explorer config={explorerConfig} />;
};

export default ExplorerRoute;
