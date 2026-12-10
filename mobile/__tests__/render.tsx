import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ToastProvider } from '@/components';
import { SessionProvider } from '@/session/session';
import { ThemeProvider, type ThemeMode } from '@/theme';

const metrics = { frame: { x: 0, y: 0, width: 360, height: 640 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };

const liveClients = new Set<QueryClient>();

/**
 * Test client. `gcTime: Infinity` (queries and mutations) schedules no garbage-collection timers,
 * and every client is cleared after each test, so no 5-minute mutation timer keeps a Jest worker alive.
 */
export function makeQueryClient(): QueryClient {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { retry: false, gcTime: Infinity } },
  });
  liveClients.add(client);
  return client;
}

afterEach(() => {
  liveClients.forEach((client) => client.clear());
  liveClients.clear();
});

export async function renderWithProviders(ui: ReactElement, client: QueryClient = makeQueryClient(), themeMode: ThemeMode = 'light') {
  const result = await render(
    <SafeAreaProvider initialMetrics={metrics}>
      <ThemeProvider initialMode={themeMode}>
        <QueryClientProvider client={client}>
          <SessionProvider>
            <ToastProvider>{ui}</ToastProvider>
          </SessionProvider>
        </QueryClientProvider>
      </ThemeProvider>
    </SafeAreaProvider>,
  );
  return { ...result, client };
}
