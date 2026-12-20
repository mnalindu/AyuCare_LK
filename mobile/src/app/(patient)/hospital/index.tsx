import { router } from 'expo-router';

import { Button, Card, ErrorState, Screen, SectionHeader, SkeletonCard } from '@/components';
import { IconRow } from '@/components/v3/IconRow';
import { isWaitingOffline, NothingSaved } from '@/components/v3/NothingSaved';
import { hasNoDetails, HospitalCare, HospitalContact, NoDetails, RowCard } from '@/features/hospital/HospitalDetails';
import { HospitalDoctors } from '@/features/hospital/HospitalDoctors';
import { HospitalHeader } from '@/features/hospital/HospitalHeader';
import { useBranchInfo } from '@/features/hospital/hooks';
import { usePublicDoctors } from '@/features/landing/hooks';
import { bookingDraft } from '@/features/patient/bookingDraft';
import { t } from '@/i18n';
import { useBranch } from '@/session/branch';

const LINKS = [
  { feature: 'pharmacy', icon: 'medkit-outline', label: 'hospital.tile.pharmacy' },
  { feature: 'labs', icon: 'flask-outline', label: 'hospital.tile.labs' },
  { feature: 'bills', icon: 'receipt-outline', label: 'hospital.tile.bills' },
] as const;

/** The hospital the patient is signed in to. Everything here comes from that branch. */
export default function HospitalScreen() {
  const { branch } = useBranch();
  const info = useBranchInfo();
  const doctors = usePublicDoctors(branch);
  if (!branch) return null;

  const details = info.data;
  const links = LINKS.filter((l) => details?.features[l.feature]);
  const onBook = () => {
    bookingDraft.startBooking();
    router.push('/book');
  };
  const onRefresh = () => {
    info.refetch().catch(() => undefined);
    doctors.refetch().catch(() => undefined);
  };

  return (
    <Screen
      edges={['left', 'right']}
      refreshing={(info.isRefetching && details !== undefined) || (doctors.isRefetching && doctors.data !== undefined)}
      onRefresh={onRefresh}
      testID="hospital-screen"
    >
      <HospitalHeader branch={branch} info={details} onBook={onBook} />
      {details ? (
        hasNoDetails(details) ? (
          <NoDetails />
        ) : (
          <HospitalCare info={details} />
        )
      ) : (
        <Card>
          {info.isError ? (
            <ErrorState error={info.error} onRetry={() => info.refetch()} retrying={info.isRefetching} />
          ) : isWaitingOffline(info) ? (
            <NothingSaved />
          ) : (
            <SkeletonCard lines={3} withBadge={false} />
          )}
        </Card>
      )}
      <HospitalDoctors doctors={doctors} />
      {links.length > 0 ? (
        <>
          <SectionHeader title={t('hospital.inTheApp')} />
          <RowCard
            rows={links.map(({ feature, icon, label }) => ({
              key: feature,
              row: <IconRow icon={icon} title={t(label)} onPress={() => router.push(`/${feature}`)} testID={`hospital-link-${feature}`} />,
            }))}
          />
        </>
      ) : null}
      {details ? <HospitalContact info={details} /> : null}
      <Button label={t('account.switchHospital')} icon="swap-horizontal" variant="outline" onPress={() => router.push('/branch-picker')} />
    </Screen>
  );
}
