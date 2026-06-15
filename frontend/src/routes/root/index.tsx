import { Layout, LoadingScreen, useEdificeClient } from '@edifice.io/react';
import { Outlet } from 'react-router-dom';

/** Loader for the root route */
export const loader = async () => {
  return null;
};

/**
 * Root layout component. Waits for EdificeClient initialization
 * then renders the app shell with nested routes.
 */
export const Root = () => {
  const { init } = useEdificeClient();

  if (!init) return <LoadingScreen position={false} />;

  return (
    <Layout>
      <Outlet />
    </Layout>
  );
};

export default Root;
