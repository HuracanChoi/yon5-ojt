import { useCallback, useEffect, useState, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { buttonStyles } from '@/components/base/Button';
import { getSession } from '@/lib/quizStore';
import { verifyAdminCode } from '@/lib/adminApi';

type AdminGuardProps = {
  children: ReactNode;
};

export default function AdminGuard({ children }: AdminGuardProps) {
  const session = getSession();
  const [state, setState] = useState<'checking' | 'ok' | 'denied' | 'error'>('checking');
  const [message, setMessage] = useState('');

  const runCheck = useCallback(async () => {
    if (!session) {
      setState('denied');
      return;
    }
    setState('checking');
    setMessage('');
    try {
      const result = await verifyAdminCode(session.code);
      setState(result.isAdmin ? 'ok' : 'denied');
    } catch (error: unknown) {
      setMessage(error instanceof Error ? error.message : '매니저 확인에 실패했어요.');
      setState('error');
    }
  }, [session]);

  useEffect(() => {
    let alive = true;
    if (!session) {
      setState('denied');
      return () => {
        alive = false;
      };
    }
    setState('checking');
    setMessage('');
    verifyAdminCode(session.code)
      .then((result) => {
        if (!alive) return;
        setState(result.isAdmin ? 'ok' : 'denied');
      })
      .catch((error: unknown) => {
        if (!alive) return;
        setMessage(error instanceof Error ? error.message : '매니저 확인에 실패했어요.');
        setState('error');
      });
    return () => {
      alive = false;
    };
  }, [session?.code]);

  if (state === 'ok') return <>{children}</>;

  if (state === 'checking') {
    return (
      <div className="bg-background-50 border border-background-200 rounded-lg py-16 flex flex-col items-center gap-3 text-foreground-500">
        <i className="ri-loader-4-line text-[36px] animate-spin"></i>
        <p className="text-[21px]">매니저 권한을 확인하는 중입니다…</p>
      </div>
    );
  }

  const isError = state === 'error';

  return (
    <div className="bg-background-50 border border-background-200 rounded-lg p-8 text-center">
      <span className="w-12 h-12 rounded-full bg-primary-50 text-primary-600 inline-flex items-center justify-center">
        <i className={isError ? 'ri-wifi-off-line text-[36px]' : 'ri-lock-2-line text-[36px]'}></i>
      </span>
      <h2 className="mt-3 font-heading text-[27px] font-black text-foreground-950">
        {isError ? '잠시 연결이 끊겼어요' : '매니저만 들어갈 수 있어요'}
      </h2>
      <p className="mt-1.5 text-[19.5px] leading-relaxed text-foreground-600">
        {isError
          ? message || '서버 응답이 잠시 지연됐어요. 아래 버튼을 누르면 바로 다시 확인합니다.'
          : '로그인한 계정에 매니저 권한이 없습니다. 매니저에게 권한을 요청해 주세요.'}
      </p>
      <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
        {isError ? (
          <button type="button" onClick={() => void runCheck()} className={buttonStyles('primary', 'md')}>
            <i className="ri-refresh-line text-[24px]"></i>
            다시 확인
          </button>
        ) : null}
        <Link to="/" className={buttonStyles('outline', 'md')}>
          <i className="ri-arrow-left-line text-[24px]"></i>
          홈으로
        </Link>
      </div>
    </div>
  );
}