import {
  collection,
  doc,
  getCountFromServer,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { PartId } from '../data/computerParts';
import {
  auth,
  db,
  handleFirestoreError,
  isVerifiedOwner,
  OperationType,
  OWNER_EMAIL,
} from './firebase';

export interface PublicSiteConfig {
  announcement: string;
  featuredPart: PartId;
}

export interface TrafficStats {
  totalVisits: number;
  totalPartViews: number;
  totalSoloViews: number;
  uniqueSessionsRecent: number;
  dailyTraffic: { day: string; visits: number; views: number }[];
  topParts: { partId: PartId; views: number }[];
}

const VALID_PART_IDS: Set<string> = new Set([
  'system',
  'motherboard',
  'cpu',
  'cooler',
  'ram',
  'gpu',
  'ssd',
  'hdd',
  'psu',
  'peripherals',
]);

function getUtcDayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

function getSessionHash(): string {
  const key = 'clab_session_hash';
  try {
    const existing = sessionStorage.getItem(key);
    if (existing && /^[a-zA-Z0-9_-]{8,64}$/.test(existing)) {
      return existing;
    }
    const chars = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let generated = '';
    const arr = new Uint8Array(16);
    crypto.getRandomValues(arr);
    for (let i = 0; i < arr.length; i++) {
      generated += chars[arr[i] % chars.length];
    }
    sessionStorage.setItem(key, generated);
    return generated;
  } catch {
    return 'session00000001';
  }
}

function makeEventId(prefix: string): string {
  const arr = new Uint8Array(6);
  crypto.getRandomValues(arr);
  const rand = Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
  return `${prefix}_${Date.now()}_${rand}`.slice(0, 64);
}

export async function recordSiteVisit(): Promise<void> {
  const flagKey = 'clab_visit_logged';
  try {
    if (sessionStorage.getItem(flagKey) === '1') return;
    sessionStorage.setItem(flagKey, '1');
  } catch {
    // ignore storage errors
  }

  const eventId = makeEventId('v');
  const path = `visit_events/${eventId}`;
  try {
    await setDoc(doc(db, 'visit_events', eventId), {
      eventType: 'visit',
      partId: 'system',
      dayKey: getUtcDayKey(),
      sessionHash: getSessionHash(),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    // Fail gracefully if offline/quota without breaking 3D experience, still log diagnostic info
    console.warn('Visit telemetry skipped:', error instanceof Error ? error.message : String(error));
  }
  void path;
}

export async function recordPartView(partId: PartId, isSolo: boolean): Promise<void> {
  if (!VALID_PART_IDS.has(partId)) return;
  const cacheKey = 'clab_viewed_parts';
  const entryKey = `${isSolo ? 'solo' : 'pc'}_${partId}`;
  try {
    const raw = sessionStorage.getItem(cacheKey);
    const viewed: string[] = raw ? (JSON.parse(raw) as string[]) : [];
    if (viewed.includes(entryKey)) return;
    viewed.push(entryKey);
    sessionStorage.setItem(cacheKey, JSON.stringify(viewed.slice(-30)));
  } catch {
    // ignore storage errors
  }

  const eventId = makeEventId(isSolo ? 's' : 'p');
  try {
    await setDoc(doc(db, 'visit_events', eventId), {
      eventType: isSolo ? 'solo_view' : 'part_view',
      partId,
      dayKey: getUtcDayKey(),
      sessionHash: getSessionHash(),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    console.warn('Part view telemetry skipped:', error instanceof Error ? error.message : String(error));
  }
}

export async function fetchPublicSiteConfig(): Promise<PublicSiteConfig> {
  const path = 'site_config/public';
  try {
    const snap = await getDoc(doc(db, 'site_config', 'public'));
    if (!snap.exists()) {
      return { announcement: '', featuredPart: 'system' };
    }
    const data = snap.data();
    const featured = VALID_PART_IDS.has(String(data.featuredPart))
      ? (data.featuredPart as PartId)
      : 'system';
    return {
      announcement: typeof data.announcement === 'string' ? data.announcement.slice(0, 180) : '',
      featuredPart: featured,
    };
  } catch (error) {
    if (error instanceof Error && error.message.toLowerCase().includes('permission')) {
      handleFirestoreError(error, OperationType.GET, path);
    }
    return { announcement: '', featuredPart: 'system' };
  }
}

export async function savePublicSiteConfig(config: PublicSiteConfig): Promise<void> {
  if (!isVerifiedOwner(auth.currentUser)) {
    throw new Error('Unauthorized: Only Muhammad Zakki can update site settings.');
  }
  const path = 'site_config/public';
  const cleanAnnouncement = config.announcement.trim().slice(0, 180);
  const cleanPart: PartId = VALID_PART_IDS.has(config.featuredPart) ? config.featuredPart : 'system';

  try {
    await setDoc(doc(db, 'site_config', 'public'), {
      announcement: cleanAnnouncement,
      featuredPart: cleanPart,
      ownerEmail: OWNER_EMAIL,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function fetchTrafficStats(): Promise<TrafficStats> {
  if (!isVerifiedOwner(auth.currentUser)) {
    throw new Error('Unauthorized: Only Muhammad Zakki can view traffic statistics.');
  }

  const collPath = 'visit_events';
  const collRef = collection(db, collPath);

  try {
    const [visitCountSnap, partCountSnap, soloCountSnap, recentSnap] = await Promise.all([
      getCountFromServer(query(collRef, where('eventType', '==', 'visit'))),
      getCountFromServer(query(collRef, where('eventType', '==', 'part_view'))),
      getCountFromServer(query(collRef, where('eventType', '==', 'solo_view'))),
      getDocs(query(collRef, orderBy('createdAt', 'desc'), limit(250))),
    ]);

    const sessions = new Set<string>();
    const dayMap = new Map<string, { visits: number; views: number }>();
    const partMap = new Map<PartId, number>();

    recentSnap.forEach((d) => {
      const data = d.data();
      if (typeof data.sessionHash === 'string') sessions.add(data.sessionHash);
      const dayKey = typeof data.dayKey === 'string' ? data.dayKey : getUtcDayKey();
      const dayEntry = dayMap.get(dayKey) || { visits: 0, views: 0 };

      if (data.eventType === 'visit') {
        dayEntry.visits += 1;
      } else {
        dayEntry.views += 1;
        const pid = data.partId as PartId;
        if (VALID_PART_IDS.has(pid) && pid !== 'system') {
          partMap.set(pid, (partMap.get(pid) || 0) + 1);
        }
      }
      dayMap.set(dayKey, dayEntry);
    });

    const dailyTraffic = Array.from(dayMap.entries())
      .sort((a, b) => a[0].localeCompare(b[0]))
      .slice(-7)
      .map(([day, counts]) => ({ day, ...counts }));

    const topParts = Array.from(partMap.entries())
      .map(([partId, views]) => ({ partId, views }))
      .sort((a, b) => b.views - a.views);

    return {
      totalVisits: visitCountSnap.data().count,
      totalPartViews: partCountSnap.data().count,
      totalSoloViews: soloCountSnap.data().count,
      uniqueSessionsRecent: sessions.size,
      dailyTraffic,
      topParts,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, collPath);
  }
}

export async function clearRecentTrafficLogs(): Promise<number> {
  if (!isVerifiedOwner(auth.currentUser)) {
    throw new Error('Unauthorized: Only Muhammad Zakki can clear traffic logs.');
  }

  const collPath = 'visit_events';
  try {
    const snap = await getDocs(query(collection(db, collPath), limit(200)));
    if (snap.empty) return 0;
    const batch = writeBatch(db);
    snap.docs.forEach((docSnap) => {
      batch.delete(docSnap.ref);
    });
    await batch.commit();
    return snap.size;
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, collPath);
  }
}
