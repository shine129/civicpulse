import { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { countUnreadNotifications } from '@/lib/api';

export function useUnreadNotifications(): number {
  const { user, configured } = useAuth();
  const location = useLocation();
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!configured || !user) {
      setCount(0);
      return;
    }
    let active = true;
    countUnreadNotifications(user.id)
      .then((value) => {
        if (active) setCount(value);
      })
      .catch(() => {
        if (active) setCount(0);
      });
    return () => {
      active = false;
    };
  }, [user, configured, location.pathname]);

  return count;
}
