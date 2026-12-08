import React from 'react';
import { useAuth } from '../AuthContext';
import { awardGamePoints } from '../services/progressLedger';

export function useGameReward() {
  const { profile } = useAuth();
  const [status, setStatus] = React.useState('');
  const [retry, setRetry] = React.useState<(() => void) | null>(null);
  const claimed = React.useRef(false);
  const generation = React.useRef(0);
  React.useEffect(() => () => { generation.current++; }, []);
  const reset = () => { claimed.current = false; generation.current++; setRetry(null); setStatus(''); };
  const award = async (points: number, badge?: string) => {
    if (claimed.current || !profile) return;
    claimed.current = true;
    const request = generation.current;
    setRetry(null);
    setStatus('Đang lưu sao trò chơi…');
    try {
      await awardGamePoints(profile.id, points, badge);
      if (request === generation.current) setStatus(`Đã lưu ${points} sao trò chơi.`);
    } catch (error) {
      if (request !== generation.current) return;
      if (error && typeof error === 'object' && 'retryable' in error && error.retryable === true) {
        claimed.current = false;
        setRetry(() => () => { if (request === generation.current) void award(points, badge); });
      }
      setStatus('Chưa xác nhận lưu sao trò chơi. Kiểm tra mạng và số sao trong hồ sơ.');
    }
  };
  return { award, reset, status, retry };
}

export function GameRewardStatus({ status, retry }: Pick<ReturnType<typeof useGameReward>, 'status' | 'retry'>) {
  if (!status) return null;
  return <div className="rounded-xl bg-white p-3 text-sm text-slate-800">
    <p role="status">{status}</p>
    {retry && <button className="font-bold text-blue-700" onClick={retry}>Thử lưu sao lại</button>}
  </div>;
}
