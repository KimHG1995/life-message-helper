import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  buildPrompt,
  getScenario,
  normalizeDetails,
} from "../src/lib/message-generator.js";

describe("message generator", () => {
  it("fills missing details with natural scenario defaults", () => {
    const scenario = getScenario("refund-request");
    const details = normalizeDetails(scenario, { itemName: "" });

    assert.equal(details.itemName, "구매한 상품");
    assert.equal(details.purchaseDate, "구매한 날짜");
    assert.equal(details.refundReason, "확인이 필요한 사유");
    assert.equal(details.orderNumber, "주문번호");
  });

  it("builds a Korean prompt for OpenAI with normalized details and tone guidance", () => {
    const scenario = getScenario("rental-repair");
    const prompt = buildPrompt({
      scenario,
      recipient: "집주인",
      tone: "정중하게",
      details: {
        brokenPart: "욕실 환풍기",
        issueSince: "",
        requestedAction: "수리 기사 방문",
        availability: "평일 저녁 7시 이후",
      },
    });

    assert.match(prompt, /상황: 월세집 수리 요청/);
    assert.match(prompt, /상대: 집주인/);
    assert.match(prompt, /톤: 정중하게/);
    assert.match(prompt, /욕실 환풍기/);
    assert.match(prompt, /최근부터/);
    assert.match(prompt, /짧은 버전 1개, 자세한 버전 1개/);
  });

  it("returns undefined for unsupported scenario ids", () => {
    assert.equal(getScenario("unknown"), undefined);
  });
});
