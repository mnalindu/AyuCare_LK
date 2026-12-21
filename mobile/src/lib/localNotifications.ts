import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';
import { z } from 'zod';

import { sanitizeKeyPart } from '@/session/tokenStore';

/**
 * The one door to local notifications (visit reminders in F03, medicine reminders in F08).
 * For every branch it keeps which notification ids belong to which profile and group, in SecureStore,
 * so that a cancel, a change or a sign-out leaves nothing behind. Each notification also carries its
 * branch and group (no personal data), so one whose id was lost can still be found and removed.
 * Texts must hold no personal data.
 */
export type NotificationScope = { branchId: string; profileId: string };
export type LocalNotification = { at: Date; title: string; body: string };
export type NotificationPermission = 'granted' | 'denied' | 'undetermined';

const CHANNEL = 'reminders';
const options = { keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY };
const GroupSchema = z.object({ version: z.string(), ids: z.array(z.string()), times: z.array(z.number()) });
const StoreSchema = z.record(z.string(), z.record(z.string(), GroupSchema));
type Store = z.infer<typeof StoreSchema>;
type Tag = { b: string; g: string };

/** The group as a short hash: lets a lost notification be found without putting an id in it. */
function groupTag(group: string): string {
  let h = 5381;
  for (let i = 0; i < group.length; i += 1) h = ((h * 33) ^ group.charCodeAt(i)) >>> 0;
  return h.toString(36);
}

export const localNotificationsKey = (branchId: string) => `localNotifications.${sanitizeKeyPart(branchId)}`;

// A reminder that comes while the app is open is shown too. Set once, when the app starts.
Notifications.setNotificationHandler({
  handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
});

/** Changes run one after another, so two quick changes never lose an id. */
let queue: Promise<unknown> = Promise.resolve();
function inOrder<T>(work: () => Promise<T>): Promise<T> {
  const run = queue.then(work, work);
  queue = run.catch(() => undefined);
  return run;
}

async function read(branchId: string): Promise<Store> {
  try {
    const text = await SecureStore.getItemAsync(localNotificationsKey(branchId), options);
    const parsed = text ? StoreSchema.safeParse(JSON.parse(text)) : null;
    return parsed?.success ? parsed.data : {};
  } catch {
    return {};
  }
}

async function write(branchId: string, store: Store, now: number): Promise<void> {
  // Groups whose last notification has passed are forgotten, so the list stays small.
  const kept: Store = {};
  for (const [profile, groups] of Object.entries(store)) {
    const live = Object.entries(groups).filter(([, g]) => Math.max(0, ...g.times) > now);
    if (live.length) kept[profile] = Object.fromEntries(live);
  }
  if (Object.keys(kept).length === 0) await SecureStore.deleteItemAsync(localNotificationsKey(branchId), options);
  else await SecureStore.setItemAsync(localNotificationsKey(branchId), JSON.stringify(kept), options);
}

async function cancelIds(ids: readonly string[]): Promise<void> {
  await Promise.allSettled(ids.map((id) => Notifications.cancelScheduledNotificationAsync(id)));
}

/** Also removes notifications of this branch (and group) that the saved list lost. */
async function cancelTagged(match: (tag: Partial<Tag>) => boolean): Promise<void> {
  try {
    const all = await Notifications.getAllScheduledNotificationsAsync();
    await cancelIds(all.filter((n) => match((n.content.data ?? {}) as Partial<Tag>)).map((n) => n.identifier));
  } catch {
    // Nothing to read on this phone.
  }
}

let channelReady = false;
async function prepare(): Promise<void> {
  // Android shows the permission prompt only once a channel exists.
  if (channelReady || Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL, { name: 'Reminders', importance: AndroidImportance.HIGH });
  channelReady = true;
}

export async function notificationPermission(): Promise<NotificationPermission> {
  try {
    const p = await Notifications.getPermissionsAsync();
    return p.granted ? 'granted' : p.canAskAgain ? 'undetermined' : 'denied';
  } catch {
    return 'denied';
  }
}

/** Only after the patient pressed a button that asks for reminders. */
export async function askNotificationPermission(): Promise<NotificationPermission> {
  try {
    await prepare();
    const p = await Notifications.requestPermissionsAsync();
    return p.granted ? 'granted' : 'denied';
  } catch {
    return 'denied';
  }
}

/**
 * Makes the group hold exactly these notifications and returns how many are waiting.
 * The same version means nothing changed. Times that have passed are left out.
 * Without permission nothing is set and the old ones go.
 */
export function scheduleGroup(
  scope: NotificationScope,
  group: string,
  version: string,
  items: readonly LocalNotification[],
  now: Date = new Date(),
): Promise<number> {
  return inOrder(async () => {
    const store = await read(scope.branchId);
    const groups = store[scope.profileId] ?? {};
    const old = groups[group];
    const waiting = (times: readonly number[]) => times.filter((at) => at > now.getTime()).length;
    if (old && old.version === version) return waiting(old.times);
    if (old) await cancelIds(old.ids);
    await cancelTagged((tag) => tag.b === scope.branchId && tag.g === groupTag(group));
    delete groups[group];
    const future = items.filter((n) => n.at.getTime() > now.getTime());
    const ids: string[] = [];
    if (future.length && (await notificationPermission()) === 'granted') {
      try {
        await prepare();
        for (const n of future) {
          const data: Tag = { b: scope.branchId, g: groupTag(group) };
          ids.push(
            await Notifications.scheduleNotificationAsync({
              content: { title: n.title, body: n.body, data },
              trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: n.at, channelId: CHANNEL },
            }),
          );
        }
        groups[group] = { version, ids, times: future.map((n) => n.at.getTime()) };
      } catch {
        await cancelIds(ids);
        return 0;
      }
    }
    store[scope.profileId] = groups;
    try {
      await write(scope.branchId, store, now.getTime());
    } catch {
      // Not saved means not findable later: take them back.
      await cancelIds(ids);
      return 0;
    }
    return ids.length;
  });
}

export function cancelGroup(scope: NotificationScope, group: string): Promise<void> {
  return keepOnly(scope, (g) => g !== group);
}

/** Removes every group of this profile for which `keep` says no. */
export function keepOnly(scope: NotificationScope, keep: (group: string) => boolean): Promise<void> {
  return inOrder(async () => {
    const store = await read(scope.branchId);
    const groups = store[scope.profileId];
    if (!groups) return;
    const gone = Object.keys(groups).filter((g) => !keep(g));
    if (!gone.length) return;
    for (const g of gone) {
      await cancelIds(groups[g]?.ids ?? []);
      delete groups[g];
    }
    await write(scope.branchId, store, Date.now());
  });
}

/** Part of signing out of a branch: every notification of every profile there. Never throws. */
export function cancelBranchNotifications(branchId: string): Promise<void> {
  return inOrder(async () => {
    const store = await read(branchId);
    await cancelIds(Object.values(store).flatMap((groups) => Object.values(groups).flatMap((g) => g.ids)));
    await cancelTagged((tag) => tag.b === branchId);
    try {
      await SecureStore.deleteItemAsync(localNotificationsKey(branchId), options);
    } catch {
      // Nothing saved.
    }
  }).catch(() => undefined);
}
