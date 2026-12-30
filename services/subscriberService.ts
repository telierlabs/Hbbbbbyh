import { addDoc, collection, getDocs } from 'firebase/firestore';
import { db } from './firebase';

// Email dari kotak langganan di Home
export const saveSubscriber = async (email: string) => {
  await addDoc(collection(db, 'subscribers'), { email: email.trim().toLowerCase(), createdAt: new Date().toISOString() });
};

export const listSubscribers = async (): Promise<string[]> => {
  const snap = await getDocs(collection(db, 'subscribers'));
  const set = new Set<string>();
  snap.forEach((d: any) => { const e = d.data()?.email; if (e) set.add(e); });
  return Array.from(set).sort();
};
