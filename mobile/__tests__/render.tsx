import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render } from '@testing-library/react-native';
import type { ReactElement } from 'react';
import { SafeAreaProvider } from 'react-native-safe-area-context';

import { ToastProvider } from '@/components';
import { SessionProvider } from '@/session/session';
import { ThemeProvider, type ThemeMode } from '@/theme';

const metrics = { frame: { x: 0, y: 0, width: 360, height: 640 }, insets: { top: 0, left: 0, right: 0, bottom: 0 } };

export function makeQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: { queries: { retry: false, gcTime: Infinity }, mutations: { retry: false } },
  });
}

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
