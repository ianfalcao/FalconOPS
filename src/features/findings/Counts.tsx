import { findingStatuses, severities, type Finding } from "./model";
export function Counts({
  findings,
  evidenceCount,
}: {
  findings: Finding[];
  evidenceCount: number;
}) {
  return (
    <>
      <h3>Achados por severidade</h3>
      <div className="metrics" aria-label="Achados por severidade">
        {Object.entries(severities).map(([k, v]) => (
          <div key={k}>
            <b>{findings.filter((f) => f.severity === k).length}</b>
            <small>{v}</small>
          </div>
        ))}
      </div>
      <h3>Achados por status</h3>
      <div className="metrics" aria-label="Achados por status">
        {Object.entries(findingStatuses).map(([k, v]) => (
          <div key={k}>
            <b>{findings.filter((f) => f.status === k).length}</b>
            <small>{v}</small>
          </div>
        ))}
      </div>
      <p>
        {findings.length} achado(s) · {evidenceCount} evidência(s)
      </p>
    </>
  );
}
