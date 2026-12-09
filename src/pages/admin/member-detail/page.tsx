import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import SiteHeader from '@/components/feature/SiteHeader';
import AdminGuard from '@/components/feature/AdminGuard';
import Button, { buttonStyles } from '@/components/base/Button';
import { getSession } from '@/lib/quizStore';
import { fetchMemberStats, type MemberStats } from '@/lib/adminApi';
import { useCourses } from '@/lib/courses';
import WrongAnswerList from '@/pages/admin/member-detail/components/WrongAnswerList';
import PracticalHistory from '@/pages/admin/member-detail/components/PracticalHistory';
import CourseAccuracyPanel, {
  buildCourseRows,
} from '@/pages/admin/member-detail/components/CourseAccuracyPanel';

function formatDateTime(value: string): string {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  const hours = `${date.getHours()}`.padStart(2, '0');
  const minutes = `${date.getMinutes()}`.padStart(2, '0');
  return `${date.getFullYear()}.${month}.${day} ${hours}:${minutes}`;
}

function formatDate(value: string): string {
  if (!value) return '-';
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '-';
  const month = `${date.getMonth() + 1}`.padStart(2, '0');
  const day = `${date.getDate()}`.padStart(2, '0');
  return `${date.getFullYear()}.${month}.${day}`;
}

type StatCardProps = {
  label: string;
  value: string;
  unit: string;
  icon: string;
  tone: 'primary' | 'accent' | 'secondary' | 'neutral';
  caption: string;
};

const toneClasses: Record<StatCardProps['tone'], { icon: string; caption: string }> = {
  primary: { icon: 'bg-primary-100 text-primary-600', caption: 'text-primary-700' },
  accent: { icon: 'bg-accent-100 text-accent-900', caption: 'text-accent-900' },
  secondary: { icon: 'bg-secondary-100 text-secondary-900', caption: 'text-secondary-900' },
  neutral: { icon: 'bg-background-200/70 text-foreground-700', caption: 'text-foreground-600' },
};

function StatCard({ label, value, unit, icon, tone, caption }: StatCardProps) {
  const styles = toneClasses[tone];
  return (
    <div className="bg-background-50 border border-background-200 rounded-lg p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-[17px] font-label font-bold text-foreground-600">{label}</p>
        <span className={`w-8 h-8 rounded-md flex items-center justify-center shrink-0 ${styles.icon}`}>
          <i className={`${icon} text-[22px]`}></i>
        </span>
      </div>
      <p className="mt-2 font-heading text-[31px] font-black text-foreground-950 leading-none">
        {value}
        <span className="ml-1 text-[17px] font-bold text-foreground-500">{unit}</span>
      </p>
      <p className={`mt-1.5 text-[16px] ${styles.caption}`}>{caption}</p>
    </div>
  );
}

