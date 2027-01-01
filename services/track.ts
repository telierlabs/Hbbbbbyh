import { callApi } from './api';
import { visitorId } from './analytics';

// Catat klik produk atau iklan (perangkat admin tidak dihitung)
export const trackClick = (pid: string) => {
  try {
    if (localStorage.getItem('admin_secret_code')) return;
    callApi('/api/public', { type: 'click', pid, vid: visitorId(), from: location.pathname }, { keepalive: true }).catch(() => {});
  } catch { /* tidak boleh mengganggu */ }
};
