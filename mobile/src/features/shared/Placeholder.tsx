import { Button, EmptyState, Screen } from '@/components';
import { useSession } from '@/session/session';

/** Temporary screen used by the foundation shell until a feature step fills it in. */
export function Placeholder({ title, step }: { title: string; step: string }) {
  const { signOut } = useSession();
  return (
    <Screen title={title}>
      <EmptyState title={`Coming in step ${step}`} icon="construct-outline" />
      <Button label="Sign out" variant="outline" onPress={() => signOut()} />
    </Screen>
  );
}
