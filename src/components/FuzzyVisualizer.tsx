"use client";

import type { FuzzyCalculationTrace } from "@/lib/fuzzy";

interface Props {
  title: string;
  trace: FuzzyCalculationTrace;
}

const W = 460;
const H = 180;
const PAD_L = 36;
const PAD_R = 14;
const PAD_T = 16;
const PAD_B = 28;
const PW = W - PAD_L - PAD_R;
const PH = H - PAD_T - PAD_B;

const xPos = (v: number) => PAD_L + (v / 100) * PW;
const yPos = (mu: number) => PAD_T + (1 - mu) * PH;

function pointsAttr(pts: Array<[number, number]>): string {
  return pts.map(([x, y]) => `${xPos(x).toFixed(1)},${yPos(y).toFixed(1)}`).join(" ");
}

export function FuzzyVisualizer({ title, trace }: Props) {
  const aggPath = trace.aggregatedCurve.z
    .map((z, idx) => {
      const cmd = idx === 0 ? "M" : "L";
      return `${cmd}${xPos(z).toFixed(1)},${yPos(trace.aggregatedCurve.mu[idx] ?? 0).toFixed(1)}`;
    })
    .join(" ");

  const aggFill = `${aggPath} L${xPos(100).toFixed(1)},${yPos(0).toFixed(1)} L${xPos(0).toFixed(1)},${yPos(0).toFixed(1)} Z`;

  return (
    <div style={{ display: "grid", gap: 16 }}>
      <div className="grid-2">
        {/* Input Fuzzy Sets & Crisp Markers */}
        <div className="card" style={{ padding: 14, background: "#FAF9F6" }}>
          <div style={{ fontSize: 12.5, fontWeight: 700, color: "var(--navy)", marginBottom: 6 }}>
            Fungsi Keanggotaan Input ({title})
          </div>
          <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto", display: "block" }}>
            {[0, 0.5, 1].map((g) => (
              <g key={g}>
                <line
                  x1={PAD_L}
                  y1={yPos(g)}
                  x2={W - PAD_R}
                  y2={yPos(g)}
                  stroke="#E2E0D8"
                  strokeDasharray="3 3"
                />
                <text x={PAD_L - 6} y={yPos(g) + 4} textAnchor="end" fontSize="10" fill="#4C5670">
                  {g.toFixed(1)}
                </text>
              </g>
            ))}
            {[0, 20, 40, 60, 80, 100].map((t) => (
              <text key={t} x={xPos(t)} y={H - 8} textAnchor="middle" fontSize="10" fill="#4C5670">
                {t}
              </text>
            ))}
            {/* Rendah (0,0,20,40) */}
            <polyline
              fill="none"
              stroke="#A8202A"
              strokeWidth="2"
              points={pointsAttr([[0, 1], [20, 1], [40, 0], [100, 0]])}
            />
            {/* Sedang (20,50,80) */}
            <polyline
              fill="none"
              stroke="#6A7FC0"
              strokeWidth="2"
              points={pointsAttr([[0, 0], [20, 0], [50, 1], [80, 0], [100, 0]])}
            />
            {/* Tinggi (60,80,100,100) */}
            <polyline
              fill="none"
              stroke="#011E60"
              strokeWidth="2"
              points={pointsAttr([[0, 0], [60, 0], [80, 1], [100, 1]])}
            />

            {/* Crisp Marker: Akademik */}
            <line
              x1={xPos(trace.academicInput)}
              y1={PAD_T}
              x2={xPos(trace.academicInput)}
              y2={yPos(0)}
              stroke="#011E60"
              strokeWidth="2"
              strokeDasharray="4 2"
            />
            {/* Crisp Marker: Tes */}
            <line
              x1={xPos(trace.competencyInput)}
              y1={PAD_T}
              x2={xPos(trace.competencyInput)}
              y2={yPos(0)}
              stroke="#D99B00"
              strokeWidth="2"
              strokeDasharray="4 2"
            />
          </svg>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap", fontSize: 11.5, marginTop: 6 }}>
            <span className="mono" style={{ color: "#011E60" }}>
              -- Akademik: {trace.academicInput.toFixed(2)} (R:{trace.memberships.academic.LOW.toFixed(2)} | S:{trace.memberships.academic.MEDIUM.toFixed(2)} | T:{trace.memberships.academic.HIGH.toFixed(2)})
            </span>
            <span className="mono" style={{ color: "#9C6D00" }}>
              -- Tes: {trace.competencyInput.toFixed(2)} (R:{trace.memberships.competency.LOW.toFixed(2)} | S:{trace.memberships.competency.MEDIUM.toFixed(2)} | T:{trace.memberships.competency.HIGH.toFixed(2)})
            </span>
          </div>
        </div>

        {/* Aggregated Output Curve & Centroid Z* */}
        <div className="card" style={{ padding: 14, background: "#FAF9F6" }}>
          <div style={{ fontSize: 12.5, fontWeight: 700, color: "var(--navy)", marginBottom: 6 }}>
            Kurva Agregasi MAX &amp; Titik Centroid (Z* = {trace.suitabilityScore.toFixed(2)}%)
          </div>
          <svg viewBox={`0 0 ${W} ${H}`} style={{ width: "100%", height: "auto", display: "block" }}>
            {[0, 0.5, 1].map((g) => (
              <g key={g}>
                <line
                  x1={PAD_L}
                  y1={yPos(g)}
                  x2={W - PAD_R}
                  y2={yPos(g)}
                  stroke="#E2E0D8"
                  strokeDasharray="3 3"
                />
                <text x={PAD_L - 6} y={yPos(g) + 4} textAnchor="end" fontSize="10" fill="#4C5670">
                  {g.toFixed(1)}
                </text>
              </g>
            ))}
            {[0, 20, 40, 60, 80, 100].map((t) => (
              <text key={t} x={xPos(t)} y={H - 8} textAnchor="middle" fontSize="10" fill="#4C5670">
                {t}
              </text>
            ))}
            <path d={aggFill} fill="rgba(106, 127, 192, 0.34)" />
            <path d={aggPath} fill="none" stroke="#011E60" strokeWidth="2.2" />
            <line
              x1={xPos(trace.suitabilityScore)}
              y1={PAD_T}
              x2={xPos(trace.suitabilityScore)}
              y2={yPos(0)}
              stroke="#D99B00"
              strokeWidth="2.6"
            />
            <circle cx={xPos(trace.suitabilityScore)} cy={yPos(0)} r="4" fill="#F7B700" stroke="#011E60" />
          </svg>
          <div className="mono" style={{ fontSize: 11.5, color: "var(--text-muted)", marginTop: 6 }}>
            Z* = Σ(z·μ(z)) / Σμ(z) = {trace.centroidNumerator.toFixed(2)} / {trace.centroidDenominator.toFixed(2)} ={" "}
            <strong style={{ color: "var(--navy)" }}>{trace.suitabilityScore.toFixed(2)}%</strong>
          </div>
        </div>
      </div>

      {/* 9 Rule Base Table */}
      <div className="table-wrap">
        <table className="data-table">
          <thead>
            <tr>
              <th>Kode</th>
              <th>Aturan IF–THEN</th>
              <th>μ Akademik</th>
              <th>μ Tes</th>
              <th>α-predikat (MIN)</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {trace.ruleActivations.map((r) => {
              const active = r.alpha > 0;
              return (
                <tr key={r.ruleCode} style={active ? { background: "#FEF7DC" } : undefined}>
                  <td className="mono"><strong>{r.ruleCode}</strong></td>
                  <td>{r.description}</td>
                  <td className="mono">{r.academicDegree.toFixed(2)}</td>
                  <td className="mono">{r.competencyDegree.toFixed(2)}</td>
                  <td className="mono"><strong>{r.alpha.toFixed(2)}</strong></td>
                  <td>
                    <span className={active ? "badge badge-gold" : "badge"}>
                      {active ? "Aktif" : "0"}
                    </span>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
