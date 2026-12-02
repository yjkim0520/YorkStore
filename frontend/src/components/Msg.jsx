import { useCallback, useEffect, useRef, useState } from 'react';

/** Small hook + component for success / error banners. kind = 'ok' | 'err'. */
export function useMsg() {
  const [msg, setMsg] = useState(null);
  const timer = useRef();
  const show = useCallback((text, kind = 'ok') => {
    clearTimeout(timer.current);
    setMsg({ text, kind });
    if (kind === 'ok') timer.current = setTimeout(() => setMsg(null), 4000);
  }, []);
  useEffect(() => () => clearTimeout(timer.current), []);
  return [msg, show, () => setMsg(null)];
}

export default function Msg({ msg }) {
  return msg ? <div className={`msg show ${msg.kind}`}>{msg.text}</div> : null;
}
