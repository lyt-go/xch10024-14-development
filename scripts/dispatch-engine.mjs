// ../frontend/src/domain/dispatch.ts
var DISPATCH_SCHEMA = 1;
var SCENARIO_DATE = "2026-12-01";
var WIND_LABELS = {
  0: "0\u7EA7\uFF08\u65E0\u98CE\uFF09",
  1: "1\u7EA7\uFF08\u8F6F\u98CE\uFF09",
  2: "2\u7EA7\uFF08\u8F7B\u98CE\uFF09",
  3: "3\u7EA7\uFF08\u5FAE\u98CE\uFF09",
  4: "4\u7EA7\uFF08\u548C\u98CE\uFF09",
  5: "5\u7EA7\uFF08\u9635\u98CE\uFF09",
  6: "6\u7EA7\uFF08\u5F3A\u98CE\uFF09",
  7: "7\u7EA7\uFF08\u75BE\u98CE\uFF09",
  8: "8\u7EA7\uFF08\u5927\u98CE\uFF09",
  9: "9\u7EA7\uFF08\u70C8\u98CE\uFF09",
  10: "10\u7EA7\uFF08\u72C2\u98CE\uFF09",
  11: "11\u7EA7\uFF08\u66B4\u98CE\uFF09",
  12: "12\u7EA7\uFF08\u98D3\u98CE\uFF09"
};
function windLevelText(level) {
  return WIND_LABELS[level] ?? `${level}\u7EA7`;
}
function parseWindLevel(text) {
  if (typeof text === "number" && Number.isFinite(text)) return Math.round(text);
  const match = String(text).match(/(-?\d+(?:\.\d+)?)/);
  if (!match) return Number.NaN;
  return Math.round(Number(match[1]));
}
function stamp(at) {
  if (at) return at;
  const d = /* @__PURE__ */ new Date();
  const p = (n) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
}
function cloneState(state) {
  return JSON.parse(JSON.stringify(state));
}
function addEvent(next, actor, action, detail, at) {
  next.seq.event += 1;
  const event = {
    id: `evt-${next.seq.event}`,
    at: stamp(at),
    actor,
    action,
    detail
  };
  next.events.push(event);
  return event;
}
function createInitialState() {
  const segments = [
    {
      id: "SEG-FENGKOU",
      name: "\u98CE\u53E3\u8DEF\u6BB5",
      exposureWind: 6,
      shelter: "\u4E24\u5C71\u5939\u53E3\u7684\u9635\u98CE\u901A\u9053\uFF0C\u98CE\u529B\u8FBE\u5230 6 \u7EA7\u5373\u4E0D\u5177\u5907\u901A\u884C\u6761\u4EF6\u3002"
    },
    {
      id: "SEG-XIMEN",
      name: "\u897F\u95E8\u8DEF\u6BB5",
      exposureWind: 99,
      shelter: "\u897F\u95E8\u5185\u8857\u5DF7\u6709\u5EFA\u7B51\u906E\u6321\uFF0C\u672C\u6B21\u5927\u98CE\u4E2D\u8DEF\u6BB5\u672A\u53D7\u98CE\u5F71\u54CD\u3002"
    },
    {
      id: "SEG-TIEHE",
      name: "\u8D34\u6CB3\u8DEF\u6BB5",
      exposureWind: 99,
      shelter: "\u6CB3\u6E7E\u5824\u5CB8\u4E0E\u6797\u5E26\u906E\u6321\uFF0C\u8D34\u6CB3\u7ED5\u7EBF\u53EF\u907F\u5F00\u98CE\u53E3\u3002"
    },
    {
      id: "SEG-LINZHAN",
      name: "\u6797\u7AD9\u8DEF\u6BB5",
      exposureWind: 99,
      shelter: "\u677E\u6797\u4E0E\u6797\u7AD9\u9662\u843D\u5F62\u6210\u9632\u98CE\u5E26\uFF0C\u6797\u7AD9\u7ED5\u7EBF\u98CE\u529B\u660E\u663E\u51CF\u5F31\u3002"
    },
    {
      id: "SEG-QINGXI",
      name: "\u9752\u6EAA\u8DEF\u6BB5",
      exposureWind: 99,
      shelter: "\u9752\u6EAA\u5E38\u89C4\u7EBF\u6CBF\u7EBF\u907F\u98CE\uFF0C\u4E0D\u53D7\u672C\u6B21\u5927\u98CE\u5F71\u54CD\u3002"
    }
  ];
  const routes = [
    {
      id: "RT-MORNING",
      code: "ROUTE-AM-01",
      name: "\u65E9\u73ED\u5B9E\u9645\u8DEF\u7EBF\xB7\u4E1C\u5761\u98CE\u53E3\u7EBF",
      line: "\u4E1C\u5761\u89C2\u5BDF\u7EBF",
      origin: "\u4E1C\u5761\u7AD9",
      destination: "\u4E1C\u5761\u89C2\u5BDF\u70B9",
      lengthKm: 4.2,
      segmentIds: ["SEG-FENGKOU"],
      handoverLocation: "\u4E1C\u5761\u7AD9",
      frozen: true,
      note: "\u65E9\u73ED 08:40 \u5DF2\u6CBF\u6B64\u8DEF\u7EBF\u51FA\u53D1\uFF1B\u7A81\u53D1\u5927\u98CE\u540E\u5B9E\u9645\u8DEF\u7EBF\u539F\u6837\u4FDD\u7559\uFF0C\u4EC5\u4F9B\u7167\u539F\u6837\u6838\u5BF9\u3002",
      stops: [
        { order: 1, name: "\u4E1C\u5761\u7AD9", kind: "\u4EA4\u63A5", note: "\u65E9\u73ED\u51FA\u53D1\u63A5\u73ED\u70B9" },
        { order: 2, name: "\u98CE\u53E3\u8DEF\u6BB5", kind: "\u9014\u7ECF", note: "\u65E9\u73ED\u5DF2\u901A\u8FC7\u8BE5\u8DEF\u6BB5" },
        { order: 3, name: "\u4E1C\u5761\u96C6\u5408\u70B9", kind: "\u96C6\u5408", note: "\u65E9\u73ED\u9014\u4E2D\u96C6\u5408\u5730\u70B9" },
        { order: 4, name: "\u4E1C\u5761\u89C2\u5BDF\u70B9", kind: "\u7EC8\u70B9" }
      ]
    },
    {
      id: "RT-NOON-ORIG",
      code: "ROUTE-NOON-01",
      name: "\u5348\u73ED\u539F\u5B9A\u8DEF\u7EBF\xB7\u98CE\u53E3\u4E1C\u6BB5",
      line: "\u4E1C\u5CAD\u73AF\u7EBF",
      origin: "\u4E1C\u95E8",
      destination: "\u4E1C\u5CAD\u89C2\u5BDF\u70B9",
      lengthKm: 5.6,
      segmentIds: ["SEG-FENGKOU"],
      handoverLocation: "\u4E1C\u95E8",
      note: "\u5348\u73ED\u5F85\u63A5\u6536\u7684\u539F\u5B9A\u8DEF\u7EBF\uFF0C\u9014\u7ECF\u53D7\u98CE\u5F71\u54CD\u7684\u98CE\u53E3\u8DEF\u6BB5\uFF1B\u6539\u6D3E\u540E\u4E0D\u5F97\u518D\u51ED\u5B83\u9886\u53D6\u51ED\u636E\u3002",
      stops: [
        { order: 1, name: "\u4E1C\u95E8", kind: "\u4EA4\u63A5", note: "\u5348\u73ED\u539F\u5B9A\u5728\u4E1C\u95E8\u4EA4\u63A5" },
        { order: 2, name: "\u98CE\u53E3\u5361\u53E3", kind: "\u9014\u7ECF", note: "\u4F4D\u4E8E\u98CE\u53E3\u8DEF\u6BB5\uFF0C\u5927\u98CE\u4E2D\u53D7\u5F71\u54CD" },
        { order: 3, name: "\u4E1C\u5CAD\u96C6\u5408\u70B9", kind: "\u96C6\u5408" },
        { order: 4, name: "\u4E1C\u5CAD\u89C2\u5BDF\u70B9", kind: "\u7EC8\u70B9" }
      ]
    },
    {
      id: "RT-EVE-ORIG",
      code: "ROUTE-EVE-01",
      name: "\u665A\u73ED\u539F\u5B9A\u8DEF\u7EBF\xB7\u98CE\u53E3\u4E1C\u6BB5",
      line: "\u4E1C\u5CAD\u73AF\u7EBF",
      origin: "\u4E1C\u95E8",
      destination: "\u4E1C\u5CAD\u89C2\u5BDF\u70B9",
      lengthKm: 5.6,
      segmentIds: ["SEG-FENGKOU"],
      handoverLocation: "\u4E1C\u95E8",
      note: "\u665A\u73ED\u5F85\u63A5\u6536\u7684\u539F\u5B9A\u8DEF\u7EBF\uFF0C\u9014\u7ECF\u53D7\u98CE\u5F71\u54CD\u7684\u98CE\u53E3\u8DEF\u6BB5\uFF1B\u6539\u6D3E\u540E\u4E0D\u5F97\u518D\u51ED\u5B83\u9886\u53D6\u51ED\u636E\u3002",
      stops: [
        { order: 1, name: "\u4E1C\u95E8", kind: "\u4EA4\u63A5", note: "\u665A\u73ED\u539F\u5B9A\u5728\u4E1C\u95E8\u4EA4\u63A5" },
        { order: 2, name: "\u98CE\u53E3\u5361\u53E3", kind: "\u9014\u7ECF", note: "\u4F4D\u4E8E\u98CE\u53E3\u8DEF\u6BB5\uFF0C\u5927\u98CE\u4E2D\u53D7\u5F71\u54CD" },
        { order: 3, name: "\u4E1C\u5CAD\u96C6\u5408\u70B9", kind: "\u96C6\u5408" },
        { order: 4, name: "\u4E1C\u5CAD\u89C2\u5BDF\u70B9", kind: "\u7EC8\u70B9" }
      ]
    },
    {
      id: "RT-XIMEN",
      code: "ROUTE-XM-01",
      name: "\u897F\u95E8\u65B9\u5411\u7ED5\u7EBF\xB7\u897F\u95E8\u8DEF\u6BB5",
      line: "\u6539\u6D3E\u5019\u9009",
      origin: "\u4E1C\u95E8",
      destination: "\u897F\u95E8\u5916\u89C2\u5BDF\u70B9",
      lengthKm: 3.8,
      segmentIds: ["SEG-XIMEN"],
      handoverLocation: "\u897F\u95E8",
      inReassignmentPool: true,
      note: "\u897F\u95E8\u8DEF\u6BB5\u672A\u53D7\u98CE\u5F71\u54CD\uFF0C\u4F46\u8BE5\u8DEF\u7EBF\u5728\u897F\u95E8\u4EA4\u63A5\uFF1B\u82E5\u9009\u5B83\u4F1A\u628A\u5348\u73ED\u63A5\u73ED\u5730\u70B9\u4ECE\u4E1C\u95E8\u6539\u5230\u897F\u95E8\u3002",
      stops: [
        { order: 1, name: "\u897F\u95E8", kind: "\u4EA4\u63A5", note: "\u8BE5\u5019\u9009\u7684\u63A5\u73ED\u4EA4\u63A5\u5730\u70B9\u4E3A\u897F\u95E8" },
        { order: 2, name: "\u897F\u95E8\u9A7F\u7AD9", kind: "\u96C6\u5408", note: "\u897F\u95E8\u65B9\u5411\u4E0B\u4E00\u6B21\u96C6\u5408\u5730\u70B9" },
        { order: 3, name: "\u897F\u5761\u6B65\u9053", kind: "\u9014\u7ECF" },
        { order: 4, name: "\u897F\u95E8\u5916\u89C2\u5BDF\u70B9", kind: "\u7EC8\u70B9" }
      ]
    },
    {
      id: "RT-RIVER",
      code: "ROUTE-TR-01",
      name: "\u8D34\u6CB3\u7ED5\u7EBF\xB7\u6CB3\u6E7E\u6BB5",
      line: "\u6539\u6D3E\u5019\u9009",
      origin: "\u4E1C\u95E8",
      destination: "\u5357\u6CB3\u53E3",
      lengthKm: 4.9,
      segmentIds: ["SEG-TIEHE"],
      handoverLocation: "\u4E1C\u95E8",
      inReassignmentPool: true,
      preferredForShiftId: "noon",
      note: "\u6CBF\u8D34\u6CB3\u5824\u5CB8\u7ED5\u884C\uFF0C\u5168\u7A0B\u4ECD\u56DE\u4E1C\u95E8\u4EA4\u63A5\uFF0C\u53EF\u907F\u5F00\u98CE\u53E3\u8DEF\u6BB5\uFF1B\u4E0B\u4E00\u6B21\u96C6\u5408\u9014\u7ECF\u6CB3\u6E7E\u96C6\u5408\u70B9\u3002",
      stops: [
        { order: 1, name: "\u4E1C\u95E8", kind: "\u4EA4\u63A5", note: "\u4ECD\u5728\u5348\u73ED\u539F\u5B9A\u7684\u4E1C\u95E8\u63A5\u73ED" },
        { order: 2, name: "\u8D34\u6CB3\u6865", kind: "\u9014\u7ECF" },
        { order: 3, name: "\u6CB3\u6E7E\u96C6\u5408\u70B9", kind: "\u96C6\u5408", note: "\u8D34\u6CB3\u7ED5\u7EBF\u672C\u73ED\u4E0B\u4E00\u6B21\u96C6\u5408\u9014\u7ECF\u5730\u70B9" },
        { order: 4, name: "\u82A6\u82C7\u6EE9", kind: "\u9014\u7ECF" },
        { order: 5, name: "\u5357\u6CB3\u53E3", kind: "\u7EC8\u70B9" }
      ]
    },
    {
      id: "RT-FOREST",
      code: "ROUTE-LZ-01",
      name: "\u6797\u7AD9\u7ED5\u7EBF\xB7\u677E\u6797\u6BB5",
      line: "\u6539\u6D3E\u5019\u9009",
      origin: "\u4E1C\u95E8",
      destination: "\u5317\u6C9F\u7AD9",
      lengthKm: 5.1,
      segmentIds: ["SEG-LINZHAN"],
      handoverLocation: "\u4E1C\u95E8",
      inReassignmentPool: true,
      preferredForShiftId: "evening",
      note: "\u7ECF\u6797\u7AD9\u677E\u6797\u7ED5\u884C\uFF0C\u4ECD\u5230\u8FBE\u4E1C\u95E8\u4EA4\u63A5\uFF0C\u53EF\u907F\u5F00\u98CE\u53E3\u8DEF\u6BB5\uFF1B\u665A\u73ED\u5148\u9886\u53D6\u9014\u7ECF\u6797\u7AD9\u7684\u5B89\u6392\u3002",
      stops: [
        { order: 1, name: "\u4E1C\u95E8", kind: "\u4EA4\u63A5", note: "\u4ECD\u5728\u539F\u5B9A\u7684\u4E1C\u95E8\u63A5\u73ED" },
        { order: 2, name: "\u6797\u7AD9\u8DEF\u53E3", kind: "\u9014\u7ECF" },
        { order: 3, name: "\u6797\u7AD9\u96C6\u5408\u70B9", kind: "\u96C6\u5408", note: "\u6797\u7AD9\u7ED5\u7EBF\u672C\u73ED\u4E0B\u4E00\u6B21\u96C6\u5408\u9014\u7ECF\u5730\u70B9" },
        { order: 4, name: "\u677E\u6797\u6837\u5730", kind: "\u9014\u7ECF" },
        { order: 5, name: "\u5317\u6C9F\u7AD9", kind: "\u7EC8\u70B9" }
      ]
    },
    {
      id: "RT-NORMAL",
      code: "ROUTE-QX-01",
      name: "\u9752\u6EAA\u5E38\u89C4\u7EBF",
      line: "\u9752\u6EAA\u7EBF",
      origin: "\u9752\u6EAA\u6E21\u53E3",
      destination: "\u9752\u6EAA\u89C2\u5BDF\u70B9",
      lengthKm: 3.3,
      segmentIds: ["SEG-QINGXI"],
      handoverLocation: "\u9752\u6EAA\u6E21\u53E3",
      note: "\u53E6\u4E00\u6761\u672A\u53D7\u98CE\u5F71\u54CD\u7684\u7EBF\u8DEF\uFF0C\u5927\u98CE\u671F\u95F4\u4ECD\u6309\u539F\u5B89\u6392\u6B63\u5E38\u8FD0\u884C\u3002",
      stops: [
        { order: 1, name: "\u9752\u6EAA\u6E21\u53E3", kind: "\u4EA4\u63A5" },
        { order: 2, name: "\u9752\u6EAA\u96C6\u5408\u70B9", kind: "\u96C6\u5408" },
        { order: 3, name: "\u9752\u6EAA\u89C2\u5BDF\u70B9", kind: "\u7EC8\u70B9" }
      ]
    }
  ];
  const shifts = [
    {
      id: "morning",
      code: "SHIF-AM",
      name: "\u65E9\u73ED",
      kind: "shift",
      successor: "\u8D75\u65E9\uFF08\u65E9\u73ED\u8D1F\u8D23\u4EBA\uFF09",
      departStaff: "\u65E9\u73ED\u51FA\u53D1\u7EC4",
      scheduledHandover: "\u4E1C\u5761\u7AD9",
      departed: true,
      originalRouteId: "RT-MORNING",
      phase: "\u5DF2\u51FA\u53D1",
      note: "08:40 \u5DF2\u51FA\u53D1\uFF0C\u5B9E\u9645\u8DEF\u7EBF\u4FDD\u7559\u3002"
    },
    {
      id: "noon",
      code: "SHIF-NOON",
      name: "\u5348\u73ED",
      kind: "shift",
      successor: "\u674E\u5348\uFF08\u5348\u73ED\u63A5\u66FF\u4EBA\uFF09",
      departStaff: "\u5348\u73ED\u51FA\u53D1\u7EC4",
      scheduledHandover: "\u4E1C\u95E8",
      departed: false,
      originalRouteId: "RT-NOON-ORIG",
      phase: "\u5F85\u63A5\u6536",
      note: "\u539F\u5B9A\u5728\u4E1C\u95E8\u4EA4\u63A5\uFF0C\u6B63\u5728\u7B49\u5F85\u63A5\u6536\u8DEF\u7EBF\u3002"
    },
    {
      id: "evening",
      code: "SHIF-EVE",
      name: "\u665A\u73ED",
      kind: "shift",
      successor: "\u738B\u665A\uFF08\u665A\u73ED\u63A5\u66FF\u4EBA\uFF09",
      departStaff: "\u665A\u73ED\u51FA\u53D1\u7EC4",
      scheduledHandover: "\u4E1C\u95E8",
      departed: false,
      originalRouteId: "RT-EVE-ORIG",
      phase: "\u5F85\u63A5\u6536",
      note: "\u539F\u5B9A\u5728\u4E1C\u95E8\u4EA4\u63A5\uFF0C\u6B63\u5728\u7B49\u5F85\u63A5\u6536\u8DEF\u7EBF\u3002"
    },
    {
      id: "normal-line",
      code: "LINE-QX",
      name: "\u9752\u6EAA\u5E38\u89C4\u7EBF",
      kind: "line",
      successor: "\u9752\u6EAA\u7EBF\u503C\u5B88\u5458",
      departStaff: "\u9752\u6EAA\u7EBF\u73ED\u7EC4",
      scheduledHandover: "\u9752\u6EAA\u6E21\u53E3",
      departed: false,
      originalRouteId: "RT-NORMAL",
      phase: "\u6B63\u5E38\u8FD0\u884C",
      note: "\u672A\u53D7\u98CE\u5F71\u54CD\u7684\u53E6\u4E00\u6761\u7EBF\u8DEF\uFF0C\u7EF4\u6301\u6B63\u5E38\u3002"
    }
  ];
  const state = {
    schema: DISPATCH_SCHEMA,
    scenarioTitle: "\u7A81\u53D1\u5927\u98CE \xB7 \u73ED\u6B21\u8DEF\u7EBF\u6279\u91CF\u6539\u6D3E",
    scenarioDate: SCENARIO_DATE,
    weather: [
      {
        id: "W-001",
        seq: 1,
        observedAt: `${SCENARIO_DATE} 08:30`,
        cloud: "\u6674\u95F4\u591A\u4E91",
        windLevel: 3,
        windText: windLevelText(3),
        observer: "\u73B0\u573A\u6C14\u8C61\u5458",
        kind: "\u521D\u62A5",
        note: "\u65E9\u73ED\u51FA\u53D1\u65F6\u6C14\u8C61\u5E73\u7A33\u3002"
      },
      {
        id: "W-002",
        seq: 2,
        observedAt: `${SCENARIO_DATE} 14:10`,
        cloud: "\u591A\u4E91\u8F6C\u9634",
        windLevel: 5,
        windText: windLevelText(5),
        observer: "\u73B0\u573A\u6C14\u8C61\u5458",
        kind: "\u521D\u62A5",
        note: "\u5348\u540E\u7A81\u7136\u8D77\u5927\u98CE\uFF0C\u98CE\u53E3\u8DEF\u6BB5\u9635\u98CE\u660E\u663E\uFF1B\u521D\u62A5\u98CE\u529B\u504F\u4F4E\uFF0C\u7B49\u5F85\u6392\u73ED\u5458\u73B0\u573A\u66F4\u6B63\u3002"
      }
    ],
    segments,
    routes,
    shifts,
    batches: [],
    requests: [],
    credentials: [],
    records: [],
    events: [],
    seq: { weather: 2, batch: 0, request: 0, credential: 0, record: 0, event: 0 }
  };
  addEvent(
    state,
    "\u7CFB\u7EDF",
    "\u573A\u666F\u64AD\u79CD",
    "\u7A81\u53D1\u5927\u98CE\uFF1A\u65E9\u73ED\u5DF2\u51FA\u53D1\uFF1B\u5348\u73ED\u3001\u665A\u73ED\u5F85\u63A5\u6536\u4E14\u539F\u5B9A\u8DEF\u7EBF\u9014\u7ECF\u98CE\u53E3\u8DEF\u6BB5\uFF1B\u9752\u6EAA\u5E38\u89C4\u7EBF\u6B63\u5E38\u3002\u6392\u73ED\u5458\u5C1A\u672A\u63D0\u4EA4\u6279\u91CF\u6539\u6D3E\u3002",
    `${SCENARIO_DATE} 14:12`
  );
  return state;
}
function currentWeather(state) {
  return [...state.weather].sort((a, b) => b.seq - a.seq)[0];
}
function getRoute(state, routeId) {
  return state.routes.find((route) => route.id === routeId);
}
function getShift(state, shiftId) {
  return state.shifts.find((shift) => shift.id === shiftId);
}
function latestBatch(state) {
  return state.batches[state.batches.length - 1];
}
function routeImpact(route, windLevel, segments) {
  const hits = route.segmentIds.map((id) => segments.find((segment) => segment.id === id)).filter((segment) => Boolean(segment)).filter((segment) => windLevel >= segment.exposureWind);
  return { affected: hits.length > 0, hits };
}
function nextAssemblyStop(route) {
  return route.stops.find((stop) => stop.kind === "\u96C6\u5408") ?? route.stops.find((stop) => stop.kind !== "\u4EA4\u63A5") ?? route.stops[route.stops.length - 1];
}
function handoverStop(route) {
  return route.stops.find((stop) => stop.kind === "\u4EA4\u63A5");
}
function evaluateAssignment(state, shift, weather) {
  const original = getRoute(state, shift.originalRouteId);
  const originalImpact = original ? routeImpact(original, weather.windLevel, state.segments) : { affected: false, hits: [] };
  const eligibleRouteIds = [];
  const rejected = [];
  for (const route of state.routes) {
    if (!route.inReassignmentPool) continue;
    const impact = routeImpact(route, weather.windLevel, state.segments);
    if (impact.affected) {
      rejected.push({
        routeId: route.id,
        routeName: route.name,
        reason: `\u5019\u9009\u8DEF\u7EBF\u9014\u7ECF\u53D7\u5F71\u54CD\u8DEF\u6BB5\u300C${impact.hits.map((s) => s.name).join("\u3001")}\u300D\uFF0C\u5728${weather.windText}\u4E0B\u4E0D\u53EF\u4F5C\u4E3A\u65B0\u7EBF\u8DEF`
      });
      continue;
    }
    if (route.handoverLocation !== shift.scheduledHandover) {
      rejected.push({
        routeId: route.id,
        routeName: route.name,
        reason: `\u8BE5\u5019\u9009\u901A\u5411\u300C${route.handoverLocation}\u300D\u4EA4\u63A5\uFF0C\u4E0E${shift.name}\u539F\u5B9A\u4EA4\u63A5\u5730\u70B9\u300C${shift.scheduledHandover}\u300D\u4E0D\u4E00\u81F4\uFF1B\u5373\u4F7F\u76F8\u5173\u8DEF\u6BB5\u672A\u53D7\u98CE\u5F71\u54CD\uFF0C\u6539\u6D3E\u4E5F\u4E0D\u80FD\u66F4\u6362${shift.name}\u7684\u63A5\u73ED\u5730\u70B9`
      });
      continue;
    }
    eligibleRouteIds.push(route.id);
  }
  const recommended = state.routes.find((route) => route.preferredForShiftId === shift.id && eligibleRouteIds.includes(route.id))?.id ?? eligibleRouteIds[0] ?? "";
  return {
    shiftId: shift.id,
    shiftName: shift.name,
    scheduledHandover: shift.scheduledHandover,
    originalRouteId: shift.originalRouteId,
    originalRouteName: original?.name ?? shift.originalRouteId,
    affectedSegmentIds: originalImpact.hits.map((segment) => segment.id),
    affectedSegmentNames: originalImpact.hits.map((segment) => segment.name),
    eligibleRouteIds,
    recommendedRouteId: recommended,
    rejected
  };
}
function previewBatch(state) {
  const weather = currentWeather(state);
  const scopeShiftIds = [];
  const exclusions = [];
  const assignments = {};
  for (const shift of state.shifts) {
    const original = getRoute(state, shift.originalRouteId);
    if (shift.kind === "shift" && shift.departed) {
      exclusions.push({
        shiftId: shift.id,
        name: shift.name,
        reason: `${shift.name}\u5DF2\u51FA\u53D1\uFF0C\u5176\u5B9E\u9645\u8DEF\u7EBF\u300C${original?.name ?? shift.originalRouteId}\u300D\u539F\u6837\u4FDD\u7559\uFF0C\u4E0D\u7EB3\u5165\u6539\u6D3E\u8303\u56F4`
      });
      continue;
    }
    const impact = original ? routeImpact(original, weather.windLevel, state.segments) : { affected: false, hits: [] };
    if (!impact.affected) {
      exclusions.push({
        shiftId: shift.id,
        name: shift.name,
        reason: `${shift.name}\u539F\u5B9A\u8DEF\u7EBF\u300C${original?.name ?? shift.originalRouteId}\u300D\u5728${weather.windText}\u4E0B\u672A\u9014\u7ECF\u53D7\u5F71\u54CD\u8DEF\u6BB5\uFF0C\u7EF4\u6301\u539F\u5B89\u6392\u3001\u4E0D\u53C2\u4E0E\u6539\u6D3E`
      });
      continue;
    }
    scopeShiftIds.push(shift.id);
    assignments[shift.id] = evaluateAssignment(state, shift, weather);
  }
  return { weather, scopeShiftIds, exclusions, assignments };
}
function requestsForShift(state, shiftId) {
  return state.requests.filter((request) => request.shiftId === shiftId);
}
function credentialForShift(state, shiftId) {
  return state.credentials.find((credential) => credential.shiftId === shiftId);
}
function recordsForShift(state, filter = "all") {
  const rows = [...state.records].sort((a, b) => b.acceptedAt.localeCompare(a.acceptedAt) || b.code.localeCompare(a.code));
  if (filter === "all") return rows;
  return rows.filter((record) => record.shiftId === filter);
}
function lookupByCredential(state, code) {
  const normalized = code.trim().toLowerCase();
  if (!normalized) return { ok: false, message: "\u8BF7\u8F93\u5165\u63A5\u73ED\u51ED\u636E\u7F16\u53F7" };
  const credential = state.credentials.find(
    (item) => item.code.toLowerCase() === normalized || item.id.toLowerCase() === normalized
  );
  if (!credential) {
    return { ok: false, message: `\u6CA1\u6709\u627E\u5230\u7F16\u53F7\u4E3A\u300C${code}\u300D\u7684\u5B9E\u9645\u63A5\u73ED\u51ED\u636E\uFF0C\u8BF7\u6838\u5BF9\u4EA4\u63A5\u8BB0\u5F55\u4E2D\u7684\u51ED\u636E\u7F16\u53F7` };
  }
  const shift = getShift(state, credential.shiftId);
  const route = getRoute(state, credential.routeId);
  if (!shift || !route) {
    return { ok: false, message: "\u51ED\u636E\u5173\u8054\u7684\u73ED\u6B21\u6216\u8DEF\u7EBF\u5DF2\u4E0D\u5B58\u5728\uFF0C\u65E0\u6CD5\u56DE\u67E5" };
  }
  return {
    ok: true,
    credential,
    shift,
    route,
    handoverStop: handoverStop(route),
    nextAssembly: nextAssemblyStop(route),
    assemblyStops: route.stops.filter((stop) => stop.kind === "\u96C6\u5408")
  };
}
function preservedChecks(state) {
  const morning = getShift(state, "morning");
  const morningRoute = morning ? getRoute(state, morning.originalRouteId) : void 0;
  const normalLine = getShift(state, "normal-line");
  const normalRoute = normalLine ? getRoute(state, normalLine.originalRouteId) : void 0;
  return {
    morning: morning && morningRoute ? { shift: morning, route: morningRoute } : null,
    received: state.credentials.map((credential) => ({
      credential,
      shift: getShift(state, credential.shiftId),
      route: getRoute(state, credential.routeId)
    })).filter(
      (item) => Boolean(item.shift && item.route)
    ),
    normalLine: normalLine && normalRoute ? { shift: normalLine, route: normalRoute } : null
  };
}
function correctWind(state, input, at) {
  const next = cloneState(state);
  const level = Number.isFinite(input.windLevel) ? Math.round(input.windLevel) : parseWindLevel(String(input.windLevel ?? ""));
  if (!Number.isFinite(level) || level < 0 || level > 12) {
    return { state, outcome: { ok: false, message: "\u8BF7\u586B\u5199 0\u201312 \u4E4B\u95F4\u7684\u98CE\u529B\u7B49\u7EA7" } };
  }
  const previous = currentWeather(next);
  next.seq.weather += 1;
  const observation = {
    id: `W-${String(next.seq.weather).padStart(3, "0")}`,
    seq: next.seq.weather,
    observedAt: input.observedAt?.trim() || stamp(at),
    cloud: input.cloud?.trim() || previous.cloud,
    windLevel: level,
    windText: input.windText?.trim() || windLevelText(level),
    observer: input.correctedBy?.trim() || "\u6392\u73ED\u5458",
    kind: "\u66F4\u6B63",
    note: input.note?.trim() || `\u6392\u73ED\u5458\u73B0\u573A\u66F4\u6B63\u98CE\u529B\uFF1A\u7531\u300C${previous.windText}\u300D\u66F4\u6B63\u4E3A\u300C${windLevelText(level)}\u300D\u3002`,
    correctedBy: input.correctedBy?.trim() || "\u6392\u73ED\u5458"
  };
  next.weather.push(observation);
  addEvent(
    next,
    observation.correctedBy ?? "\u6392\u73ED\u5458",
    "\u66F4\u6B63\u98CE\u529B",
    `\u73B0\u573A\u6C14\u8C61\u66F4\u6B63\uFF1A${previous.windText} \u2192 ${observation.windText}\uFF08${observation.observedAt}\uFF09\u3002`,
    at
  );
  return {
    state: next,
    outcome: {
      ok: true,
      message: `\u98CE\u529B\u5DF2\u66F4\u6B63\u4E3A\u300C${observation.windText}\u300D\uFF0C\u53EF\u636E\u6B64\u751F\u6210\u5E76\u63D0\u4EA4\u6279\u91CF\u6539\u6D3E`,
      observation
    }
  };
}
function submitBatch(state, actor = "\u6392\u73ED\u5458", at) {
  const plan = previewBatch(state);
  if (plan.scopeShiftIds.length === 0) {
    return {
      state,
      outcome: {
        ok: false,
        message: "\u5F53\u524D\u98CE\u529B\u4E0B\u6CA1\u6709\u300C\u5C1A\u672A\u51FA\u53D1\u53C8\u53D7\u5F71\u54CD\u300D\u7684\u73ED\u6B21\uFF0C\u672A\u4EA7\u751F\u6539\u6D3E\u6279\u6B21\uFF1B\u8BF7\u5148\u66F4\u6B63\u98CE\u529B\u540E\u518D\u63D0\u4EA4",
        plan
      }
    };
  }
  const next = cloneState(state);
  next.seq.batch += 1;
  const batchNo = String(next.seq.batch).padStart(2, "0");
  const batch = {
    id: `batch-${next.seq.batch}`,
    code: `BATCH-${SCENARIO_DATE.replace(/-/g, "")}-${batchNo}`,
    createdAt: stamp(at),
    actor,
    weatherId: plan.weather.id,
    weatherSeq: plan.weather.seq,
    windLevel: plan.weather.windLevel,
    windText: plan.weather.windText,
    corrected: plan.weather.kind === "\u66F4\u6B63",
    scopeShiftIds: plan.scopeShiftIds,
    exclusions: plan.exclusions,
    assignments: plan.assignments
  };
  next.batches.push(batch);
  addEvent(
    next,
    actor,
    "\u63D0\u4EA4\u6279\u91CF\u6539\u6D3E",
    `\u6279\u6B21 ${batch.code} \u5DF2\u6309 ${batch.windText} \u4E0E\u6B65\u884C\u8DEF\u7EBF\u751F\u6210\uFF1A\u6539\u6D3E\u73ED\u6B21 ${batch.scopeShiftIds.map((id) => getShift(next, id)?.name ?? id).join("\u3001")}\uFF1B\u6392\u9664 ${batch.exclusions.map((item) => item.name).join("\u3001")}\u3002\u65B0\u8DEF\u7EBF\u5B89\u6392\u5DF2\u4EA4\u7ED9\u5404\u73ED\u63A5\u66FF\u4EBA\u3002`,
    at
  );
  return {
    state: next,
    outcome: {
      ok: true,
      message: `\u6279\u91CF\u6539\u6D3E\u5DF2\u63D0\u4EA4\uFF08${batch.code}\uFF09\uFF1A${batch.scopeShiftIds.length} \u4E2A\u5F85\u53D1\u53D7\u5F71\u54CD\u73ED\u6B21\u5DF2\u6536\u5230\u65B0\u7EBF\u8DEF\u5B89\u6392`,
      batch,
      plan
    }
  };
}
function sendReceiveRequest(state, shiftId, source = "\u4EA4\u63A5\u5217\u8868\u9875", at) {
  const shift = getShift(state, shiftId);
  if (!shift) {
    return { state, outcome: { ok: false, message: `\u6CA1\u6709\u627E\u5230\u73ED\u6B21 ${shiftId}` } };
  }
  const batch = latestBatch(state);
  if (!batch || !batch.scopeShiftIds.includes(shiftId)) {
    return {
      state,
      outcome: {
        ok: false,
        message: `${shift.name}\u4E0D\u5728\u6700\u65B0\u6279\u91CF\u6539\u6D3E\u8303\u56F4\u5185\uFF1A\u8BF7\u5148\u7531\u6392\u73ED\u5458\u5728\u300C\u6279\u91CF\u6539\u6D3E\u300D\u5165\u53E3\u66F4\u6B63\u98CE\u529B\u5E76\u63D0\u4EA4\u6539\u6D3E`
      }
    };
  }
  const existing = state.requests.find((request2) => request2.shiftId === shiftId && request2.batchId === batch.id);
  if (existing) {
    return {
      state,
      outcome: {
        ok: true,
        message: `${shift.name}\u7684\u63A5\u6536\u8BF7\u6C42 ${existing.code} \u5DF2\u53D1\u51FA\uFF0C\u8BF7\u5230\u63A5\u66FF\u9875\u786E\u8BA4\u65B0\u7EBF\u8DEF`,
        request: existing
      }
    };
  }
  const next = cloneState(state);
  const batchNow = latestBatch(next) ?? batch;
  const shiftNow = getShift(next, shiftId) ?? shift;
  const shiftRequestCount = next.requests.filter((request2) => request2.shiftId === shiftId).length + 1;
  next.seq.request += 1;
  const request = {
    id: `req-${next.seq.request}`,
    code: `REQ-${shiftId.toUpperCase()}-${String(shiftRequestCount).padStart(2, "0")}`,
    shiftId,
    batchId: batchNow.id,
    createdAt: stamp(at),
    source,
    status: "\u5DF2\u53D1\u51FA"
  };
  next.requests.push(request);
  shiftNow.phase = "\u5F85\u786E\u8BA4\u65B0\u7EBF\u8DEF";
  addEvent(
    next,
    shiftNow.successor,
    "\u53D1\u51FA\u63A5\u6536\u8BF7\u6C42",
    `${shiftNow.name}\u63A5\u66FF\u4EBA\u4ECE${source}\u5BF9\u6539\u6D3E\u6279\u6B21 ${batchNow.code} \u53D1\u51FA\u63A5\u6536\u8BF7\u6C42\uFF08${request.code}\uFF09\u3002`,
    at
  );
  return {
    state: next,
    outcome: { ok: true, message: `${shift.name}\u63A5\u6536\u8BF7\u6C42\u5DF2\u53D1\u51FA\uFF08${request.code}\uFF09\uFF0C\u8BF7\u5728\u63A5\u66FF\u9875\u7B2C 3 \u6B65\u786E\u8BA4\u65B0\u7EBF\u8DEF`, request }
  };
}
function confirmNewRoute(state, input, at) {
  const shift = getShift(state, input.shiftId);
  if (!shift) {
    return { state, outcome: { ok: false, message: `\u6CA1\u6709\u627E\u5230\u73ED\u6B21 ${input.shiftId}` } };
  }
  const batch = latestBatch(state);
  if (!batch || !batch.assignments[input.shiftId]) {
    return {
      state,
      outcome: { ok: false, message: "\u6700\u65B0\u6539\u6D3E\u6279\u6B21\u4E2D\u6CA1\u6709\u8BE5\u73ED\u6B21\u7684\u65B0\u7EBF\u8DEF\u5B89\u6392\uFF0C\u8BF7\u5148\u63D0\u4EA4\u6279\u91CF\u6539\u6D3E" }
    };
  }
  const assignment = batch.assignments[input.shiftId];
  const existingCredential = credentialForShift(state, input.shiftId);
  if (existingCredential) {
    const lookup2 = lookupByCredential(state, existingCredential.code);
    return {
      state,
      outcome: {
        ok: true,
        message: `${shift.name}\u5DF2\u6301\u6709\u552F\u4E00\u53EF\u6267\u884C\u8DEF\u7EBF\u51ED\u636E ${existingCredential.code}\uFF08${existingCredential.routeName}\uFF09\uFF0C\u4E0D\u91CD\u590D\u53D1\u653E`,
        credential: existingCredential,
        record: state.records.find((record2) => record2.credentialCode === existingCredential.code),
        lookup: lookup2.ok ? lookup2 : void 0
      }
    };
  }
  if (input.routeId === shift.originalRouteId) {
    const original = getRoute(state, shift.originalRouteId);
    return {
      state,
      outcome: {
        ok: false,
        message: `\u4E0D\u80FD\u9886\u53D6\u7EE7\u7EED\u8D70\u539F\u53D7\u5F71\u54CD\u8DEF\u6BB5\u300C${original?.name ?? shift.originalRouteId}\u300D\u7684\u51ED\u636E\uFF1A\u5B83\u9014\u7ECF${assignment.affectedSegmentNames.join("\u3001") || "\u53D7\u5F71\u54CD\u8DEF\u6BB5"}\uFF0C\u5DF2\u88AB\u6700\u65B0\u6539\u6D3E\u6279\u6B21\u66FF\u6362\u3002\u8BF7\u5728\u63A5\u66FF\u9875\u7B2C 3 \u6B65\u9009\u62E9\u5E76\u786E\u8BA4\u5019\u9009\u65B0\u7EBF\u8DEF\u3002`
      }
    };
  }
  if (!assignment.eligibleRouteIds.includes(input.routeId)) {
    const rejected = assignment.rejected.find((item) => item.routeId === input.routeId);
    return {
      state,
      outcome: {
        ok: false,
        message: rejected ? `\u8BE5\u7EBF\u8DEF\u4E0D\u80FD\u4F5C\u4E3A${shift.name}\u7684\u65B0\u5B89\u6392\uFF1A${rejected.reason}` : `\u6240\u9009\u7EBF\u8DEF\u4E0D\u5728\u672C\u6B21\u4E3A${shift.name}\u6838\u5B9A\u7684\u5408\u683C\u65B0\u7EBF\u8DEF\u540D\u5355\u5185\uFF0C\u8BF7\u5728\u63A5\u66FF\u9875\u786E\u8BA4\u5019\u9009\u65B0\u7EBF\u8DEF`
      }
    };
  }
  const route = getRoute(state, input.routeId);
  if (!route) {
    return { state, outcome: { ok: false, message: "\u6240\u9009\u8DEF\u7EBF\u4E0D\u5B58\u5728" } };
  }
  const weather = state.weather.find((item) => item.id === batch.weatherId) ?? currentWeather(state);
  const impact = routeImpact(route, weather.windLevel, state.segments);
  if (impact.affected || route.handoverLocation !== shift.scheduledHandover) {
    return {
      state,
      outcome: {
        ok: false,
        message: `\u7EBF\u8DEF\u300C${route.name}\u300D\u672A\u901A\u8FC7\u5F53\u524D\u6C14\u8C61\u6216\u4EA4\u63A5\u5730\u70B9\u6821\u9A8C\uFF0C\u4E0D\u80FD\u53D1\u653E\u51ED\u636E`
      }
    };
  }
  const next = cloneState(state);
  const batchNow = latestBatch(next) ?? batch;
  const shiftNow = getShift(next, input.shiftId) ?? shift;
  const routeNow = getRoute(next, input.routeId) ?? route;
  let request = next.requests.find((item) => item.shiftId === input.shiftId && item.batchId === batchNow.id);
  if (!request) {
    const requestCount = next.requests.filter((item) => item.shiftId === input.shiftId).length + 1;
    next.seq.request += 1;
    request = {
      id: `req-${next.seq.request}`,
      code: `REQ-${input.shiftId.toUpperCase()}-${String(requestCount).padStart(2, "0")}`,
      shiftId: input.shiftId,
      batchId: batchNow.id,
      createdAt: stamp(at),
      source: "\u63A5\u66FF\u9875",
      status: "\u5DF2\u53D1\u51FA"
    };
    next.requests.push(request);
    addEvent(next, shiftNow.successor, "\u53D1\u51FA\u63A5\u6536\u8BF7\u6C42", `${shiftNow.name}\u63A5\u66FF\u4EBA\u5728\u63A5\u66FF\u9875\u8865\u8BB0\u63A5\u6536\u8BF7\u6C42 ${request.code}\u3002`, at);
  }
  const credentialCount = next.credentials.filter((item) => item.shiftId === input.shiftId).length + 1;
  next.seq.credential += 1;
  const credential = {
    id: `cred-${next.seq.credential}`,
    code: `CRED-${input.shiftId.toUpperCase()}-${String(credentialCount).padStart(3, "0")}`,
    shiftId: input.shiftId,
    shiftName: shiftNow.name,
    batchId: batchNow.id,
    requestId: request.id,
    routeId: routeNow.id,
    routeCode: routeNow.code,
    routeName: routeNow.name,
    handoverLocation: routeNow.handoverLocation,
    windText: batchNow.windText,
    holder: shiftNow.successor,
    issuedAt: stamp(at)
  };
  next.credentials.push(credential);
  const recordCount = next.records.filter((item) => item.shiftId === input.shiftId).length + 1;
  next.seq.record += 1;
  const record = {
    id: `hand-${next.seq.record}`,
    code: `HAND-${input.shiftId.toUpperCase()}-${String(recordCount).padStart(3, "0")}`,
    shiftId: input.shiftId,
    shiftName: shiftNow.name,
    credentialCode: credential.code,
    routeId: routeNow.id,
    routeCode: routeNow.code,
    routeName: routeNow.name,
    handoverLocation: routeNow.handoverLocation,
    batchCode: batchNow.code,
    successor: shiftNow.successor,
    acceptedAt: credential.issuedAt
  };
  next.records.push(record);
  shiftNow.phase = "\u5DF2\u63A5\u6536";
  addEvent(
    next,
    shiftNow.successor,
    "\u786E\u8BA4\u65B0\u7EBF\u8DEF\u5E76\u9886\u53D6\u51ED\u636E",
    `${shiftNow.name}\u786E\u8BA4\u65B0\u7EBF\u8DEF\u300C${routeNow.name}\u300D\uFF08\u4EA4\u63A5\u5730\u70B9${routeNow.handoverLocation}\uFF09\uFF0C\u53D1\u653E\u552F\u4E00\u53EF\u6267\u884C\u8DEF\u7EBF\u51ED\u636E ${credential.code}\uFF1B\u4EA4\u63A5\u8BB0\u5F55 ${record.code} \u5DF2\u5173\u8054\u8BE5\u8DEF\u7EBF\u3002`,
    at
  );
  const lookup = lookupByCredential(next, credential.code);
  return {
    state: next,
    outcome: {
      ok: true,
      message: `${shiftNow.name}\u5DF2\u786E\u8BA4\u65B0\u7EBF\u8DEF\u300C${routeNow.name}\u300D\uFF0C\u552F\u4E00\u53EF\u6267\u884C\u8DEF\u7EBF\u51ED\u636E ${credential.code} \u5DF2\u53D1\u653E`,
      credential,
      record,
      lookup: lookup.ok ? lookup : void 0
    }
  };
}
export {
  DISPATCH_SCHEMA,
  SCENARIO_DATE,
  confirmNewRoute,
  correctWind,
  createInitialState,
  credentialForShift,
  currentWeather,
  evaluateAssignment,
  getRoute,
  getShift,
  handoverStop,
  latestBatch,
  lookupByCredential,
  nextAssemblyStop,
  parseWindLevel,
  preservedChecks,
  previewBatch,
  recordsForShift,
  requestsForShift,
  routeImpact,
  sendReceiveRequest,
  submitBatch,
  windLevelText
};
