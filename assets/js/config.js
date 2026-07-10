window.GSKK_CONFIG = {
  STORAGE_KEY: "gskk-dashboard-state-v1",
  AUTH_KEY: "gskk-dashboard-auth-v1",
  DEMO_ACCOUNT: {
    username: "admin",
    password: "123456",
    displayName: "Admin User"
  },
  MAX_HISTORY: 96,
  SIMULATION_INTERVAL_MS: 4500,
  EARLY_WARNING_INTERVAL_MS: 5 * 60 * 1000,
  BACKEND_ENABLED: true,
  // Khi deploy web, đổi URL này sang địa chỉ backend public.
  BACKEND_URL: "http://127.0.0.1:8080",
  BACKEND_ADMIN_TOKEN: "",
  DEFAULT_PROMPT: [
    "Bạn là hệ thống giám sát chất lượng không khí.",
    "Hãy phân tích dữ liệu trạm, nêu mức rủi ro, nguyên nhân có thể xảy ra và hành động ưu tiên.",
    "Trả lời ngắn gọn bằng tiếng Việt, theo giọng thông báo vận hành."
  ].join(" "),
  DEFAULT_SCHEMA: `{
  "stationCode": "CNC-01",
  "timestamp": "2026-08-01T08:00:00+07:00",
  "pm25": 28.4,
  "pm10": 54.2,
  "co2": 640,
  "temperature": 31.2,
  "humidity": 72,
  "battery": 88,
  "signal": 91,
  "networkType": "wifi"
}`,
  PM25_BREAKPOINTS: [
    [0, 12, 0, 50],
    [12.1, 35.4, 51, 100],
    [35.5, 55.4, 101, 150],
    [55.5, 150.4, 151, 200],
    [150.5, 250.4, 201, 300],
    [250.5, 350.4, 301, 400],
    [350.5, 500.4, 401, 500]
  ],
  PM10_BREAKPOINTS: [
    [0, 54, 0, 50],
    [55, 154, 51, 100],
    [155, 254, 101, 150],
    [255, 354, 151, 200],
    [355, 424, 201, 300],
    [425, 504, 301, 400],
    [505, 604, 401, 500]
  ],
  QUALITY_SCALE: [
    { max: 50, label: "Tốt", className: "quality-good", color: "#1f9d61", severity: "good" },
    { max: 100, label: "Trung bình", className: "quality-moderate", color: "#d9901f", severity: "moderate" },
    { max: 150, label: "Kém", className: "quality-sensitive", color: "#dc6b2f", severity: "warning" },
    { max: 200, label: "Xấu", className: "quality-unhealthy", color: "#d74c4c", severity: "danger" },
    { max: 300, label: "Rất xấu", className: "quality-very-unhealthy", color: "#7b5ac8", severity: "danger" },
    { max: 500, label: "Nguy hại", className: "quality-hazardous", color: "#7a4f32", severity: "danger" }
  ],
  TYPE_PROFILES: {
    outdoor: { pm25: 28, pm10: 58, co2: 560, temperature: 31, humidity: 70 },
    indoor: { pm25: 18, pm10: 36, co2: 760, temperature: 27, humidity: 62 },
    industrial: { pm25: 46, pm10: 94, co2: 640, temperature: 32, humidity: 66 },
    traffic: { pm25: 54, pm10: 118, co2: 720, temperature: 33, humidity: 64 }
  }
};
