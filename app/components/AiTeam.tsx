import type { Report, Verdict } from "../../lib/analysis";

export type Team = { step: number; reports: Report[]; verdict?: Verdict; note?: string };

const MEMBERS = [
  { name: "차트 담당", color: "#6366f1", job: "이동평균·RSI·MACD를 보는 중" },
  { name: "재무 담당", color: "#0d9488", job: "결산 수치를 읽는 중" },
  { name: "시황 담당", color: "#d97706", job: "시장 지수를 확인하는 중" },
  { name: "팀장", color: "#be123c", job: "의견을 모으는 중" },
];

export default function AiTeam({ team }: { team: Team | null }) {
  return (
    <div className="team">
      {MEMBERS.map((m, i) => {
        const state = !team || team.step < i ? "idle" : team.step === i ? "work" : "done";
        const report = state === "done" ? team!.reports[i] : null;
        return (
          <article key={m.name} className={`desk ${state}`} style={{ "--c": m.color } as React.CSSProperties}>
            <div className="bubble">
              <strong>{m.name}</strong>
              {state === "idle" && "대기 중"}
              {state === "work" && `${m.job}...`}
              {report && (
                <>
                  <b>{i === 3 ? `${team!.verdict} ` : ""}{report.score == null ? "판단 보류" : `${report.score > 0 ? "+" : ""}${report.score}점`}</b>
                  <ul>{report.reasons.map((r) => <li key={r}>{r}</li>)}</ul>
                </>
              )}
            </div>
          </article>
        );
      })}
    </div>
  );
}
