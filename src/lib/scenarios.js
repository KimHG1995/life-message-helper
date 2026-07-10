export const RECIPIENTS = [
  "집주인",
  "부동산",
  "회사 상사",
  "고객센터",
  "병원",
  "판매자",
  "구매자",
  "택배사",
  "기타",
];

export const TONES = [
  "정중하게",
  "단호하게",
  "부드럽게",
  "짧고 간결하게",
  "조금 더 공식적으로",
  "부담스럽지 않게",
];

export const SCENARIOS = [
  {
    id: "rental-repair",
    title: "월세집 수리 요청",
    summary: "고장 부위를 차분히 알리고 방문 가능 시간까지 전달합니다.",
    intent: "수리 요청",
    fields: [
      {
        name: "brokenPart",
        label: "고장난 부분",
        placeholder: "예: 욕실 환풍기, 싱크대 배수구",
        fallback: "문제가 생긴 부분",
      },
      {
        name: "issueSince",
        label: "언제부터 문제가 있었는지",
        placeholder: "예: 지난주 금요일부터",
        fallback: "최근부터",
      },
      {
        name: "requestedAction",
        label: "원하는 조치",
        placeholder: "예: 수리 기사 방문",
        fallback: "점검 또는 수리",
      },
      {
        name: "availability",
        label: "방문 가능 시간",
        placeholder: "예: 평일 저녁 7시 이후",
        fallback: "가능한 시간대를 조율",
      },
    ],
    checklist: [
      "문제 부위 사진을 찍어두었는가?",
      "고장 발생 시점을 기록했는가?",
      "문자나 카카오톡 등 기록이 남는 방식으로 요청했는가?",
      "방문 가능 시간을 함께 전달했는가?",
    ],
    templates: {
      short:
        "{recipient}님, 안녕하세요. {brokenPart}에 문제가 있어 연락드립니다. {issueSince}부터 불편이 계속되고 있어 {requestedAction}을 부탁드리고 싶습니다. 저는 {availability} 가능합니다. 확인 후 가능한 일정 알려주시면 감사하겠습니다.",
      detailed:
        "{recipient}님, 안녕하세요. 거주 중인 집의 {brokenPart} 관련해서 문의드립니다. {issueSince}부터 문제가 확인되어 생활에 불편이 있어, 가능하시다면 {requestedAction}을 진행해주실 수 있을지 확인 부탁드립니다. 방문이 필요하다면 저는 {availability} 가능하니, 가능한 일정이나 진행 방법을 알려주시면 맞춰보겠습니다. 확인 부탁드립니다.",
    },
  },
  {
    id: "refund-request",
    title: "환불 요청",
    summary: "주문 정보와 사유를 정리해 감정적 표현 없이 환불을 요청합니다.",
    intent: "환불 요청",
    fields: [
      {
        name: "itemName",
        label: "상품명",
        placeholder: "예: 무선 이어폰",
        fallback: "구매한 상품",
      },
      {
        name: "purchaseDate",
        label: "구매일",
        placeholder: "예: 6월 10일",
        fallback: "구매한 날짜",
      },
      {
        name: "refundReason",
        label: "환불 사유",
        placeholder: "예: 초기 불량, 설명과 다른 상품",
        fallback: "확인이 필요한 사유",
      },
      {
        name: "orderNumber",
        label: "주문번호 또는 거래번호",
        placeholder: "예: ORD-1234",
        fallback: "주문번호",
      },
    ],
    checklist: [
      "주문번호를 확인했는가?",
      "환불 가능 기간을 확인했는가?",
      "상품 상태 사진을 준비했는가?",
      "결제 수단을 확인했는가?",
    ],
    templates: {
      short:
        "안녕하세요. {purchaseDate}에 구매한 {itemName} 관련해 환불을 요청드립니다. 사유는 {refundReason}이며, 주문번호는 {orderNumber}입니다. 환불 가능 여부와 절차를 안내 부탁드립니다.",
      detailed:
        "안녕하세요. {purchaseDate}에 구매한 {itemName} 건으로 문의드립니다. 확인 결과 {refundReason} 사유로 사용이 어렵다고 판단되어 환불 가능 여부를 요청드립니다. 주문번호는 {orderNumber}입니다. 필요한 사진이나 추가 정보가 있다면 전달드리겠습니다. 환불 절차와 예상 처리 일정을 안내해주시면 감사하겠습니다.",
    },
  },
  {
    id: "annual-leave",
    title: "회사 연차 요청",
    summary: "일정과 인수인계 여부를 명확히 전달해 부담을 줄입니다.",
    intent: "연차 요청",
    fields: [
      {
        name: "leaveDate",
        label: "연차 날짜",
        placeholder: "예: 6월 24일 하루",
        fallback: "희망하는 날짜",
      },
      {
        name: "reason",
        label: "사유",
        placeholder: "예: 개인 일정",
        fallback: "개인 사정",
      },
      {
        name: "handoff",
        label: "업무 인수인계 여부",
        placeholder: "예: 전날까지 주요 업무 공유 예정",
        fallback: "필요한 업무는 사전에 정리",
      },
      {
        name: "urgentContact",
        label: "긴급 연락 가능 여부",
        placeholder: "예: 급한 건은 메신저 확인 가능",
        fallback: "긴급한 경우 연락 가능",
      },
    ],
    checklist: [
      "팀 일정과 겹치는 중요한 회의가 없는지 확인했는가?",
      "업무 인수인계 내용을 정리했는가?",
      "긴급 연락 가능 여부를 정했는가?",
      "사내 연차 신청 절차를 확인했는가?",
    ],
    templates: {
      short:
        "{recipient}님, 안녕하세요. {leaveDate}에 {reason}으로 연차 사용 가능할지 문의드립니다. {handoff}하겠습니다. 필요 시 {urgentContact}합니다. 확인 부탁드립니다.",
      detailed:
        "{recipient}님, 안녕하세요. {leaveDate}에 {reason}으로 연차를 사용하고자 합니다. 업무에 차질이 없도록 {handoff}해두겠습니다. 혹시 급하게 확인이 필요한 사항이 생기면 {urgentContact}하도록 하겠습니다. 일정 확인 후 승인 가능 여부 말씀해주시면 감사하겠습니다.",
    },
  },
  {
    id: "delivery-delay",
    title: "배송 지연 문의",
    summary: "주문번호와 현재 상태를 제시하고 원하는 답변을 요청합니다.",
    intent: "배송 지연 문의",
    fields: [
      {
        name: "orderNumber",
        label: "주문번호",
        placeholder: "예: A-1234",
        fallback: "주문번호",
      },
      {
        name: "orderDate",
        label: "주문일",
        placeholder: "예: 6월 10일",
        fallback: "주문한 날짜",
      },
      {
        name: "currentStatus",
        label: "현재 배송 상태",
        placeholder: "예: 집화 처리 후 멈춤",
        fallback: "배송 상태가 업데이트되지 않음",
      },
      {
        name: "desiredAnswer",
        label: "원하는 답변",
        placeholder: "예: 예상 도착일 안내",
        fallback: "예상 도착일 안내",
      },
    ],
    checklist: [
      "주문번호와 운송장 번호를 확인했는가?",
      "판매처와 택배사 중 어디에 문의할지 정했는가?",
      "현재 배송 상태 화면을 캡처했는가?",
      "원하는 답변을 구체적으로 적었는가?",
    ],
    templates: {
      short:
        "안녕하세요. 주문번호 {orderNumber} 건 배송 문의드립니다. {orderDate} 주문 후 현재 상태가 {currentStatus}로 확인됩니다. {desiredAnswer} 부탁드립니다.",
      detailed:
        "안녕하세요. 주문번호 {orderNumber} 건의 배송 진행 상황을 문의드립니다. {orderDate}에 주문했으며, 현재 배송 상태가 {currentStatus}로 확인되어 이후 진행 상황을 알기 어렵습니다. 가능하시다면 {desiredAnswer}를 안내해주시면 감사하겠습니다. 확인 부탁드립니다.",
    },
  },
  {
    id: "hospital-reschedule",
    title: "병원 예약 변경",
    summary: "기존 예약과 희망 일정을 함께 전달해 변경을 요청합니다.",
    intent: "예약 변경",
    fields: [
      {
        name: "currentDate",
        label: "기존 예약일",
        placeholder: "예: 6월 20일 오전 10시",
        fallback: "기존 예약일",
      },
      {
        name: "preferredDate",
        label: "변경 희망일",
        placeholder: "예: 6월 25일 오후",
        fallback: "가능한 다른 날짜",
      },
      {
        name: "department",
        label: "진료 과목",
        placeholder: "예: 내과",
        fallback: "예약한 진료 과목",
      },
      {
        name: "patientName",
        label: "환자명 또는 예약자명",
        placeholder: "예: 홍길동",
        fallback: "예약자명",
      },
    ],
    checklist: [
      "기존 예약일과 시간을 정확히 확인했는가?",
      "변경 가능한 후보 시간을 1개 이상 준비했는가?",
      "진료 과목과 예약자명을 함께 전달했는가?",
      "예약 변경 수수료나 규정을 확인했는가?",
    ],
    templates: {
      short:
        "안녕하세요. {patientName} 이름으로 예약된 {department} 진료 일정을 변경하고 싶습니다. 기존 예약은 {currentDate}이고, 가능하다면 {preferredDate}로 변경 가능할지 확인 부탁드립니다.",
      detailed:
        "안녕하세요. {patientName} 이름으로 예약된 {department} 진료 일정 변경 문의드립니다. 기존 예약은 {currentDate}인데 일정상 방문이 어려워, 가능하다면 {preferredDate}로 변경할 수 있을지 확인 부탁드립니다. 해당 시간이 어렵다면 가능한 가까운 일정도 함께 안내해주시면 감사하겠습니다.",
    },
  },
  {
    id: "secondhand-refund",
    title: "중고거래 환불 요청",
    summary: "거래 사실과 문제 상황을 사실 중심으로 정리합니다.",
    intent: "중고거래 환불 요청",
    fields: [
      {
        name: "itemName",
        label: "거래 물품",
        placeholder: "예: 아이패드 케이스",
        fallback: "거래한 물품",
      },
      {
        name: "tradeDate",
        label: "거래일",
        placeholder: "예: 6월 12일",
        fallback: "거래한 날짜",
      },
      {
        name: "problem",
        label: "문제 상황",
        placeholder: "예: 안내받지 못한 파손 확인",
        fallback: "거래 전 확인하지 못한 문제",
      },
      {
        name: "resolution",
        label: "원하는 해결 방식",
        placeholder: "예: 전액 환불 또는 부분 환불",
        fallback: "환불 또는 협의 가능한 해결",
      },
    ],
    checklist: [
      "거래 당시 대화 내용을 보관했는가?",
      "상품 하자 사진을 확보했는가?",
      "감정적인 표현보다 사실 중심으로 작성했는가?",
      "환불, 부분 환불, 교환 중 원하는 해결책을 명확히 정했는가?",
    ],
    templates: {
      short:
        "안녕하세요. {tradeDate}에 거래한 {itemName} 관련해 말씀드립니다. 확인해보니 {problem}이 있어 {resolution}을 요청드리고 싶습니다. 대화로 원만히 해결하고 싶어 연락드립니다.",
      detailed:
        "안녕하세요. {tradeDate}에 거래한 {itemName} 관련해 문의드립니다. 거래 후 확인 과정에서 {problem}이 확인되었습니다. 거래 당시 이 부분을 충분히 알기 어려웠다고 판단되어, 가능하다면 {resolution} 방식으로 해결을 요청드리고 싶습니다. 감정적으로 말씀드리려는 것은 아니고, 사실관계를 기준으로 원만히 협의하고 싶습니다. 확인 후 답변 부탁드립니다.",
    },
  },
];

export const CAUTION_TEXT =
  "상황에 따라 다를 수 있으니 중요한 사안은 관련 기관에 확인하세요. 이 문구는 법률 자문이 아니라 메시지 작성 보조용 예시입니다.";
