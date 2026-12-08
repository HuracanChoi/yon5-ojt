import { Link } from 'react-router-dom';
import { buttonStyles } from '@/components/base/Button';
import type { Subject } from '@/mocks/subjects';
import type { Attempt } from '@/lib/quizStore';
import { levelLabel } from '@/lib/courses';

type SubjectCardProps = {
  subject: Subject;
  attempt: Attempt | null;
  index: number;
};

export default function SubjectCard({ subject, attempt, index }: SubjectCardProps) {
  const percent = attempt ? Math.round((attempt.score / attempt.total) * 100) : 0;
  const passed = percent >= 60;
  const target = attempt ? `/result/${subject.id}` : `/quiz/${subject.id}`;

  return (
    <Link
      to={target}
      className="group flex flex-col bg-background-50 border border-background-200 rounded-lg overflow-hidden hover:border-primary-400 transition-colors animate-fade-up"
      style={{ animationDelay: `${Math.min(index, 6) * 60}ms` }}
    >
      <div className="flex-1 p-4 md:p-5">
        <div className="flex items-start justify-between gap-2">
          <span className="w-9 h-9 md:w-11 md:h-11 rounded-lg bg-primary-100 text-primary-600 flex items-center justify-center shrink-0">
            <i className={`${subject.icon} text-[22px] md:text-[30px]`}></i>
          </span>
          <div className="flex items-center gap-1.5 shrink-0">
            <span
              className={[
                'px-1.5 md:px-2 py-0.5 rounded text-[11.5px] md:text-[16.5px] font-label font-bold border whitespace-nowrap',
                subject.level === 'advanced'
                  ? 'bg-accent-100 text-accent-800 border-accent-200'
                  : 'bg-background-100 text-primary-600 border-primary-100',
              ].join(' ')}
            >
              {levelLabel(subject.level)}
            </span>
            {attempt ? (
              <span
                className={[
                  'px-1.5 md:px-2 py-0.5 rounded text-[11.5px] md:text-[16.5px] font-label font-bold text-white whitespace-nowrap',
                  passed ? 'bg-secondary-500 text-foreground-950' : 'bg-primary-500',
                ].join(' ')}
              >
                {passed ? '합격' : '재응시'} · {percent}점
              </span>
            ) : null}
          </div>
        </div>

        <p className="mt-3 md:mt-3.5 text-[11.5px] md:text-[16.5px] font-label font-bold text-foreground-500">
          {subject.category} · {levelLabel(subject.level)} 과정
        </p>
        <h3 className="mt-1 font-heading text-[17px] md:text-[23px] font-bold text-foreground-950 leading-snug">
          {subject.title}
        </h3>
        <p className="mt-1.5 md:mt-2 text-[13px] md:text-[18px] text-foreground-600 leading-[1.7] md:leading-relaxed line-clamp-3">
          {subject.description}
        </p>
        <div className="mt-3 md:mt-3.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px] md:text-[16.5px] text-foreground-500">
          <span className="inline-flex items-center gap-1 whitespace-nowrap">
            <i className="ri-file-list-3-line"></i> {subject.questions.length}문항
          </span>
          <span className="inline-flex items-center gap-1 whitespace-nowrap">
            <i className="ri-time-line"></i> 약 {subject.estimatedMinutes}분
          </span>
        </div>
      </div>

      <div className="px-4 md:px-5 py-3 md:py-4 border-t border-background-200 flex items-center justify-between gap-2">
        {attempt ? (
          <div className="leading-tight">
            <p className="text-[11.5px] md:text-[16.5px] text-foreground-500">내 점수</p>
            <p className="font-heading text-[18px] md:text-[24px] font-black text-primary-600">
              {percent}
              <span className="text-[12px] md:text-[16.5px] text-foreground-500 font-bold">점</span>
            </p>
          </div>
        ) : (
          <div className="leading-tight">
            <p className="text-[11.5px] md:text-[16.5px] text-foreground-500">응시 상태</p>
            <p className="mt-0.5 font-heading text-[14.5px] md:text-[19.5px] font-bold text-foreground-800">
              아직 안 풀었어요
            </p>
          </div>
        )}
        <span className={buttonStyles(attempt ? 'outline' : 'primary', 'sm')}>
          {attempt ? '결과 보기' : '응시하기'}
          <i className="ri-arrow-right-s-line text-[24px]"></i>
        </span>
      </div>
    </Link>
  );
}