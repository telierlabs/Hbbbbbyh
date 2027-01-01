import { collection, getDocs } from 'firebase/firestore';
import { db } from './firebase';
import { callApi } from './api';

// Email dari kotak langganan di Home (ditulis oleh server)
export const saveSubscriber = async (email: string) => {
  await callApi('/api/public', { type: 'subscribe', email: email.trim().toLowerCase() });
};

export const listSubscribers = async (): Promise<string[]> => {
  const snap = await getDocs(collection(db, 'subscribers'));
  const set = new Set<string>();
  snap.forEach((d: any) => { const e = d.data()?.email; if (e) set.add(e); });
  return Array.from(set).sort();
};
