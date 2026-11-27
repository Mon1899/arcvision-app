'use client';
import { useEffect, useState, useRef } from 'react';

export default function ToastHost() {
  const [msg, setMsg] = useState('');
  const [show, setShow] = useState(false);
  const timerRef = useRef(null);

  useEffect(() => {
    function handler(e) {
      setMsg(e.detail);
      setShow(true);
      if (timerRef.current) clearTimeout(timerRef.current);
      timerRef.current = setTimeout(() => setShow(false), 2600);
    }
    window.addEventListener('app-toast', handler);
    return () => window.removeEventListener('app-toast', handler);
  }, []);

  return <div id="toast" className={show ? 'show' : ''}>{msg}</div>;
}
