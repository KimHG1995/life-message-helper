import assert from "node:assert/strict";
import { describe, it } from "node:test";

import {
  generateMockMessages,
  getScenario,
  normalizeDetails,
} from "../src/lib/message-generator.js";

describe("message generator", () => {
  it("returns two Korean message versions with checklist and caution", () => {
    const result = generateMockMessages({
      scenarioId: "rental-repair",
      recipient: "집주인",
      tone: "정중하게",
      details: {
        brokenPart: "욕실 환풍기",
        issueSince: "지난주 금요일",
        requestedAction: "수리 기사 방문",
        availability: "평일 저녁 7시 이후",
      },
    });

    assert.equal(result.scenario.id, "rental-repair");
    assert.equal(result.versions.length, 2);
    assert.equal(result.versions[0].label, "짧은 버전");
    assert.equal(result.versions[1].label, "자세한 버전");
    assert.match(result.versions[0].message, /욕실 환풍기/);
    assert.match(result.versions[1].message, /평일 저녁 7시 이후/);
    assert.ok(result.checklist.length >= 4);
    assert.match(result.caution, /상황에 따라 다를 수 있으니/);
  });

  it("fills missing details with natural scenario defaults", () => {
    const scenario = getScenario("refund-request");
    const details = normalizeDetails(scenario, { itemName: "" });

    assert.equal(details.itemName, "구매한 상품");
    assert.equal(details.purchaseDate, "구매한 날짜");
    assert.equal(details.refundReason, "확인이 필요한 사유");
    assert.equal(details.orderNumber, "주문번호");
  });

  it("adapts message framing for concise tone and customer center recipient", () => {
    const result = generateMockMessages({
      scenarioId: "delivery-delay",
      recipient: "고객센터",
      tone: "짧고 간결하게",
      details: {
        orderNumber: "A-1234",
        orderDate: "6월 10일",
        currentStatus: "집화 처리 후 멈춤",
        desiredAnswer: "예상 도착일 안내",
      },
    });

    assert.match(result.versions[0].message, /A-1234/);
    assert.match(result.versions[0].message, /예상 도착일 안내/);
    assert.ok(result.versions[0].message.length < result.versions[1].message.length);
  });

  it("throws for unsupported scenario ids", () => {
    assert.throws(
      () =>
        generateMockMessages({
          scenarioId: "unknown",
          recipient: "기타",
          tone: "정중하게",
          details: {},
        }),
      /Unsupported scenario/,
    );
  });
});
