import { useEffect, useState } from 'react';

// true di layar lebar (laptop, atau HP dengan "mode desktop")
const Q = '(min-width: 900px)';
export const useDesktop = () => {
  const [on, setOn] = useState(() => window.matchMedia(Q).matches);
  useEffect(() => {
    const mq = window.matchMedia(Q);
    const f = () => setOn(mq.matches);
    mq.addEventListener('change', f);
    return () => mq.removeEventListener('change', f);
  }, []);
  return on;
};
