import { Fragment, type ReactNode } from 'react';
import { View } from 'react-native';

import { AppText, Card, Divider, EmptyState, SectionHeader, type IconName } from '@/components';
import { IconRow } from '@/components/v3/IconRow';
import { TextRow } from '@/components/v3/TextRow';
import { t } from '@/i18n';
import { callUrl, mailUrl } from '@/lib/openLinks';
import { createThemedStyles } from '@/theme';
import type { BranchInfo } from '@/types';

import { useOpenLink } from './HospitalHeader';
import { weekHours } from './openingHours';

function Section({ title, children }: { title: string; children: ReactNode }) {
  const styles = useStyles();
  return (
    <View style={styles.section}>
      <SectionHeader title={title} />
      {children}
    </View>
  );
}

/** Rows in one card, with a line between them. */
export function RowCard({ rows }: { rows: { key: string; row: ReactNode }[] }) {
  return (
    <Card style={useStyles().list}>
      {rows.map(({ key, row }, i) => (
        <Fragment key={key}>
          {i > 0 ? <Divider /> : null}
          {row}
        </Fragment>
      ))}
    </Card>
  );
}

/** Services and departments. A part that the hospital did not give is left out. */
export function HospitalCare({ info }: { info: BranchInfo }) {
  return (
    <>
      {info.services.length > 0 ? (
        <Section title={t('hospital.services')}>
          <RowCard rows={info.services.map((s) => ({ key: s, row: <TextRow icon="checkmark-circle-outline" title={s} /> }))} />
        </Section>
      ) : null}
      {info.departments.length > 0 ? (
        <Section title={t('hospital.departments')}>
          <RowCard
            rows={info.departments.map((d) => ({ key: d.name, row: <TextRow title={d.name} body={d.description ?? undefined} /> }))}
          />
        </Section>
      ) : null}
    </>
  );
}

type ContactRowProps = { icon: IconName; title: string; value: string; onPress: (() => void) | undefined; testID: string };

/** A contact that cannot be opened is only text. */
function ContactRow({ value, onPress, ...row }: ContactRowProps) {
  return onPress ? <IconRow {...row} subtitle={value} onPress={onPress} /> : <TextRow {...row} body={value} />;
}

/** Hours of the week and contact. */
export function HospitalContact({ info }: { info: BranchInfo }) {
  const styles = useStyles();
  const open = useOpenLink();
  const { phone, emergencyPhone, email, address } = info.contact;
  const opens = (url: string | null) => (url ? () => void open(url) : undefined);
  const contacts = [
    { key: 'phone', value: phone, icon: 'call-outline', title: t('hospital.phone'), onPress: opens(callUrl(phone)) },
    {
      key: 'emergency',
      value: emergencyPhone,
      icon: 'medkit-outline',
      title: t('hospital.emergency'),
      onPress: opens(callUrl(emergencyPhone)),
    },
    { key: 'email', value: email, icon: 'mail-outline', title: t('hospital.email'), onPress: opens(mailUrl(email)) },
    { key: 'address', value: address, icon: 'location-outline', title: t('hospital.address'), onPress: undefined },
  ] as const;
  const given = contacts.flatMap(({ key, value, ...row }) =>
    value ? [{ key, row: <ContactRow {...row} value={value} testID={`hospital-contact-${key}`} /> }] : [],
  );
  return (
    <>
      {info.openingHours.length > 0 ? (
        <Section title={t('hospital.hours')}>
          <Card>
            {weekHours(info.openingHours).map(({ day, label, text }) => (
              <View key={day} style={styles.day} accessible testID={`hospital-hours-${day}`}>
                <AppText variant="label" color="textMuted" style={styles.dayName}>
                  {label}
                </AppText>
                <AppText variant="body" tabular style={styles.dayHours}>
                  {text}
                </AppText>
              </View>
            ))}
          </Card>
        </Section>
      ) : null}
      {given.length > 0 ? (
        <Section title={t('hospital.contact')}>
          <RowCard rows={given} />
        </Section>
      ) : null}
    </>
  );
}

/** True when the hospital gave nothing that this page could show. */
export function hasNoDetails({ services, departments, openingHours, contact, location }: BranchInfo): boolean {
  return services.length + departments.length + openingHours.length === 0 && !location && Object.values(contact).every((v) => !v);
}

export function NoDetails() {
  return (
    <Card>
      <EmptyState icon="business-outline" title={t('hospital.emptyTitle')} body={t('hospital.emptyBody')} />
    </Card>
  );
}

const useStyles = createThemedStyles(({ spacing }) => ({
  section: { gap: spacing.sm },
  list: { padding: 0, gap: 0, overflow: 'hidden' },
  day: { flexDirection: 'row', gap: spacing.md, paddingVertical: spacing.xxs },
  dayName: { flex: 1 },
  dayHours: { flex: 3 },
}));
