import { Link, useLocation } from 'react-router-dom';

export default function NotFound() {
  const location = useLocation();

  return (
    <div className="min-h-screen bg-background-100 text-foreground-950 flex flex-col items-center justify-center px-4 py-16">
      <div className="w-full max-w-[560px] bg-background-50 border border-background-200 rounded-xl p-8 md:p-10 text-center">
        <span className="w-14 h-14 mx-auto rounded-lg bg-accent-100 text-accent-700 flex items-center justify-center">
          <i className="ri-compass-3-line text-[32px]"></i>
        </span>
        <h1 className="mt-5 font-heading text-[27px] md:text-[31.5px] font-black tracking-tight">
          찾으시는 페이지가 없습니다
        </h1>
        <p className="mt-3 text-[18px] leading-relaxed text-foreground-600">
          주소가 바뀌었거나 삭제된 페이지예요. 아래 버튼으로 홈에 돌아가 다시
          확인해 주세요.
        </p>
        <p className="mt-4 text-[16.5px] text-foreground-500 break-all">
          요청한 주소: {location.pathname}
        </p>
        <div className="mt-7 flex flex-col sm:flex-row gap-2.5 justify-center">
          <Link
            to="/"
            className="inline-flex items-center justify-center gap-2 h-12 px-6 rounded-md bg-primary-500 text-white text-[18px] font-label font-bold whitespace-nowrap hover:bg-primary-600 transition-colors"
          >
            <i className="ri-home-5-line text-[21px]"></i>
            홈으로 이동
          </Link>
          <Link
            to="/practical"
            className="inline-flex items-center justify-center gap-2 h-12 px-6 rounded-md border border-background-200 bg-background-50 text-foreground-800 text-[18px] font-label font-bold whitespace-nowrap hover:bg-background-100 transition-colors"
          >
            <i className="ri-timer-flash-line text-[21px]"></i>
            실전 테스트
          </Link>
        </div>
      </div>
    </div>
  );
}