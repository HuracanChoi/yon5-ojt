import { useEffect, useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { getSession, isValidCode, saveSession } from '@/lib/quizStore';
import { isBackendReady } from '@/lib/supabase';
import { clearAdminFlag, loginWithCode, setAdminFlag } from '@/lib/adminApi';

export default function LoginPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const redirectParam = searchParams.get('redirect') ?? '';
  const redirectTo =
    redirectParam.startsWith('/') && !redirectParam.startsWith('//') ? redirectParam : '/';
  const [nickname, setNickname] = useState('');
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (getSession()) {
      navigate(redirectTo, { replace: true });
    }
  }, [navigate, redirectTo]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    const trimmedNickname = nickname.trim();
    const trimmedCode = code.trim();

    if (trimmedNickname.length < 2) {
      setError('닉네임을 2자 이상 입력해 주세요.');
      return;
    }
    if (!isValidCode(trimmedCode)) {
      setError('쿠코드를 2자 이상 입력해 주세요. 영문·숫자 구분 없이 사용할 수 있습니다.');
      return;
    }

    setError('');
    setSubmitting(true);
    clearAdminFlag();

    // 관리자이거나, 관리자가 등록한 회원만 로그인할 수 있다.
    if (isBackendReady) {
      try {
        const result = await loginWithCode(trimmedCode);
        if (!result.allowed) {
          setError('등록되지 않은 쿠코드예요. 매니저에게 회원 등록을 요청해 주세요.');
          setSubmitting(false);
          return;
        }
        // 대소문자가 달라도 통과하며, 이후 기록은 저장된 표기로 통일된다.
        const canonicalCode = (result.code || trimmedCode).trim();
        if (result.isAdmin) setAdminFlag(canonicalCode);
        saveSession(
          result.isAdmin ? trimmedNickname : result.nickname || trimmedNickname,
          canonicalCode,
        );
      } catch (loginError) {
        setError(
          loginError instanceof Error
            ? loginError.message
            : '로그인 확인에 실패했어요. 잠시 후 다시 시도해 주세요.',
        );
        setSubmitting(false);
        return;
      }
    } else {
      saveSession(trimmedNickname, trimmedCode);
    }

    setSubmitting(false);
    navigate(redirectTo, { replace: true });
  };

  return (
    <div className="min-h-screen bg-background-100 text-foreground-950 relative overflow-hidden">
      <div
        aria-hidden
        className="pointer-events-none absolute -top-40 left-1/2 h-[300px] w-[420px] md:h-[420px] md:w-[620px] -translate-x-1/2 rounded-full bg-accent-500/12 blur-[130px]"
      ></div>

      <div className="relative z-10 min-h-screen flex flex-col items-center justify-center px-4 md:px-6 py-10 md:py-16">
        <div className="flex items-center gap-2 md:gap-3">
          <span className="w-9 h-9 md:w-12 md:h-12 rounded-lg bg-primary-500 flex items-center justify-center text-white shrink-0">
            <i className="ri-rocket-2-fill text-[22px] md:text-[34px]"></i>
          </span>
          <span className="font-heading text-[18px] md:text-[25.5px] font-black tracking-tight text-foreground-950 leading-tight">
            YON5 OB 신규 관리자 <span className="text-primary-500">OJT TEST</span>
          </span>
        </div>

        <div className="mt-5 md:mt-8 w-full max-w-[620px] bg-background-50 border border-background-200 rounded-xl p-5 md:p-10 animate-fade-up">
          <h1 className="font-heading text-[22px] md:text-[31.5px] font-black tracking-tight text-foreground-950">
            쿠코드로 로그인
          </h1>
          <p className="mt-2 md:mt-2.5 text-[13.5px] md:text-[18.5px] leading-relaxed text-foreground-600 break-keep">
            매니저가 등록한 쿠코드로만 로그인할 수 있습니다. 닉네임과 발급받은 쿠코드를
            입력해 주세요.
          </p>

          <form onSubmit={handleSubmit} className="mt-5 md:mt-7 space-y-4 md:space-y-5" noValidate>
            <label className="block min-w-0">
              <span className="block text-[13px] md:text-[17.5px] font-label font-bold text-foreground-600 mb-1.5 md:mb-2">
                닉네임
              </span>
              <input
                name="name"
                type="text"
                value={nickname}
                onChange={(event) => {
                  setNickname(event.target.value);
                  setError('');
                }}
                placeholder="예: Huracan"
                autoComplete="off"
                className="w-full h-12 md:h-16 box-border px-4 md:px-5 rounded-lg border border-background-200 bg-background-100 text-[15px] md:text-[21px] text-foreground-950 placeholder:text-foreground-500 focus:outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 transition-colors"
              />
            </label>

            <label className="block min-w-0">
              <span className="block text-[13px] md:text-[17.5px] font-label font-bold text-foreground-600 mb-1.5 md:mb-2">
                쿠코드
              </span>
              <input
                name="phone"
                type="text"
                value={code}
                onChange={(event) => {
                  setCode(event.target.value);
                  setError('');
                }}
                placeholder="쿠코드를 입력하세요"
                autoComplete="off"
                autoCapitalize="none"
                spellCheck={false}
                className="w-full h-12 md:h-16 box-border px-4 md:px-5 rounded-lg border border-background-200 bg-background-100 text-[15px] md:text-[21px] text-foreground-950 placeholder:text-foreground-500 focus:outline-none focus:border-primary-500 focus:ring-2 focus:ring-primary-500/20 transition-colors"
              />
              <span className="mt-1.5 md:mt-2 block text-[12.5px] md:text-[16.5px] leading-relaxed text-foreground-500 break-keep">
                등록된 쿠코드가 아니면 로그인할 수 없어요. 영문·숫자 제한은 없고,
                대소문자는 구분하지 않습니다.
              </span>
            </label>

            {error ? (
              <p className="flex items-start gap-1.5 text-[13.5px] md:text-[18px] leading-relaxed text-primary-700 bg-primary-50 border border-primary-200 rounded-md px-3 py-2">
                <i className="ri-error-warning-line text-[16px] md:text-[21px] mt-0.5"></i>
                <span>{error}</span>
              </p>
            ) : null}

            <button
              type="submit"
              disabled={submitting}
              className="w-full h-12 md:h-16 inline-flex items-center justify-center gap-2 rounded-lg bg-primary-500 text-white text-[15px] md:text-[21px] font-label font-bold whitespace-nowrap hover:bg-primary-600 disabled:cursor-not-allowed disabled:bg-background-300 disabled:text-foreground-500 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary-400"
            >
              로그인하고 테스트 시작
            </button>
          </form>

          <p className="mt-4 md:mt-6 text-[12.5px] md:text-[16.5px] leading-relaxed text-foreground-500 break-keep">
            쿠코드가 없거나 기억나지 않으면 매니저에게 문의해 주세요. 응시 기록은 서버에
            저장되어 관리자가 확인할 수 있습니다.
          </p>
        </div>

        <p className="mt-5 md:mt-6 text-[12.5px] md:text-[16.5px] text-foreground-500 text-center px-2">
          © 2027 YON5 OB · 신규 관리자 OJT 체크리스트 TEST
        </p>
      </div>
    </div>
  );
}