export default function AdminMemberDetailPage() {
  const { id = '' } = useParams();
  const session = getSession();
  const code = session?.code ?? '';
  const [stats, setStats] = useState<MemberStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // 과정 관리에 등록된 순서를 그대로 화면 순서로 사용한다.
  const { courses } = useCourses();
  const courseOrder = useMemo(() => courses.map((course) => course.name), [courses]);

  // 세부 업무 점수는 문항이 적어 편차가 크므로 과정 단위로 합산해 부족한 과정을 찾는다.
  const courseRows = useMemo(
    () => buildCourseRows(stats?.subjects ?? [], courseOrder),
    [stats, courseOrder],
  );

  // 화면 순서와 별개로, 실제 응시한 과정 중 정답률이 가장 낮은 과정을 고른다.
  const weakCourse =
    [...courseRows]
      .filter((row) => row.answeredCount > 0)
      .sort((a, b) => a.accuracy - b.accuracy)[0] ?? null;

  // 정답률이 높은 과정을 '부족하다'고 표시하지 않도록 구간별 어투를 나눈다.
  const weakCourseStyle = (() => {
    if (!weakCourse) return null;
    const accuracy = weakCourse.accuracy;
    if (accuracy >= 80) {
      return {
        box: 'bg-secondary-50 border-secondary-200',
        icon: 'bg-secondary-100 text-secondary-900',
        label: 'text-secondary-900',
        title: accuracy >= 100 ? '전 과정 만점' : '가장 낮은 정답률',
        glyph: accuracy >= 100 ? 'ri-award-line' : 'ri-thumb-up-line',
        action: 'outline' as const,
      };
    }
    if (accuracy >= 60) {
      return {
        box: 'bg-accent-50 border-accent-200',
        icon: 'bg-accent-100 text-accent-900',
        label: 'text-accent-900',
        title: '조금 더 보완할 과정',
        glyph: 'ri-focus-3-line',
        action: 'secondary' as const,
      };
    }
    return {
      box: 'bg-primary-50 border-primary-200',
      icon: 'bg-primary-100 text-primary-600',
      label: 'text-primary-700',
      title: '가장 부족한 과정',
      glyph: 'ri-alert-line',
      action: 'secondary' as const,
    };
  })();

  const load = useCallback(async () => {
    if (!id) {
      setError('확인할 계정을 찾을 수 없어요.');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    try {
      const result = await fetchMemberStats(code, id);
      setStats(result);
    } catch (loadError) {
      setError(
        loadError instanceof Error ? loadError.message : '점수 현황을 불러오지 못했어요.',
      );
    } finally {
      setLoading(false);
    }
  }, [code, id]);

  useEffect(() => {
    void load();
  }, [load]);

  const summary = stats?.summary;
  const weak = stats?.weakSubject;

  return (
    <div className="min-h-screen bg-background-100 flex flex-col">
      <SiteHeader />

      <main className="flex-1 w-full max-w-[1400px] mx-auto px-4 md:px-6 lg:px-10 py-4 md:py-7">
        <div className="flex items-center gap-2 text-[18px] text-foreground-500 flex-wrap">
          <Link to="/" className="hover:text-primary-600">
            홈
          </Link>
          <i className="ri-arrow-right-s-line"></i>
          <Link to="/admin" className="hover:text-primary-600">
            매니저
          </Link>
          <i className="ri-arrow-right-s-line"></i>
          <Link to="/admin/members" className="hover:text-primary-600">
            관리자 현황
          </Link>
          <i className="ri-arrow-right-s-line"></i>
          <span className="text-foreground-700 font-label font-bold">
            {stats?.member.nickname ?? '점수 현황'}
          </span>
        </div>

        <AdminGuard>
          {loading ? (
            <div className="mt-3 bg-background-50 border border-background-200 rounded-lg py-20 flex flex-col items-center gap-3 text-foreground-500">
              <i className="ri-loader-4-line text-[36px] animate-spin"></i>
              <p className="text-[21px]">점수 현황을 불러오는 중입니다…</p>
            </div>
          ) : error ? (
            <div className="mt-3 bg-background-50 border border-primary-200 rounded-lg p-6 text-center">
              <i className="ri-error-warning-line text-[36px] text-primary-600"></i>
              <p className="mt-2 text-[20px] text-primary-700">{error}</p>
              <div className="mt-4 flex items-center justify-center gap-2">
                <Button variant="outline" size="md" onClick={() => void load()}>
                  <i className="ri-refresh-line text-[24px]"></i>
                  다시 시도
                </Button>
                <Link to="/admin/members" className={buttonStyles('primary', 'md')}>
                  <i className="ri-arrow-left-line text-[24px]"></i>
                  목록으로
                </Link>
              </div>
            </div>
          ) : stats && summary ? (
            <>
              <section className="mt-2 bg-background-50 border border-background-200 rounded-lg p-4 md:p-5">
                <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                  <span className="w-14 h-14 rounded-full bg-primary-50 border border-primary-100 text-primary-600 flex items-center justify-center font-black text-[24px] shrink-0">
                    {stats.member.nickname.slice(0, 1) || '?'}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <h1 className="font-heading text-[27px] md:text-[30px] font-black text-foreground-950">
                        {stats.member.nickname}
                      </h1>
                      {stats.member.isAdmin ? (
                        <span className="px-1.5 py-0.5 rounded bg-accent-100 border border-accent-200 text-accent-900 text-[15px] font-label font-bold whitespace-nowrap">
                          매니저
                        </span>
                      ) : (
                        <span className="px-1.5 py-0.5 rounded bg-background-200/70 border border-background-300/60 text-foreground-700 text-[15px] font-label font-bold whitespace-nowrap">
                          응시자
                        </span>
                      )}
                    </div>
                    <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[17.5px] text-foreground-500">
                      <span className="font-label font-bold text-foreground-700">
                        {stats.member.code}
                      </span>
                      <span>등록 {formatDate(stats.member.createdAt)}</span>
                      <span>총 응시 {summary.attemptCount}회</span>
                    </p>
                  </div>
                  <Link to="/admin/members" className={buttonStyles('outline', 'md', 'self-start shrink-0')}>
                    <i className="ri-arrow-left-line text-[24px]"></i>
                    목록으로
                  </Link>
                </div>
              </section>

              <div className="mt-3 grid grid-cols-2 lg:grid-cols-4 gap-3">
                <StatCard
                  label="전체 문제"
                  value={`${summary.totalQuestions}`}
                  unit="문항"
                  icon="ri-file-list-3-line"
                  tone="neutral"
                  caption="현재 등록된 문제"
                />
                <StatCard
                  label="푼 문제"
                  value={`${summary.answeredQuestions}`}
                  unit="문항"
                  icon="ri-quill-pen-line"
                  tone="secondary"
                  caption={`전체의 ${summary.progress}%`}
                />
                <StatCard
                  label="맞힌 문제"
                  value={`${summary.correctQuestions}`}
                  unit="문항"
                  icon="ri-checkbox-circle-line"
                  tone="primary"
                  caption="가장 최근 결과 기준"
                />
                <StatCard
                  label="정답률"
                  value={`${summary.accuracy}`}
                  unit="%"
                  icon="ri-bar-chart-2-line"
                  tone="accent"
                  caption={`평균 점수 ${summary.averageScore}%`}
                />
              </div>

              <section className="mt-3 bg-background-50 border border-background-200 rounded-lg p-4 md:p-5">
                <div className="flex items-center justify-between gap-2 flex-wrap">
                  <h2 className="font-heading text-[21.5px] font-black text-foreground-950">
                    전체 문제 진행도
                  </h2>
                  <span className="text-[17px] font-label font-bold text-foreground-600">
                    {summary.answeredQuestions} / {summary.totalQuestions} 문항
                  </span>
                </div>
                <div className="mt-2.5 w-full h-3 rounded-full bg-background-200 overflow-hidden">
                  <div
                    className="h-full rounded-full bg-primary-500 transition-all"
                    style={{ width: `${Math.min(100, summary.progress)}%` }}
                  ></div>
                </div>
                <p className="mt-2 text-[17px] text-foreground-600">
                  아직 풀지 않은 문제가{' '}
                  <span className="font-label font-bold text-foreground-900">
                    {Math.max(0, summary.totalQuestions - summary.answeredQuestions)}문항
                  </span>{' '}
                  남아 있습니다.
                </p>
              </section>

              {weakCourse && weakCourseStyle ? (
                <section className={`mt-3 border rounded-lg p-4 md:p-5 ${weakCourseStyle.box}`}>
                  <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                    <span className={`w-11 h-11 rounded-lg flex items-center justify-center shrink-0 ${weakCourseStyle.icon}`}>
                      <i className={`${weakCourseStyle.glyph} text-[26px]`}></i>
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className={`text-[16.5px] font-label font-bold ${weakCourseStyle.label}`}>
                        {weakCourseStyle.title}
                      </p>
                      <p className="mt-0.5 text-[21px] font-bold text-foreground-950">
                        {weakCourse.name}
                        <span className={`ml-2 text-[17.5px] font-label font-bold ${weakCourseStyle.label}`}>
                          정답률 {weakCourse.accuracy}%
                        </span>
                      </p>
                      <p className="mt-1 text-[17px] text-foreground-600">
                        이 과정 {weakCourse.subjectCount}개 세부 업무에서 합산{
                          weakCourse.answeredCount
                        }문항 중 {weakCourse.correctCount}문항을 맞혔습니다.
                        {weakCourse.accuracy >= 80
                          ? ' 충분히 높은 정답률이라 보완이 꼭 필요한 과정은 아닙니다.'
                          : ''}
                      </p>
                    </div>
                    <Link
                      to={`/subjects/${encodeURIComponent(weakCourse.name)}?level=basic`}
                      className={buttonStyles(weakCourseStyle.action, 'md', 'self-start shrink-0')}
                    >
                      <i className="ri-play-line text-[24px]"></i>
                      과정 보기
                    </Link>
                  </div>
                </section>
              ) : null}

              {courseRows.length > 0 ? (
                <CourseAccuracyPanel rows={courseRows} />
              ) : null}

              <PracticalHistory
                code={code}
                memberCode={stats.member.code}
                records={stats.practical}
                summary={stats.practicalSummary}
              />

              {weak ? (
                <section className="mt-3 bg-accent-50 border border-accent-200 rounded-lg p-4 md:p-5">
                  <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                    <span className="w-11 h-11 rounded-lg bg-accent-100 text-accent-900 flex items-center justify-center shrink-0">
                      <i className="ri-alert-line text-[26px]"></i>
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="text-[16.5px] font-label font-bold text-accent-900">
                        가장 취약한 세부 업무
                      </p>
                      <p className="mt-0.5 text-[21px] font-bold text-foreground-950">
                        {weak.title}
                        <span className="ml-2 text-[17.5px] font-label font-bold text-accent-900">
                          정답률 {weak.accuracy}%
                        </span>
                      </p>
                      <p className="mt-1 text-[17px] text-foreground-600">
                        {weak.answeredCount}문항 중 {weak.correctCount}문항을 맞혔습니다.
                        {weak.lastScore !== null && weak.lastTotal !== null
                          ? ` 최근 응시 ${weak.lastScore}/${weak.lastTotal}점.`
                          : ''}
                      </p>
                    </div>
                    <Link
                      to={`/quiz/${weak.id}`}
                      className={buttonStyles('secondary', 'md', 'self-start shrink-0')}
                    >
                      <i className="ri-play-line text-[24px]"></i>
                      다시 풀기
                    </Link>
                  </div>
                </section>
              ) : (
                <section className="mt-3 bg-background-50 border border-background-200 rounded-lg px-4 py-4 flex items-start gap-2.5">
                  <i className="ri-information-line text-[24px] text-foreground-500 mt-0.5"></i>
                  <p className="text-[17.5px] text-foreground-600">
                    아직 응시 기록이 없어 취약 세부 업무를 계산할 수 없어요. 응시를 시작하면 세부 업무별
                    정답률이 표시됩니다.
                  </p>
                </section>
              )}

              <section className="mt-3">
                <h2 className="font-heading text-[21.5px] font-black text-foreground-950">
                  최근 응시 기록
                </h2>
                {stats.recent.length === 0 ? (
                  <div className="mt-2 bg-background-50 border border-background-200 rounded-lg py-10 text-center">
                    <i className="ri-file-chart-line text-[32px] text-foreground-400"></i>
                    <p className="mt-1.5 text-[19px] text-foreground-500">아직 응시 기록이 없어요.</p>
                  </div>
                ) : (
                  <ul className="mt-2 bg-background-50 border border-background-200 rounded-lg divide-y divide-background-200">
                    {stats.recent.map((attempt) => {
                      const ratio = attempt.total
                        ? Math.round((attempt.score / attempt.total) * 100)
                        : 0;
                      return (
                        <li
                          key={attempt.id}
                          className="px-4 py-3 flex items-center gap-2.5 flex-wrap"
                        >
                          <span className="flex-1 min-w-0 text-[18px] font-bold text-foreground-950 truncate">
                            {attempt.subjectTitle}
                          </span>
                          <span className="text-[16.5px] text-foreground-500 whitespace-nowrap">
                            {formatDateTime(attempt.createdAt)}
                          </span>
                          <span className="text-[18px] font-label font-bold text-foreground-900 whitespace-nowrap">
                            {attempt.score}/{attempt.total}
                          </span>
                          <span
                            className={[
                              'px-2 py-0.5 rounded text-[15.5px] font-label font-bold whitespace-nowrap',
                              ratio >= 80
                                ? 'bg-primary-100 text-primary-700'
                                : ratio >= 50
                                  ? 'bg-secondary-100 text-secondary-900'
                                  : 'bg-accent-100 text-accent-900',
                            ].join(' ')}
                          >
                            {ratio}%
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                )}
              </section>

              <WrongAnswerList items={stats.wrongAnswers} />
            </>
          ) : null}
        </AdminGuard>
      </main>
    </div>
  );
}