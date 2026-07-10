"use client";

import { useMemo, useState } from "react";

import { RECIPIENTS, SCENARIOS, TONES } from "../lib/scenarios";

const initialScenario = SCENARIOS[0];

export default function Home() {
  const [scenarioId, setScenarioId] = useState(initialScenario.id);
  const [recipient, setRecipient] = useState(initialScenario.defaultRecipient);
  const [tone, setTone] = useState("정중하게");
  const [details, setDetails] = useState({});
  const [result, setResult] = useState(null);
  const [status, setStatus] = useState("idle");
  const [error, setError] = useState("");
  const [copiedId, setCopiedId] = useState("");

  const scenario = useMemo(
    () => SCENARIOS.find((item) => item.id === scenarioId) ?? initialScenario,
    [scenarioId],
  );

  function selectScenario(nextScenarioId) {
    const nextScenario =
      SCENARIOS.find((item) => item.id === nextScenarioId) ?? initialScenario;

    setScenarioId(nextScenarioId);
    setRecipient(nextScenario.defaultRecipient);
    setDetails({});
    setResult(null);
    setCopiedId("");
  }

  function updateDetail(name, value) {
    setDetails((current) => ({
      ...current,
      [name]: value,
    }));
  }

  async function generateMessage() {
    setStatus("loading");
    setError("");
    setCopiedId("");

    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          scenarioId,
          recipient,
          tone,
          details,
        }),
      });

      const body = await response.json();

      if (!response.ok) {
        throw new Error(body.error || "메시지를 생성하지 못했습니다.");
      }

      setResult(body);
      setStatus("done");
    } catch (caughtError) {
      setError(caughtError.message);
      setStatus("idle");
    }
  }

  async function copyMessage(id, message) {
    await navigator.clipboard.writeText(message);
    setCopiedId(id);
  }

  return (
    <main className="app-shell">
      <section className="intro-section">
        <div>
          <p className="eyebrow">생활 문장 도우미</p>
          <h1>생활대신말해줌</h1>
          <p className="intro-copy">
            말하기 어려운 생활 요청을 정중하고 자연스러운 메시지로 정리합니다.
          </p>
        </div>
      </section>

      <section className="scenario-section" aria-labelledby="scenario-title">
        <div className="section-heading">
          <p className="step-label">1</p>
          <h2 id="scenario-title">상황 선택</h2>
        </div>
        <div className="scenario-grid">
          {SCENARIOS.map((item) => (
            <button
              className={`scenario-card ${item.id === scenarioId ? "selected" : ""}`}
              key={item.id}
              onClick={() => selectScenario(item.id)}
              type="button"
            >
              <span>{item.title}</span>
              <small>{item.summary}</small>
            </button>
          ))}
        </div>
      </section>

      <section className="builder-section" aria-labelledby="builder-title">
        <div className="section-heading">
          <p className="step-label">2</p>
          <h2 id="builder-title">메시지 생성</h2>
        </div>

        <div className="form-grid">
          <label className="field-block">
            <span>상대</span>
            <input
              list="recipient-suggestions"
              maxLength={80}
              onChange={(event) => setRecipient(event.target.value)}
              placeholder="예: 집주인, 관리실, 고객센터"
              value={recipient}
            />
            <datalist id="recipient-suggestions">
              {RECIPIENTS.map((item) => (
                <option key={item} value={item} />
              ))}
            </datalist>
          </label>

          <div className="field-block tone-block">
            <span>톤</span>
            <div className="tone-grid">
              {TONES.map((item) => (
                <button
                  className={`tone-chip ${item === tone ? "selected" : ""}`}
                  key={item}
                  onClick={() => setTone(item)}
                  type="button"
                >
                  {item}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="detail-grid">
          {scenario.fields.map((field) => (
            <label className="field-block" key={field.name}>
              <span>{field.label}</span>
              <input
                maxLength={180}
                onChange={(event) => updateDetail(field.name, event.target.value)}
                placeholder={field.placeholder}
                value={details[field.name] ?? ""}
              />
            </label>
          ))}
        </div>

        {error ? <p className="error-message">{error}</p> : null}

        <div className="action-row">
          <button
            className="primary-button"
            disabled={status === "loading"}
            onClick={generateMessage}
            type="button"
          >
            {status === "loading" ? "생성 중..." : "메시지 생성"}
          </button>
          {result ? (
            <button className="secondary-button" onClick={generateMessage} type="button">
              다시 생성
            </button>
          ) : null}
        </div>
      </section>

      {result ? (
        <section className="result-section" aria-labelledby="result-title">
          <div className="section-heading result-heading">
            <div>
              <p className="step-label">3</p>
              <h2 id="result-title">생성 결과</h2>
            </div>
            <span className="source-badge">AI 생성</span>
          </div>

          <div className="message-list">
            {result.versions.map((version) => (
              <article className="message-box" key={version.id}>
                <div className="message-toolbar">
                  <h3>{version.label}</h3>
                  <button
                    className="copy-button"
                    onClick={() => copyMessage(version.id, version.message)}
                    type="button"
                  >
                    {copiedId === version.id ? "복사됨" : "복사하기"}
                  </button>
                </div>
                <p>{version.message}</p>
              </article>
            ))}
          </div>

          <div className="support-grid">
            <section className="checklist-panel" aria-labelledby="checklist-title">
              <h3 id="checklist-title">상황별 체크리스트</h3>
              <ul>
                {result.checklist.map((item) => (
                  <li key={item}>{item}</li>
                ))}
              </ul>
            </section>

            <section className="caution-panel" aria-labelledby="caution-title">
              <h3 id="caution-title">주의사항</h3>
              <p>{result.caution}</p>
            </section>
          </div>
        </section>
      ) : null}
    </main>
  );
}
