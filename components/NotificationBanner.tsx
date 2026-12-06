import React, { useState, useEffect } from 'react';
import { getToken, onMessage } from 'firebase/messaging';
import { doc, setDoc } from 'firebase/firestore';
import { db, getMessagingInstance } from '../services/firebase';
import { useLocation } from 'react-router-dom';
import { UI } from '../theme';

// Vite hanya mengekspos variabel berawalan VITE_. Nama lama tetap dicoba sebagai cadangan.
const VAPID_KEY: string =
  (import.meta.env.VITE_VAPID_KEY as string | undefined) ||
  (import.meta.env.VAPID_KEY as string | undefined) ||
  '';

interface NotificationBannerProps {
  // true saat menu hamburger terbuka: banner disembunyikan supaya tidak menimpa menu
  hidden?: boolean;
}

const NotificationBanner: React.FC<NotificationBannerProps> = ({ hidden = false }) => {
  const [show, setShow] = useState(false);
  const [loading, setLoading] = useState(false);
  const location = useLocation();

  useEffect(() => {
    // Jangan tampilkan di halaman admin
    if (location.pathname.startsWith('/admin')) return;
    if (!('Notification' in window) || !('serviceWorker' in navigator)) return;
    if (Notification.permission === 'granted') return;
    if (Notification.permission === 'denied') return;
    if (localStorage.getItem('tn_notif_dismissed')) return;

    const timer = setTimeout(() => setShow(true), 6000);
    return () => clearTimeout(timer);
  }, [location.pathname]);

  const handleAllow = async () => {
    setLoading(true);
    try {
      const permission = await Notification.requestPermission();
      if (permission !== 'granted') { setShow(false); return; }

      const registration = await navigator.serviceWorker.register('/firebase-messaging-sw.js');
      const messaging = await getMessagingInstance();
      if (!messaging) { setShow(false); return; }

      const token = await getToken(messaging, {
        vapidKey: VAPID_KEY,
        serviceWorkerRegistration: registration,
      });

      if (token) {
        await setDoc(doc(db, 'fcm_tokens', token), {
          token,
          createdAt: new Date().toISOString(),
          ua: navigator.userAgent.substring(0, 100),
        });
      }

      onMessage(messaging, (payload) => {
        const { title, body } = payload.notification || {};
        if (title && Notification.permission === 'granted') {
          new Notification(title, { body: body || '', icon: '/favicon.ico' });
        }
      });

      localStorage.setItem('tn_notif_granted', 'true');
      setShow(false);
    } catch (err) {
      console.error('Notif error:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleDismiss = () => {
    setShow(false);
    localStorage.setItem('tn_notif_dismissed', 'true');
  };

  if (!show || hidden) return null;

  return (
    <>
      <style>{`
        @keyframes tn-notif-up {
          from { transform: translateY(16px); opacity: 0; }
          to { transform: translateY(0); opacity: 1; }
        }
      `}</style>
      <div
        role="dialog"
        aria-label="Aktifkan Breaking News"
        style={{
          position: 'fixed',
          bottom: 'calc(90px + env(safe-area-inset-bottom, 0px))',
          left: '16px', right: '16px',
          zIndex: 150, maxWidth: '400px', margin: '0 auto',
          background: 'rgba(13,13,13,0.88)',
          backdropFilter: UI.blur,
          WebkitBackdropFilter: UI.blur,
          border: `1px solid ${UI.line}`,
          borderRadius: '18px', padding: '18px',
          boxShadow: '0 8px 28px rgba(0,0,0,0.5)',
          animation: 'tn-notif-up 0.28s ease',
          fontFamily: UI.font,
          color: UI.text,
        }}
      >
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px', marginBottom: '16px' }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <p style={{ fontSize: '16px', fontWeight: 500, color: UI.text, margin: '0 0 6px' }}>
              Aktifkan Breaking News
            </p>
            <p style={{ fontSize: '14px', fontWeight: 400, color: UI.textSoft, margin: 0, lineHeight: 1.5 }}>
              Notif langsung saat ada berita penting.
            </p>
          </div>
        </div>
        <div style={{ display: 'flex', gap: '10px' }}>
          <button
            type="button"
            onClick={handleDismiss}
            style={{
              flex: 1, minHeight: '46px', borderRadius: '12px',
              background: 'transparent', border: `1px solid ${UI.line}`,
              color: UI.text, fontSize: '15px', fontWeight: 500,
              fontFamily: UI.font, cursor: 'pointer',
            }}
          >
            Nanti
          </button>
          <button
            type="button"
            onClick={handleAllow}
            disabled={loading}
            style={{
              flex: 1.6, minHeight: '46px', borderRadius: '12px',
              background: '#fff', border: 'none',
              color: '#000', fontSize: '15px', fontWeight: 600,
              fontFamily: UI.font, cursor: 'pointer',
              opacity: loading ? 0.7 : 1,
            }}
          >
            {loading ? 'Mengaktifkan...' : 'Aktifkan'}
          </button>
        </div>
      </div>
    </>
  );
};

export default NotificationBanner;
