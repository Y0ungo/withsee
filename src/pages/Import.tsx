// 데이터 불러오기: 학교에 이미 있는 기록을 CSV로 올린다 (NEIS 직접 연동 없음).
import { useState } from "react";
import { CSV_SCHEMAS, detectSchema, mergeInto, parseCsv } from "../data/csv";
import { useStore } from "../state/store";
import { findGaps } from "../engine/gaps";
import { emptyDataset } from "../types";
import { Notice } from "../components/ui";

const SAMPLE_AS_OF = "2026-12-18";

export function Import() {
  const { state, dispatch, rules, judgements } = useStore();
  // 놓친 지원 확인은 원자료를 다루는 담당자에게만 보인다
  const gaps = judgements.map((j) => ({ j, items: findGaps(j, state.data, rules, state.asOf) })).filter((g) => g.items.length > 0);
  const nameOf = (id: string) => {
    const s = state.data.students.find((x) => x.id === id);
    return s ? `${s.grade}-${s.classNo} ${s.number}번 ${s.name}` : id;
  };
  const [log, setLog] = useState<string[]>([]);

  async function loadSample() {
    let data = emptyDataset();
    const lines: string[] = [];
    for (const schema of CSV_SCHEMAS) {
      const res = await fetch(`${import.meta.env.BASE_URL}sample/${schema.file}`);
      const parsed = parseCsv(schema, await res.text());
      data = mergeInto(data, parsed);
      lines.push(`${schema.title}: ${parsed.rows.length}줄${parsed.errors.length ? ` (오류 ${parsed.errors.join(", ")})` : ""}`);
    }
    dispatch({ type: "loadData", data, files: CSV_SCHEMAS.map((s) => s.file) });
    dispatch({ type: "setAsOf", asOf: SAMPLE_AS_OF });
    setLog(["예시 학급(가상 학생 30명)을 불러왔습니다. 기준일을 " + SAMPLE_AS_OF + "로 맞췄습니다.", ...lines]);
  }

  async function onFiles(files: FileList | null) {
    if (!files) return;
    let data = state.data;
    const loaded = new Set(state.loadedFiles);
    const lines: string[] = [];
    for (const f of Array.from(files)) {
      const text = await f.text();
      const schema = detectSchema(f.name, text);
      if (!schema) {
        lines.push(`${f.name}: 어떤 자료인지 알 수 없습니다. 머리글을 확인하세요.`);
        continue;
      }
      const parsed = parseCsv(schema, text);
      if (parsed.errors.length) lines.push(`${f.name}: ${parsed.errors.join(", ")}`);
      data = mergeInto(data, parsed);
      loaded.add(schema.file);
      lines.push(`${f.name} → ${schema.title} ${parsed.rows.length}줄`);
    }
    dispatch({ type: "loadData", data, files: [...loaded] });
    setLog(lines);
  }

  return (
    <section>
      <Notice>학교장(교장·교감)이 지정한 담당자만 올립니다. 담임에게는 원자료가 보이지 않습니다. 이름 대신 임시번호로 바꾼 파일을 올리세요. 상담 원문, 진단명, 소득 금액은 올리지 않습니다.</Notice>
      <div className="actions panel">
        <button className="primary large" onClick={loadSample}>
          예시 학급 불러오기
        </button>
        <label className="upload">
          <span aria-hidden="true">⇪</span> CSV 파일 선택
          <input type="file" accept=".csv" multiple onChange={(e) => onFiles(e.target.files)} />
        </label>
        <label>
          기준일{" "}
          <input type="date" value={state.asOf} onChange={(e) => dispatch({ type: "setAsOf", asOf: e.target.value })} />
        </label>
      </div>
      {log.length > 0 && (
        <Notice tone="success">
          <strong>{log[0]}</strong>
          <div className="load-log">
            {log.slice(1).map((l, i) => (
              <span key={i} className="badge">
                {l}
              </span>
            ))}
          </div>
        </Notice>
      )}

      {gaps.length > 0 && (
        <details>
          <summary>놓친 지원 확인 ({gaps.length}명)</summary>
          <table>
            <thead>
              <tr>
                <th>학생</th>
                <th>확인할 지원</th>
              </tr>
            </thead>
            <tbody>
              {gaps.map(({ j, items }) => (
                <tr key={j.studentId}>
                  <td>{nameOf(j.studentId)}</td>
                  <td>{items.map((g) => g.label).join(", ")}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </details>
      )}

      <details>
        <summary>파일 양식 보기 ({CSV_SCHEMAS.length}종)</summary>
      <table>
        <thead>
          <tr>
            <th>자료</th>
            <th>학교에서 있는 곳</th>
            <th>머리글</th>
            <th>불러옴</th>
          </tr>
        </thead>
        <tbody>
          {CSV_SCHEMAS.map((s) => (
            <tr key={s.key}>
              <td>
                {s.title}
                <div className="muted small">{s.file}</div>
              </td>
              <td>{s.source}</td>
              <td className="small">{s.columns.map((c) => c.name + (c.required ? "" : "(선택)")).join(", ")}</td>
              <td>{state.loadedFiles.includes(s.file) ? <span className="badge receiving">✓ 불러옴</span> : <span className="muted small">-</span>}</td>
            </tr>
          ))}
        </tbody>
      </table>
      </details>
      <div className="danger-zone">
        <button className="danger" onClick={() => dispatch({ type: "reset" })}>
          모든 자료와 기록 지우기
        </button>
      </div>
    </section>
  );
}
