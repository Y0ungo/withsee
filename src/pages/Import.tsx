// 데이터 불러오기: 학교에 이미 있는 기록을 CSV로 올린다 (NEIS 직접 연동 없음).
import { useState } from "react";
import { CSV_SCHEMAS, detectSchema, mergeInto, parseCsv } from "../data/csv";
import { useStore } from "../state/store";
import { emptyDataset } from "../types";
import { Notice } from "../components/ui";

const SAMPLE_AS_OF = "2026-12-18";

export function Import() {
  const { state, dispatch } = useStore();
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
    setLog(["시연용 가상 학급(30명)을 불러왔습니다. 기준일을 " + SAMPLE_AS_OF + "로 맞췄습니다.", ...lines]);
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
      <h2>데이터 불러오기</h2>
      <p className="muted">
        새로 모으지 않고 학교에 이미 있는 기록만 씁니다. 이름 대신 임시번호로 바꾼 파일을 올리세요. 상담 원문, 진단명, 소득 금액은 받지 않습니다.
      </p>
      <div className="actions">
        <button className="primary" onClick={loadSample}>
          시연용 가상 학급 불러오기
        </button>
        <label className="file">
          CSV 파일 올리기
          <input type="file" accept=".csv" multiple onChange={(e) => onFiles(e.target.files)} />
        </label>
        <label>
          기준일{" "}
          <input type="date" value={state.asOf} onChange={(e) => dispatch({ type: "setAsOf", asOf: e.target.value })} />
        </label>
      </div>
      {log.length > 0 && (
        <Notice>
          {log.map((l, i) => (
            <div key={i}>{l}</div>
          ))}
        </Notice>
      )}

      <h3>파일 양식</h3>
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
              <td>{state.loadedFiles.includes(s.file) ? "✓" : ""}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="muted small">
        NEIS에서 내려받은 파일을 이 양식으로 맞춰 올리는 상황을 가정합니다. 실제 내려받기 형식은 학교 시범 적용 때 확인이 필요합니다.
      </p>
      <button className="link danger-text" onClick={() => dispatch({ type: "reset" })}>
        모든 데이터와 기록 지우기
      </button>
    </section>
  );
}
