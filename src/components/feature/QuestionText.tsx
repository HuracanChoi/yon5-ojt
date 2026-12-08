/**
 * 시험지처럼 문제 문장 안의 부정 표현(않은·아닌·틀린 등)에만 밑줄을 그어 주는 컴포넌트.
 * 예) "존타입과 온도 구분이 올바르게 연결되어 있지 않은 것은?" → "않은"에 밑줄
 */
type QuestionTextProps = {
  text: string;
  /** 밑줄 색상 등을 바꾸고 싶을 때 덧붙이는 클래스 */
  underlineClassName?: string;
};

/**
 * 부정 표현만 정확히 잡는다. "않"이 들어가는 표현은 부정 의미이므로 안전하고,
 * "아닌/아니라/아니다"는 긴 표현을 먼저 두어 잘리지 않게 한다.
 */
const NEGATIVE_SOURCE =
  '(아니라|아니다|아닌|아니면|않은|않는|않다|않음|않고|틀린|틀렸|틀리|제외)';

const buildPattern = () => new RegExp(NEGATIVE_SOURCE, 'g');

export default function QuestionText({ text, underlineClassName }: QuestionTextProps) {
  if (!text) return null;

  const parts = text.split(buildPattern());
  const underline = ['underline decoration-2 underline-offset-[5px]', underlineClassName]
    .filter(Boolean)
    .join(' ');

  return (
    <>
      {parts.map((part, index) => {
        if (!part) return null;
        const highlighted = index % 2 === 1;
        return highlighted ? (
          <span key={`highlight-${index}`} className={underline}>
            {part}
          </span>
        ) : (
          <span key={`plain-${index}`}>{part}</span>
        );
      })}
    </>
  );
}