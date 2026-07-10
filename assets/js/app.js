(() => {
  const CONFIG_OBJ = window.GSKK_CONFIG || {};
  const { STORAGE_KEY, AUTH_KEY, DEMO_ACCOUNT, MAX_HISTORY, SIMULATION_INTERVAL_MS, EARLY_WARNING_INTERVAL_MS, BACKEND_ENABLED, BACKEND_URL, BACKEND_ADMIN_TOKEN, DEFAULT_PROMPT, DEFAULT_SCHEMA, PM25_BREAKPOINTS, PM10_BREAKPOINTS, QUALITY_SCALE, TYPE_PROFILES } = CONFIG_OBJ;
  const BACKEND_API_BASE = String(BACKEND_URL || "").replace(/\/+$/, "");
  const $ = (selector) => document.querySelector(selector);
  const $$ = (selector) => Array.from(document.querySelectorAll(selector));
  const els = {
    loginScreen: $("#loginScreen"),
    loginForm: $("#loginForm"),
    loginUser: $("#loginUser"),
    loginPassword: $("#loginPassword"),
    loginError: $("#loginError"),
    userDisplayName: $("#userDisplayName"),
    logoutButton: $("#logoutButton"),
    sidebarToggle: $("#sidebarToggle"),
    stationSelect: $("#stationSelect"),
    globalStatusDot: $("#globalStatusDot"),
    globalStatusText: $("#globalStatusText"),
    toggleSimulation: $("#toggleSimulation"),
    simulationIcon: $("#simulationIcon"),
    quickAddStation: $("#quickAddStation"),
    fullscreenBoard: $("#fullscreenBoard"),
    openStationForm: $("#openStationForm"),
    stationDialog: $("#stationDialog"),
    stationDialogTitle: $("#stationDialogTitle"),
    stationEditId: $("#stationEditId"),
    saveStationButton: $("#saveStationButton"),
    closeStationDialog: $("#closeStationDialog"),
    cancelStationForm: $("#cancelStationForm"),
    stationForm: $("#stationForm"),
    toastStack: $("#toastStack"),
    overallAqi: $("#overallAqi"),
    overallAqiLabel: $("#overallAqiLabel"),
    overallAqiMeter: $("#overallAqiMeter"),
    onlineStations: $("#onlineStations"),
    stationHealth: $("#stationHealth"),
    avgPm25: $("#avgPm25"),
    pm25Trend: $("#pm25Trend"),
    openAlerts: $("#openAlerts"),
    alertSeverity: $("#alertSeverity"),
    mapSummary: $("#mapSummary"),
    mapMode: $("#mapMode"),
    stationMap: $("#stationMap"),
    focusStationName: $("#focusStationName"),
    focusStationArea: $("#focusStationArea"),
    focusQuality: $("#focusQuality"),
    focusAqi: $("#focusAqi"),
    aqiGauge: $("#aqiGauge"),
    focusPm25: $("#focusPm25"),
    focusPm10: $("#focusPm10"),
    focusCo2: $("#focusCo2"),
    focusNetwork: $("#focusNetwork"),
    focusTemp: $("#focusTemp"),
    focusHumidity: $("#focusHumidity"),
    focusUpdated: $("#focusUpdated"),
    trendChart: $("#trendChart"),
    chartCaption: $("#chartCaption"),
    alertFeed: $("#alertFeed"),
    ackAllAlerts: $("#ackAllAlerts"),
    operationsSummary: $("#operationsSummary"),
    stationTableBody: $("#stationTableBody"),
    manualStationName: $("#manualStationName"),
    manualSourcePill: $("#manualSourcePill"),
    manualReadingForm: $("#manualReadingForm"),
    deleteSelectedStation: $("#deleteSelectedStation"),
    pollutantBars: $("#pollutantBars"),
    pollutantCaption: $("#pollutantCaption"),
    stationRanking: $("#stationRanking"),
    trendInsights: $("#trendInsights"),
    historyTableBody: $("#historyTableBody"),
    historyCaption: $("#historyCaption"),
    alertRuleForm: $("#alertRuleForm"),
    testAlarm: $("#testAlarm"),
    clearAlertLog: $("#clearAlertLog"),
    alertLog: $("#alertLog"),
    alertLogCaption: $("#alertLogCaption"),
    alertWorkflow: $("#alertWorkflow"),
    earlyWarningStatus: $("#earlyWarningStatus"),
    refreshEarlyWarning: $("#refreshEarlyWarning"),
    aiGeneratedAt: $("#aiGeneratedAt"),
    aiOutput: $("#aiOutput"),
    reportPeriod: $("#reportPeriod"),
    reportGeneratedAt: $("#reportGeneratedAt"),
    reportSummary: $("#reportSummary"),
    reportStationTable: $("#reportStationTable"),
    reportAlertTable: $("#reportAlertTable"),
    exportAllCsv: $("#exportAllCsv"),
    printReport: $("#printReport"),
    maintenanceList: $("#maintenanceList"),
    maintenanceForm: $("#maintenanceForm"),
    maintenanceStationName: $("#maintenanceStationName"),
    auditLog: $("#auditLog"),
    clearAuditLog: $("#clearAuditLog"),
    hardwareForm: $("#hardwareForm"),
    hardwareStatus: $("#hardwareStatus"),
    payloadTester: $("#payloadTester"),
    testPayload: $("#testPayload"),
    fillSamplePayload: $("#fillSamplePayload"),
    integrationGuide: $("#integrationGuide"),
    ingestLog: $("#ingestLog"),
    exportCsv: $("#exportCsv")
  };
  const state = normalizeState(loadState());
  let simulationTimer = null;
  let earlyWarningTimer = null;
  let earlyWarningKickoffTimer = null;
  let leafletMap = null;
  let leafletMarkers = [];
  let activeLeafletPopupStationId = "";
  let mapRenderMode = "";
  let appStarted = false;
  let audioContext = null;
  let backendEvents = null;
  let backendStatus = "idle";
  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : {};
    } catch (error) {
      console.warn("Cannot load dashboard state", error);
      return {};
    }
  }
  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch (error) {
      console.warn("Cannot save dashboard state", error);
    }
  }
  function isAuthenticated() {
    return localStorage.getItem(AUTH_KEY) === "signed-in";
  }
  function bindAuthEvents() {
    if (els.userDisplayName) {
      els.userDisplayName.textContent = DEMO_ACCOUNT.displayName;
    }
    if (els.loginForm) {
      els.loginForm.addEventListener("submit", handleLogin);
    }
    els.sidebarToggle?.addEventListener("click", () => {
      document.body.classList.toggle("sidebar-collapsed");
    });
    if (els.logoutButton) {
      els.logoutButton.addEventListener("click", logout);
    }
  }
  function handleLogin(event) {
    event.preventDefault();
    const username = els.loginUser.value.trim();
    const password = els.loginPassword.value;
    if (username === DEMO_ACCOUNT.username && password === DEMO_ACCOUNT.password) {
      localStorage.setItem(AUTH_KEY, "signed-in");
      if (els.loginError) els.loginError.textContent = "";
      updateAuthShell(true);
      showToast("Đã đăng nhập quản trị");
      return;
    }
    if (els.loginError) {
      els.loginError.textContent = "Sai tài khoản hoặc mật khẩu demo.";
    }
  }
  function logout() {
    localStorage.removeItem(AUTH_KEY);
    stopDashboard();
    updateAuthShell(false);
  }
  function updateAuthShell(signedIn = isAuthenticated()) {
    document.body.classList.toggle("auth-locked", !signedIn);
    document.body.classList.toggle("auth-ready", signedIn);
    if (signedIn) {
      startDashboard();
    }
  }
  function startDashboard() {
    if (appStarted) {
      renderAll();
      return;
    }
    appStarted = true;
    renderSettingsForms();
    renderAdvice(buildLocalAdvice(), "Dữ liệu nội bộ");
    renderAll();
    if (!backendEnabled() && state.simulationEnabled) startSimulation();
    startEarlyWarningLoop();
    startBackendConnection();
    earlyWarningKickoffTimer = window.setTimeout(() => runGeminiAnalysis({ silent: true }), 700);
  }
  function stopDashboard() {
    stopSimulation();
    stopEarlyWarningLoop();
    stopBackendConnection();
    if (earlyWarningKickoffTimer) window.clearTimeout(earlyWarningKickoffTimer);
    earlyWarningKickoffTimer = null;
    appStarted = false;
  }
  function backendEnabled() {
    return Boolean(BACKEND_ENABLED && BACKEND_API_BASE);
  }
  function startBackendConnection() {
    if (!backendEnabled()) {
      setBackendStatus("local");
      return;
    }
    syncBackendState();
    startBackendStream();
  }
  function stopBackendConnection() {
    if (backendEvents) backendEvents.close();
    backendEvents = null;
    setBackendStatus("idle");
  }
  function setBackendStatus(status) {
    backendStatus = status || "idle";
    renderBackendStatus();
  }
  function renderBackendStatus() {
    if (!els.hardwareStatus) return;
    const labels = {
      idle: state.integration.endpoint ? "Đã cấu hình endpoint thiết bị" : "Sẵn sàng nhận dữ liệu thiết bị",
      local: "Đang dùng dữ liệu cục bộ",
      connecting: "Đang kết nối backend",
      connected: "Đã kết nối backend",
      subscribed: "Backend đang lắng nghe dữ liệu thiết bị",
      fallback: "Chưa kết nối được backend",
      realtime: "Đang nhận dữ liệu realtime từ backend",
      offline: "Backend tạm mất kết nối",
      error: "Backend cần kiểm tra lại cấu hình"
    };
    els.hardwareStatus.textContent = labels[backendStatus] || labels.idle;
  }
  async function apiFetch(path, options = {}) {
    const headers = {
      ...(options.headers || {})
    };
    if (options.body && !headers["Content-Type"]) headers["Content-Type"] = "application/json";
    if (BACKEND_ADMIN_TOKEN) headers["x-admin-token"] = BACKEND_ADMIN_TOKEN;
    return fetch(`${BACKEND_API_BASE}${path}`, {
      ...options,
      headers
    });
  }
  async function syncBackendState() {
    if (!backendEnabled()) return;
    setBackendStatus("connecting");
    try {
      const [stationsResponse, latestResponse] = await Promise.all([
        apiFetch("/api/stations"),
        apiFetch("/api/readings/latest")
      ]);
      if (!stationsResponse.ok || !latestResponse.ok) throw new Error("Backend sync failed");
      const stationsData = await stationsResponse.json();
      const latestData = await latestResponse.json();
      applyBackendStations(stationsData.items || [], latestData.items || []);
      setBackendStatus("connected");
      renderAll();
    } catch (error) {
      console.warn("Backend sync unavailable", error);
      setBackendStatus("fallback");
      if (state.simulationEnabled) startSimulation();
    }
  }
  function startBackendStream() {
    if (!backendEnabled() || backendEvents) return;
    try {
      backendEvents = new EventSource(`${BACKEND_API_BASE}/api/events/stream`);
      backendEvents.addEventListener("ready", () => setBackendStatus("realtime"));
      backendEvents.addEventListener("reading", (event) => {
        const payload = JSON.parse(event.data);
        applyBackendReading(payload);
        setBackendStatus("realtime");
      });
      backendEvents.addEventListener("mqtt-status", (event) => {
        const payload = JSON.parse(event.data);
        setBackendStatus(payload.status === "subscribed" ? "subscribed" : payload.status || "connected");
      });
      backendEvents.onerror = () => {
        setBackendStatus("offline");
      };
    } catch (error) {
      console.warn("Realtime stream unavailable", error);
      setBackendStatus("fallback");
    }
  }
  function applyBackendStations(stations = [], latestReadings = []) {
    if (!stations.length && !latestReadings.length) return;
    const latestByCode = new Map(latestReadings.map((reading) => [backendStationCode(reading), reading]));
    const incomingCodes = new Set(stations.map((station) => backendStationCode(station)).filter(Boolean));
    const merged = stations.map((station, index) => {
      const code = backendStationCode(station);
      const latest = latestByCode.get(code) || station;
      return backendStationToLocal(station, latest, index);
    });
    latestReadings.forEach((reading, index) => {
      const code = backendStationCode(reading);
      if (!code || incomingCodes.has(code)) return;
      merged.push(backendStationToLocal({ code, name: code, area: "" }, reading, merged.length + index));
    });
    if (merged.length) {
      state.stations = merged;
      if (!state.stations.some((station) => station.id === state.selectedStationId)) {
        state.selectedStationId = state.stations[0]?.id || "";
      }
    }
  }
  function backendStationToLocal(station, latest, index = 0) {
    const code = backendStationCode(station) || backendStationCode(latest) || `GSKK-${index + 1}`;
    const existing = state.stations.find((item) => item.code === code);
    const reading = backendReadingToLocal(latest || {});
    const history = Array.isArray(existing?.history) ? existing.history.slice(-MAX_HISTORY) : [];
    if (reading.timestamp && !history.some((item) => item.timestamp === reading.timestamp)) {
      history.push(reading);
    }
    return normalizeStation({
      ...(existing || {}),
      id: existing?.id || makeId("st"),
      code,
      name: station.name || station.station_name || existing?.name || code,
      area: station.area || existing?.area || "Chưa cấu hình khu vực",
      lat: station.lat ?? existing?.lat,
      lng: station.lng ?? existing?.lng,
      networkType: station.networkType || station.network_type || latest?.networkType || latest?.network_type || existing?.networkType,
      status: station.status || existing?.status || "active",
      source: station.source || latest?.source || "backend",
      history,
      latest: reading.timestamp ? reading : existing?.latest
    }, index);
  }
  function applyBackendReading(payload) {
    const code = backendStationCode(payload);
    if (!code) return;
    let station = state.stations.find((item) => item.code === code);
    if (!station) {
      station = normalizeStation({
        id: makeId("st"),
        code,
        name: payload.stationName || payload.name || code,
        area: payload.area || "Chưa cấu hình khu vực",
        source: "backend",
        networkType: payload.networkType || payload.network_type || "wifi",
        history: []
      }, state.stations.length);
      state.stations.push(station);
    }
    station.source = "hardware";
    station.networkType = normalizeNetworkType(payload.networkType || payload.network_type || station.networkType);
    station.online = true;
    station.status = normalizeStationStatus(station.status);
    appendReading(station, backendReadingToLocal(payload));
    syncAlerts(true);
    renderAll();
  }
  function backendReadingToLocal(reading = {}) {
    return {
      timestamp: reading.timestamp || reading.created_at || new Date().toISOString(),
      deviceTimestamp: reading.deviceTimestamp || reading.device_timestamp || reading.raw?.timestamp || "",
      pm25: reading.pm25,
      pm10: reading.pm10,
      co2: reading.co2,
      temperature: reading.temperature,
      humidity: reading.humidity,
      battery: reading.battery,
      signal: reading.signal,
      networkType: reading.networkType || reading.network_type || reading.network,
      aqi: reading.aqi
    };
  }
  function backendStationCode(item = {}) {
    return String(item.stationCode || item.station_code || item.code || item.stationId || item.station_id || "").trim().toUpperCase();
  }
  function normalizeState(input) {
    const next = {
      stations: Array.isArray(input.stations) && input.stations.length ? input.stations : createDefaultStations(),
      selectedStationId: input.selectedStationId || "",
      simulationEnabled: input.simulationEnabled !== false,
      rules: {
        aqiWarn: 100,
        aqiDanger: 150,
        co2Warn: 1000,
        offlineMinutes: 20,
        batteryWarn: 20,
        signalWarn: 35,
        soundEnabled: false,
        notifyEnabled: false,
        ...(input.rules || {})
      },
      integration: {
        endpoint: "",
        mqttTopic: "gskk/+/telemetry",
        payloadSchema: DEFAULT_SCHEMA,
        ...(input.integration || {})
      },
      alertLog: normalizeLogItems(Array.isArray(input.alertLog) ? input.alertLog.slice(0, 80) : []),
      auditLog: normalizeLogItems(Array.isArray(input.auditLog) ? input.auditLog.slice(0, 120) : []),
      ingestLog: normalizeLogItems(Array.isArray(input.ingestLog) ? input.ingestLog.slice(0, 80) : []),
      alertCases: input.alertCases || {},
      activeAlertKeys: input.activeAlertKeys || {},
      reportPeriod: input.reportPeriod || "24h"
    };
    next.stations = next.stations.map((station, index) => normalizeStation(station, index));
    if (!next.stations.some((station) => station.id === next.selectedStationId)) {
      next.selectedStationId = next.stations[0]?.id || "";
    }
    return next;
  }
  function normalizeLogItems(items) {
    return items.map((item) => {
      const next = { ...item };
      ["title", "message", "stationCode", "source", "level", "note"].forEach((key) => {
        if (typeof next[key] === "string") next[key] = repairMojibakeText(next[key]);
      });
      return next;
    });
  }
  function normalizeStation(station, index = 0) {
    const type = station.type || "outdoor";
    const profile = { ...TYPE_PROFILES[type], ...(station.profile || {}) };
    const base = {
      id: station.id || makeId("st"),
      code: sanitizeCode(station.code || `GSKK-${index + 1}`),
      name: repairMojibakeText(station.name) || `Trạm ${index + 1}`,
      area: repairMojibakeText(station.area) || "Hà Nội",
      type,
      lat: Number.isFinite(Number(station.lat)) ? Number(station.lat) : 21.028511,
      lng: Number.isFinite(Number(station.lng)) ? Number(station.lng) : 105.804817,
      mapX: Number.isFinite(Number(station.mapX)) ? Number(station.mapX) : 20 + ((index * 19) % 64),
      mapY: Number.isFinite(Number(station.mapY)) ? Number(station.mapY) : 24 + ((index * 17) % 58),
      source: station.source || "simulation",
      networkType: normalizeNetworkType(station.networkType || station.network || (index % 2 ? "4g" : "wifi")),
      online: station.online !== false,
      status: normalizeStationStatus(station.status || (station.online === false ? "offline" : "active")),
      hardwareId: repairMojibakeText(station.hardwareId || station.deviceId || station.code) || `DEV-${index + 1}`,
      owner: repairMojibakeText(station.owner) || "Đội vận hành",
      firmware: repairMojibakeText(station.firmware) || "GSKK-FW-0.1",
      lastCalibration: station.lastCalibration || dateOffset(-(index * 7 + 18)),
      nextMaintenance: station.nextMaintenance || dateOffset(30 - index * 4),
      notes: repairMojibakeText(station.notes) || "",
      profile,
      history: Array.isArray(station.history) ? station.history : []
    };
    if (!base.history.length) {
      base.history = seedHistory(base);
    }
    base.history = base.history.map((reading) => normalizeReading(reading, base)).slice(-MAX_HISTORY);
    base.latest = normalizeReading(station.latest || base.history[base.history.length - 1], base);
    if (!base.history.length || base.history[base.history.length - 1].timestamp !== base.latest.timestamp) {
      base.history.push(base.latest);
      base.history = base.history.slice(-MAX_HISTORY);
    }
    return base;
  }
  function createDefaultStations() {
    const templates = [
      {
        code: "CNC-01",
        name: "MobiFone CNC",
        area: "Tây Tựu, Hà Nội",
        type: "outdoor",
        networkType: "wifi",
        lat: 21.075661,
        lng: 105.744879,
        mapX: 24,
        mapY: 34
      },
      {
        code: "TRAFFIC-02",
        name: "Nút giao Phạm Văn Đồng",
        area: "Bắc Từ Liêm",
        type: "traffic",
        networkType: "4g",
        lat: 21.062801,
        lng: 105.783602,
        mapX: 58,
        mapY: 42
      },
      {
        code: "SCHOOL-03",
        name: "Khu trường học",
        area: "Tây Hồ",
        type: "indoor",
        networkType: "wifi",
        lat: 21.061232,
        lng: 105.815114,
        mapX: 72,
        mapY: 22
      },
      {
        code: "IND-04",
        name: "Cụm công nghiệp",
        area: "Hoài Đức",
        type: "industrial",
        networkType: "4g",
        lat: 21.03921,
        lng: 105.691542,
        mapX: 43,
        mapY: 68
      }
    ];
    return templates.map((station, index) => normalizeStation({
      id: makeId("st"),
      source: "simulation",
      online: true,
      ...station
    }, index));
  }
  function seedHistory(station) {
    const now = Date.now();
    return Array.from({ length: 42 }, (_, index) => {
      const timestamp = new Date(now - (41 - index) * 5 * 60 * 1000).toISOString();
      return generateReading(station, timestamp, index / 4);
    });
  }
  function generateReading(station, timestamp = new Date().toISOString(), phase = Date.now() / 3600000) {
    const profile = station.profile || TYPE_PROFILES[station.type] || TYPE_PROFILES.outdoor;
    const dayWave = Math.sin(phase) * 7;
    const trafficWave = station.type === "traffic" ? Math.max(0, Math.sin(phase * 1.7)) * 18 : 0;
    const industrialWave = station.type === "industrial" ? Math.max(0, Math.cos(phase * 1.1)) * 13 : 0;
    const prior = station.latest || {};
    const pm25 = smoothRandom(prior.pm25, profile.pm25 + dayWave + trafficWave + industrialWave, 9, 2, 260);
    const pm10 = smoothRandom(prior.pm10, profile.pm10 + dayWave * 1.5 + trafficWave * 1.8, 18, 6, 420);
    const co2 = smoothRandom(prior.co2, profile.co2 + Math.max(0, Math.sin(phase * 1.3)) * 130, 65, 380, 1800);
    const temperature = smoothRandom(prior.temperature, profile.temperature + Math.sin(phase / 2) * 2.4, 1.2, 16, 44);
    const humidity = smoothRandom(prior.humidity, profile.humidity + Math.cos(phase / 2) * 6, 4, 20, 98);
    const battery = clamp((Number(prior.battery) || 94) - Math.random() * 0.12, 8, 100);
    const signal = clamp((Number(prior.signal) || 88) + randomBetween(-3.5, 3.5), 12, 100);
    return normalizeReading({
      timestamp,
      pm25,
      pm10,
      co2,
      temperature,
      humidity,
      battery,
      signal
    }, station);
  }
  function smoothRandom(previous, target, variance, min, max) {
    const anchor = Number.isFinite(Number(previous)) ? Number(previous) : target;
    return round(clamp(anchor * 0.62 + (target + randomBetween(-variance, variance)) * 0.38, min, max), 1);
  }
  function normalizeReading(reading = {}, station = {}) {
    const profile = station.profile || TYPE_PROFILES[station.type] || TYPE_PROFILES.outdoor;
    const normalized = {
      timestamp: reading.timestamp || new Date().toISOString(),
      pm25: round(Number.isFinite(Number(reading.pm25)) ? Number(reading.pm25) : profile.pm25, 1),
      pm10: round(Number.isFinite(Number(reading.pm10)) ? Number(reading.pm10) : profile.pm10, 1),
      co2: Math.round(Number.isFinite(Number(reading.co2)) ? Number(reading.co2) : profile.co2),
      temperature: round(Number.isFinite(Number(reading.temperature)) ? Number(reading.temperature) : profile.temperature, 1),
      humidity: round(Number.isFinite(Number(reading.humidity)) ? Number(reading.humidity) : profile.humidity, 1),
      battery: Math.round(clamp(Number.isFinite(Number(reading.battery)) ? Number(reading.battery) : 90, 0, 100)),
      signal: Math.round(clamp(Number.isFinite(Number(reading.signal)) ? Number(reading.signal) : 90, 0, 100))
    };
    normalized.pm25Aqi = Math.round(calculateBreakpointAqi(normalized.pm25, PM25_BREAKPOINTS));
    normalized.pm10Aqi = Math.round(calculateBreakpointAqi(normalized.pm10, PM10_BREAKPOINTS));
    normalized.aqi = Math.round(clamp(Math.max(normalized.pm25Aqi, normalized.pm10Aqi), 0, 500));
    return normalized;
  }
  function calculateAqi(reading) {
    const pm25Aqi = calculateBreakpointAqi(reading.pm25, PM25_BREAKPOINTS);
    const pm10Aqi = calculateBreakpointAqi(reading.pm10, PM10_BREAKPOINTS);
    return Math.round(clamp(Math.max(pm25Aqi, pm10Aqi), 0, 500));
  }
  function calculateBreakpointAqi(value, breakpoints) {
    const v = Number(value) || 0;
    const bp = breakpoints.find(([cLow, cHigh]) => v >= cLow && v <= cHigh);
    if (!bp) {
      return v > breakpoints[breakpoints.length - 1][1] ? 500 : 0;
    }
    const [cLow, cHigh, iLow, iHigh] = bp;
    return ((iHigh - iLow) / (cHigh - cLow)) * (v - cLow) + iLow;
  }
  function getQuality(aqi) {
    return QUALITY_SCALE.find((item) => aqi <= item.max) || QUALITY_SCALE[QUALITY_SCALE.length - 1];
  }
  function renderAll() {
    const alerts = syncAlerts(false);
    renderStationSelect();
    renderStatus(alerts);
    renderOverview(alerts);
    renderOperationsSummary(alerts);
    renderMap();
    renderFocusStation();
    renderStationTable();
    renderManualForm();
    renderAnalytics();
    renderAlerts(alerts);
    renderReports(alerts);
    renderMaintenance();
    renderIntegrationGuide();
    renderIngestLog();
    renderAuditLog();
    drawTrendChart();
    saveState();
  }
  function renderStationSelect() {
    const selectedId = state.selectedStationId;
    els.stationSelect.innerHTML = state.stations.map((station) => {
      return `<option value="${escapeHtml(station.id)}"${station.id === selectedId ? " selected" : ""}>${escapeHtml(station.name)}</option>`;
    }).join("");
  }
  function renderStatus(alerts) {
    const online = state.stations.filter((station) => station.online).length;
    const dangerous = alerts.some((alert) => alert.level === "danger");
    els.globalStatusDot.style.background = dangerous ? "var(--red)" : online ? "var(--green)" : "var(--amber)";
    els.globalStatusDot.style.boxShadow = dangerous
      ? "0 0 0 4px rgba(215, 76, 76, 0.18)"
      : "0 0 0 4px rgba(31, 157, 97, 0.18)";
    els.globalStatusText.textContent = state.simulationEnabled ? "Hệ thống đang nhận dữ liệu" : "Tạm dừng cập nhật tự động";
    els.simulationIcon.textContent = state.simulationEnabled ? "II" : ">";
    els.toggleSimulation.setAttribute("aria-pressed", String(state.simulationEnabled));
  }
  function renderOverview(alerts) {
    const readings = state.stations.map((station) => station.latest).filter(Boolean);
    const maxAqi = readings.length ? Math.max(...readings.map((reading) => reading.aqi)) : 0;
    const overallQuality = getQuality(maxAqi);
    const online = state.stations.filter((station) => station.online).length;
    const avgPm25 = readings.length ? readings.reduce((sum, reading) => sum + reading.pm25, 0) / readings.length : 0;
    els.overallAqi.textContent = maxAqi;
    els.overallAqiLabel.textContent = overallQuality.label;
    els.overallAqiMeter.style.width = `${clamp((maxAqi / 300) * 100, 4, 100)}%`;
    els.overallAqiMeter.style.background = overallQuality.color;
    els.onlineStations.textContent = `${online}/${state.stations.length}`;
    els.stationHealth.textContent = online === state.stations.length ? "Tất cả trạm đang online" : `${state.stations.length - online} trạm gián đoạn`;
    els.avgPm25.textContent = round(avgPm25, 1);
    els.pm25Trend.textContent = getTrendText();
    const openAlerts = alerts.filter((alert) => alert.status !== "resolved");
    els.openAlerts.textContent = openAlerts.length;
    els.alertSeverity.textContent = openAlerts.length ? summarizeAlertSeverity(openAlerts) : "Không có cảnh báo";
    els.mapSummary.textContent = `${state.stations.length} điểm đo, ${online} trạm online`;
    if (els.mapMode) els.mapMode.textContent = window.L?.map ? "OpenStreetMap" : "Tọa độ GPS";
  }
  function renderOperationsSummary(alerts) {
    if (!els.operationsSummary) return;
    const online = state.stations.filter((station) => station.online).length;
    const due = state.stations.filter((station) => maintenanceState(station).level === "due").length;
    const weakSignal = state.stations.filter((station) => station.latest.signal <= state.rules.signalWarn).length;
    const hardwareStations = state.stations.filter((station) => station.source === "hardware").length;
    const healthScore = getSystemHealthScore(alerts);
    els.operationsSummary.innerHTML = [
      {
        label: "Sức khỏe hệ thống",
        value: `${healthScore}%`,
        text: healthScore >= 85 ? "Vận hành ổn định" : healthScore >= 65 ? "Cần theo dõi" : "Cần xử lý ưu tiên"
      },
      {
        label: "Kết nối trạm",
        value: `${online}/${state.stations.length}`,
        text: weakSignal ? `${weakSignal} trạm tín hiệu yếu` : "Đường truyền ổn định"
      },
      {
        label: "Bảo trì đến hạn",
        value: String(due),
        text: due ? "Có trạm cần kiểm tra" : "Chưa có trạm quá hạn"
      },
      {
        label: "Dữ liệu thiết bị",
        value: `${hardwareStations}/${state.stations.length}`,
        text: hardwareStations ? "Đã nhận dữ liệu phần cứng" : "Đang dùng dữ liệu hệ thống"
      }
    ].map((item) => `
      <article class="ops-card">
        <span>${escapeHtml(item.label)}</span>
        <strong>${escapeHtml(item.value)}</strong>
        <p>${escapeHtml(item.text)}</p>
      </article>
    `).join("");
  }
  function getSystemHealthScore(alerts = getActiveAlerts()) {
    const stationCount = Math.max(1, state.stations.length);
    const onlineRatio = state.stations.filter((station) => station.online).length / stationCount;
    const batteryPenalty = state.stations.filter((station) => station.latest.battery <= state.rules.batteryWarn).length * 8;
    const signalPenalty = state.stations.filter((station) => station.latest.signal <= state.rules.signalWarn).length * 6;
    const alertPenalty = alerts.filter((alert) => alert.status !== "resolved").length * 9;
    return Math.round(clamp(onlineRatio * 100 - batteryPenalty - signalPenalty - alertPenalty, 0, 100));
  }
  function getTrendText() {
    const station = getSelectedStation();
    if (!station || station.history.length < 2) return "Chưa đủ mẫu";
    const last = station.history[station.history.length - 1].pm25;
    const prev = station.history[Math.max(0, station.history.length - 8)].pm25;
    const delta = round(last - prev, 1);
    if (Math.abs(delta) < 1) return "Ổn định trong 8 mẫu gần nhất";
    return delta > 0 ? `Tăng ${delta} µg/m3` : `Giảm ${Math.abs(delta)} µg/m3`;
  }
  function summarizeAlertSeverity(alerts) {
    const danger = alerts.filter((alert) => alert.level === "danger").length;
    if (danger) return `${danger} cảnh báo nguy hiểm`;
    return `${alerts.length} cảnh báo cần theo dõi`;
  }
  function renderMap() {
    if (window.L?.map) {
      renderLeafletMap();
      return;
    }
    renderCoordinateMap("Không tải được bản đồ nền");
  }
  function renderLeafletMap() {
    if (els.mapMode) els.mapMode.textContent = "OpenStreetMap";
    if (mapRenderMode !== "leaflet") {
      mapRenderMode = "leaflet";
      els.stationMap.className = "station-map leaflet-map-shell";
      els.stationMap.innerHTML = `<div class="leaflet-map-canvas" id="leafletMapCanvas"></div>`;
      leafletMap = null;
      activeLeafletPopupStationId = "";
    }
    if (!leafletMap) {
      leafletMap = L.map("leafletMapCanvas", {
        zoomControl: true,
        attributionControl: true,
        scrollWheelZoom: true
      });
      leafletMap.attributionControl.setPrefix(false);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        maxZoom: 19,
        attribution: '<span title="OpenStreetMap contributors">&copy; OSM</span>'
      }).addTo(leafletMap);
    }
    updateLeafletMarkers();
    window.setTimeout(() => leafletMap?.invalidateSize(), 60);
  }
  function updateLeafletMarkers() {
    if (!leafletMap || !window.L) return;
    clearLeafletMarkers();
    const points = state.stations.map((station) => [Number(station.lat), Number(station.lng)]);
    let selectedMarker = null;
    leafletMarkers = state.stations.map((station) => {
      const quality = getQuality(station.latest.aqi);
      const marker = L.marker([Number(station.lat), Number(station.lng)], {
        title: `${station.name} · AQI ${station.latest.aqi}`,
        icon: buildLeafletIcon(station, quality)
      })
        .addTo(leafletMap)
        .bindPopup(buildLeafletPopup(station, quality), {
          closeButton: true,
          minWidth: 210
        })
        .on("click", () => {
          activeLeafletPopupStationId = "";
          selectStation(station.id);
        });
      if (station.id === state.selectedStationId) selectedMarker = marker;
      return marker;
    });
    if (points.length > 1) {
      leafletMap.fitBounds(points, { padding: [46, 46], maxZoom: 13 });
    } else if (points.length === 1) {
      leafletMap.setView(points[0], 13);
    }
    if (selectedMarker && activeLeafletPopupStationId !== state.selectedStationId) {
      activeLeafletPopupStationId = state.selectedStationId;
      window.setTimeout(() => selectedMarker.openPopup(), 80);
    }
  }
  function buildLeafletIcon(station, quality) {
    const selected = station.id === state.selectedStationId ? " is-selected" : "";
    const offline = !station.online ? " is-offline" : "";
    return L.divIcon({
      className: "",
      html: `
        <div class="leaflet-station-marker${selected}${offline}" style="--marker-color:${quality.color}">
          <span>${networkLabel(station.networkType)}</span>
          <strong>${station.latest.aqi}</strong>
        </div>
      `,
      iconSize: [48, 58],
      iconAnchor: [24, 54],
      popupAnchor: [0, -48]
    });
  }
  function buildLeafletPopup(station, quality) {
    const reading = station.latest;
    return `
      <div class="station-popup">
        <strong>${escapeHtml(station.name)} (${networkLabel(station.networkType)})</strong>
        <span>AQI: ${reading.aqi} (${escapeHtml(quality.label)})</span>
        <span>Nhiệt độ: ${reading.temperature}°C | Độ ẩm: ${reading.humidity}%</span>
        <span>PM2.5: ${reading.pm25} µg/m3</span>
      </div>
    `;
  }
  function clearLeafletMarkers() {
    leafletMarkers.forEach((marker) => marker.remove());
    leafletMarkers = [];
  }
  function renderCoordinateMap(message = "") {
    mapRenderMode = "coordinate";
    if (leafletMap) {
      leafletMap.remove();
      leafletMap = null;
    }
    clearLeafletMarkers();
    activeLeafletPopupStationId = "";
    if (els.mapMode) els.mapMode.textContent = "Tọa độ GPS";
    els.stationMap.className = "station-map coordinate-map";
    const bounds = getStationGeoBounds();
    els.stationMap.innerHTML = state.stations.map((station) => {
      const quality = getQuality(station.latest.aqi);
      const selected = station.id === state.selectedStationId ? " is-selected" : "";
      const offline = !station.online ? " status-offline" : "";
      const position = geoToMapPosition(station, bounds);
      return `
        <button class="map-pin ${quality.className}${selected}${offline}" data-action="select" data-id="${escapeHtml(station.id)}" style="left:${position.x}%;top:${position.y}%;background:${quality.color}">
          <span class="network-chip ${networkClass(station.networkType)}">${networkLabel(station.networkType)}</span>
          <strong>${escapeHtml(station.name)}</strong>
          <span>${escapeHtml(station.area)}</span>
          <em>${station.latest.aqi}</em>
        </button>
      `;
    }).join("") + `
      <div class="map-coordinate-note">
        <strong>${message ? escapeHtml(message) : "Bản đồ tọa độ nội bộ"}</strong>
        <span>${message ? "Dùng bản đồ dự phòng theo kinh độ, vĩ độ đã khai báo." : "Điểm trạm được đặt theo kinh độ, vĩ độ đã khai báo."}</span>
      </div>
    `;
  }
  function getStationGeoBounds() {
    const lats = state.stations.map((station) => Number(station.lat)).filter(Number.isFinite);
    const lngs = state.stations.map((station) => Number(station.lng)).filter(Number.isFinite);
    const minLat = Math.min(...lats);
    const maxLat = Math.max(...lats);
    const minLng = Math.min(...lngs);
    const maxLng = Math.max(...lngs);
    const latPad = Math.max((maxLat - minLat) * 0.18, 0.01);
    const lngPad = Math.max((maxLng - minLng) * 0.18, 0.01);
    return {
      minLat: minLat - latPad,
      maxLat: maxLat + latPad,
      minLng: minLng - lngPad,
      maxLng: maxLng + lngPad
    };
  }
  function geoToMapPosition(station, bounds) {
    const latRange = Math.max(bounds.maxLat - bounds.minLat, 0.000001);
    const lngRange = Math.max(bounds.maxLng - bounds.minLng, 0.000001);
    const x = 8 + ((Number(station.lng) - bounds.minLng) / lngRange) * 84;
    const y = 10 + (1 - ((Number(station.lat) - bounds.minLat) / latRange)) * 80;
    return {
      x: round(clamp(x, 8, 92), 2),
      y: round(clamp(y, 10, 90), 2)
    };
  }
  function getStationMapCenter() {
    const stations = state.stations.length ? state.stations : [{ lat: 21.028511, lng: 105.804817 }];
    return {
      lat: stations.reduce((sum, station) => sum + Number(station.lat), 0) / stations.length,
      lng: stations.reduce((sum, station) => sum + Number(station.lng), 0) / stations.length
    };
  }
  function renderFocusStation() {
    const station = getSelectedStation();
    if (!station) return;
    const reading = station.latest;
    const quality = getQuality(reading.aqi);
    els.focusStationName.textContent = station.name;
    els.focusStationArea.textContent = `${station.area} · ${station.code}`;
    els.focusQuality.textContent = station.online ? quality.label : "Mất kết nối";
    els.focusQuality.className = `quality-badge ${station.online ? quality.className : "status-offline"}`;
    els.focusAqi.textContent = reading.aqi;
    els.focusPm25.textContent = reading.pm25;
    els.focusPm10.textContent = reading.pm10;
    els.focusCo2.textContent = reading.co2;
    els.focusNetwork.innerHTML = `<span class="network-badge ${networkClass(station.networkType)}">${networkLabel(station.networkType)}</span>`;
    els.focusTemp.textContent = reading.temperature;
    els.focusHumidity.textContent = reading.humidity;
    els.focusUpdated.textContent = timeAgo(reading.timestamp);
    const degrees = clamp((reading.aqi / 300) * 280, 8, 330);
    els.aqiGauge.style.background = `radial-gradient(circle at center, #ffffff 0 56%, transparent 57%), conic-gradient(${quality.color} 0deg, ${quality.color} ${degrees}deg, #e7edf4 ${degrees}deg 360deg)`;
  }
  function renderStationTable() {
    if (!state.stations.length) {
      els.stationTableBody.innerHTML = `<tr><td colspan="10"><div class="empty-state">Chưa có trạm đo</div></td></tr>`;
      return;
    }
    els.stationTableBody.innerHTML = state.stations.map((station) => {
      const quality = getQuality(station.latest.aqi);
      const status = station.online ? station.status : "offline";
      return `
        <tr>
          <td>
            <strong>${escapeHtml(station.name)}</strong><br>
            <small>${escapeHtml(station.code)} · ${escapeHtml(station.hardwareId)}</small>
          </td>
          <td>${escapeHtml(station.area)}</td>
          <td><span class="quality-badge ${quality.className}">${station.latest.aqi}</span></td>
          <td>${station.latest.pm25} µg/m3</td>
          <td><span class="network-badge ${networkClass(station.networkType)}">${networkLabel(station.networkType)}</span></td>
          <td>${station.latest.battery}%</td>
          <td>${station.latest.signal}%</td>
          <td>${sourceLabel(station.source)}</td>
          <td><span class="status-badge ${stationStatusClass(status)}">${station.online ? stationStatusLabel(status) : "Offline"}</span></td>
          <td>
            <div class="row-actions">
              <button class="mini-button" data-action="select" data-id="${escapeHtml(station.id)}" type="button">Mở</button>
              <button class="mini-button" data-action="edit-station" data-id="${escapeHtml(station.id)}" type="button">Sửa</button>
              <button class="mini-button danger" data-action="delete" data-id="${escapeHtml(station.id)}" type="button">Xóa</button>
            </div>
          </td>
        </tr>
      `;
    }).join("");
  }
  function renderManualForm() {
    const station = getSelectedStation();
    if (!station) return;
    const reading = station.latest;
    els.manualStationName.textContent = `${station.name} · ${station.code}`;
    els.manualSourcePill.textContent = sourceLabel(station.source);
    $("#manualPm25").value = reading.pm25;
    $("#manualPm10").value = reading.pm10;
    $("#manualCo2").value = reading.co2;
    $("#manualTemp").value = reading.temperature;
    $("#manualHumidity").value = reading.humidity;
    $("#manualBattery").value = reading.battery;
    $("#manualSignal").value = reading.signal;
    $("#manualOnline").value = station.online ? "online" : "offline";
    els.deleteSelectedStation.disabled = state.stations.length <= 1;
  }
  function renderAnalytics() {
    const station = getSelectedStation();
    if (!station) return;
    const reading = station.latest;
    els.pollutantCaption.textContent = `${station.name} · ${timeAgo(reading.timestamp)}`;
    renderPollutantBars(reading);
    renderRanking();
    renderTrendInsights(station);
    renderHistoryTable(station);
  }
  function renderTrendInsights(station) {
    if (!els.trendInsights || !station) return;
    const history = station.history.slice(-12);
    const first = history[0] || station.latest;
    const last = history[history.length - 1] || station.latest;
    const deltaAqi = round(last.aqi - first.aqi, 1);
    const dominant = last.pm25Aqi >= last.pm10Aqi ? "PM2.5" : "PM10";
    const riskiest = [...state.stations].sort((a, b) => b.latest.aqi - a.latest.aqi)[0];
    const dataScore = getSystemHealthScore();
    const trendText = Math.abs(deltaAqi) < 4 ? "Ổn định" : deltaAqi > 0 ? "Đang tăng" : "Đang giảm";
    els.trendInsights.innerHTML = [
      {
        label: "Xu hướng 1 giờ",
        value: trendText,
        text: `${deltaAqi > 0 ? "+" : ""}${deltaAqi} AQI so với đầu chu kỳ`
      },
      {
        label: "Chất ảnh hưởng chính",
        value: dominant,
        text: `PM2.5 ${last.pm25} µg/m3 · PM10 ${last.pm10} µg/m3`
      },
      {
        label: "Trạm rủi ro nhất",
        value: riskiest ? riskiest.name : "--",
        text: riskiest ? `AQI ${riskiest.latest.aqi} tại ${riskiest.area}` : "Chưa có dữ liệu"
      },
      {
        label: "Độ tin cậy dữ liệu",
        value: `${dataScore}%`,
        text: dataScore >= 80 ? "Có thể dùng cho giám sát" : "Cần kiểm tra kết nối/cảm biến"
      }
    ].map((item) => `
      <article class="insight-card">
        <span>${escapeHtml(item.label)}</span>
        <strong>${escapeHtml(item.value)}</strong>
        <p>${escapeHtml(item.text)}</p>
      </article>
    `).join("");
  }
  function renderPollutantBars(reading) {
    const items = [
      { label: "PM2.5", value: reading.pm25, unit: "µg/m3", max: 150 },
      { label: "PM10", value: reading.pm10, unit: "µg/m3", max: 300 },
      { label: "CO2", value: reading.co2, unit: "ppm", max: state.rules.co2Warn * 1.5 },
      { label: "Nhiệt độ", value: reading.temperature, unit: "°C", max: 45 },
      { label: "Độ ẩm", value: reading.humidity, unit: "%", max: 100 },
      { label: "Pin", value: reading.battery, unit: "%", max: 100 }
    ];
    els.pollutantBars.innerHTML = items.map((item) => {
      const ratio = clamp((item.value / item.max) * 100, 2, 100);
      const color = item.label === "Pin" ? "#2674d9" : getQuality(item.label === "CO2" ? co2ToAqiHint(item.value) : reading.aqi).color;
      return `
        <div class="bar-item">
          <div class="bar-top">
            <strong>${escapeHtml(item.label)}</strong>
            <span>${round(item.value, 1)} ${escapeHtml(item.unit)}</span>
          </div>
          <div class="bar-track"><span style="width:${ratio}%;background:${color}"></span></div>
        </div>
      `;
    }).join("");
  }
  function renderRanking() {
    const sorted = [...state.stations].sort((a, b) => b.latest.aqi - a.latest.aqi);
    els.stationRanking.innerHTML = sorted.map((station, index) => {
      const quality = getQuality(station.latest.aqi);
      return `
        <button class="rank-item" data-action="select" data-id="${escapeHtml(station.id)}" type="button">
          <span class="rank-number" style="background:${quality.color}">${index + 1}</span>
          <span>
            <strong>${escapeHtml(station.name)}</strong>
            <p>${escapeHtml(station.area)}</p>
          </span>
          <span class="quality-badge ${quality.className}">${station.latest.aqi}</span>
        </button>
      `;
    }).join("");
  }
  function renderHistoryTable(station) {
    const history = [...station.history].slice(-14).reverse();
    els.historyCaption.textContent = `${history.length} mẫu gần nhất của ${station.name}`;
    els.historyTableBody.innerHTML = history.map((reading) => `
      <tr>
        <td>${formatDateTime(reading.timestamp)}</td>
        <td>${reading.aqi}</td>
        <td>${reading.pm25}</td>
        <td>${reading.pm10}</td>
        <td>${reading.co2}</td>
        <td>${reading.temperature}</td>
        <td>${reading.humidity}</td>
      </tr>
    `).join("");
  }
  function renderAlerts(alerts) {
    const openAlerts = alerts.filter((alert) => alert.status !== "resolved");
    const feed = openAlerts.slice(0, 6);
    els.alertFeed.innerHTML = feed.length ? feed.map(renderAlertItem).join("") : `<div class="empty-state">Không có cảnh báo mở</div>`;
    els.alertLogCaption.textContent = `${state.alertLog.length} sự kiện`;
    els.alertLog.innerHTML = state.alertLog.length
      ? state.alertLog.slice(0, 18).map((item) => `
        <article class="log-item">
          <strong>${escapeHtml(item.title)}</strong>
          <p>${escapeHtml(item.message)}</p>
          <p>${formatDateTime(item.timestamp)}</p>
        </article>
      `).join("")
      : `<div class="empty-state">Nhật ký đang trống</div>`;
    renderAlertWorkflow(openAlerts);
  }
  function renderAlertItem(alert) {
    return `
      <article class="alert-item ${alert.level === "danger" ? "danger" : ""}">
        <div>
          <strong>${escapeHtml(alert.title)}</strong>
          <p>${escapeHtml(alert.message)}</p>
          <p>${escapeHtml(alert.stationName)} · ${timeAgo(alert.timestamp)} · ${alertStatusLabel(alert.status)}</p>
        </div>
      </article>
    `;
  }
  function renderAlertWorkflow(alerts) {
    if (!els.alertWorkflow) return;
    els.alertWorkflow.innerHTML = alerts.length ? alerts.map((alert) => `
      <article class="workflow-item ${alert.level === "danger" ? "danger" : ""}">
        <div>
          <strong>${escapeHtml(alert.title)}</strong>
          <p>${escapeHtml(alert.message)}</p>
          <div class="workflow-meta">
            <span class="status-badge ${alertStatusClass(alert.status)}">${alertStatusLabel(alert.status)}</span>
            <span class="network-badge">${escapeHtml(alert.stationName)}</span>
            <span class="network-badge">${formatDateTime(alert.timestamp)}</span>
          </div>
        </div>
        <div class="workflow-actions">
          <button class="mini-button" data-action="alert-status" data-status="acknowledged" data-id="${escapeHtml(alert.key)}" type="button">Tiếp nhận</button>
          <button class="mini-button" data-action="alert-status" data-status="in-progress" data-id="${escapeHtml(alert.key)}" type="button">Đang xử lý</button>
          <button class="mini-button" data-action="alert-status" data-status="resolved" data-id="${escapeHtml(alert.key)}" type="button">Hoàn tất</button>
        </div>
      </article>
    `).join("") : `<div class="empty-state">Không có cảnh báo cần điều phối</div>`;
  }
  function alertStatusLabel(status) {
    if (status === "acknowledged") return "Đã tiếp nhận";
    if (status === "in-progress") return "Đang xử lý";
    if (status === "resolved") return "Hoàn tất";
    return "Mới";
  }
  function alertStatusClass(status) {
    if (status === "in-progress") return "status-in-progress";
    if (status === "resolved") return "status-resolved";
    if (status === "acknowledged") return "status-maintenance";
    return "status-online";
  }
  function drawTrendChart() {
    const station = getSelectedStation();
    const canvas = els.trendChart;
    if (!station || !canvas) return;
    const { ctx, width, height } = prepareCanvas(canvas);
    const data = station.history.slice(-36);
    const padding = { top: 22, right: 18, bottom: 34, left: 44 };
    const chartWidth = width - padding.left - padding.right;
    const chartHeight = height - padding.top - padding.bottom;
    const maxAqi = Math.max(160, ...data.map((point) => point.aqi)) + 20;
    const xStep = data.length > 1 ? chartWidth / (data.length - 1) : chartWidth;
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);
    drawBand(ctx, padding, chartWidth, chartHeight, maxAqi, 0, 50, "rgba(31,157,97,0.08)");
    drawBand(ctx, padding, chartWidth, chartHeight, maxAqi, 50, 100, "rgba(217,144,31,0.08)");
    drawBand(ctx, padding, chartWidth, chartHeight, maxAqi, 100, 150, "rgba(220,107,47,0.08)");
    drawGrid(ctx, padding, chartWidth, chartHeight, maxAqi);
    const points = data.map((point, index) => ({
      x: padding.left + index * xStep,
      y: padding.top + chartHeight - (point.aqi / maxAqi) * chartHeight,
      point
    }));
    ctx.beginPath();
    points.forEach((point, index) => {
      if (index === 0) ctx.moveTo(point.x, point.y);
      else ctx.lineTo(point.x, point.y);
    });
    ctx.strokeStyle = getQuality(station.latest.aqi).color;
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = "#15202b";
    ctx.font = "700 12px Inter, Segoe UI, Arial";
    ctx.fillText("AQI", padding.left, 14);
    ctx.fillStyle = "#64748b";
    ctx.font = "12px Inter, Segoe UI, Arial";
    ctx.fillText(formatTime(data[0]?.timestamp), padding.left, height - 10);
    ctx.fillText(formatTime(data[data.length - 1]?.timestamp), width - padding.right - 42, height - 10);
    points.slice(-1).forEach((point) => {
      ctx.beginPath();
      ctx.arc(point.x, point.y, 5, 0, Math.PI * 2);
      ctx.fillStyle = getQuality(point.point.aqi).color;
      ctx.fill();
      ctx.strokeStyle = "#ffffff";
      ctx.lineWidth = 2;
      ctx.stroke();
    });
    els.chartCaption.textContent = `${data.length} mẫu gần nhất · ${station.name}`;
  }
  function prepareCanvas(canvas) {
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const width = Math.max(320, Math.floor(rect.width));
    const height = Math.max(220, Math.floor(rect.height));
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    const ctx = canvas.getContext("2d");
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { ctx, width, height };
  }
  function drawBand(ctx, padding, width, height, maxAqi, low, high, color) {
    const yHigh = padding.top + height - (Math.min(high, maxAqi) / maxAqi) * height;
    const yLow = padding.top + height - (low / maxAqi) * height;
    ctx.fillStyle = color;
    ctx.fillRect(padding.left, yHigh, width, yLow - yHigh);
  }
  function drawGrid(ctx, padding, width, height, maxAqi) {
    ctx.strokeStyle = "#dbe3ed";
    ctx.lineWidth = 1;
    ctx.fillStyle = "#64748b";
    ctx.font = "11px Inter, Segoe UI, Arial";
    [0, 50, 100, 150, 200, 300].filter((tick) => tick <= maxAqi).forEach((tick) => {
      const y = padding.top + height - (tick / maxAqi) * height;
      ctx.beginPath();
      ctx.moveTo(padding.left, y);
      ctx.lineTo(padding.left + width, y);
      ctx.stroke();
      ctx.fillText(String(tick), 8, y + 4);
    });
  }
  function renderSettingsForms() {
    $("#ruleAqiWarn").value = state.rules.aqiWarn;
    $("#ruleAqiDanger").value = state.rules.aqiDanger;
    $("#ruleCo2Warn").value = state.rules.co2Warn;
    $("#ruleOfflineMinutes").value = state.rules.offlineMinutes;
    $("#ruleBatteryWarn").value = state.rules.batteryWarn;
    $("#ruleSignalWarn").value = state.rules.signalWarn;
    $("#ruleSound").checked = state.rules.soundEnabled;
    $("#ruleNotify").checked = state.rules.notifyEnabled;
    $("#hardwareEndpoint").value = state.integration.endpoint;
    $("#mqttTopic").value = state.integration.mqttTopic;
    $("#payloadSchema").value = state.integration.payloadSchema || DEFAULT_SCHEMA;
    if (els.payloadTester && !els.payloadTester.value.trim()) {
      els.payloadTester.value = buildSamplePayload();
    }
    if (els.reportPeriod) els.reportPeriod.value = state.reportPeriod;
    renderBackendStatus();
  }
  function renderReports(alerts = getActiveAlerts()) {
    if (!els.reportSummary) return;
    const periodMs = getReportPeriodMs();
    const since = Date.now() - periodMs;
    const rows = state.stations.map((station) => {
      const history = station.history.filter((reading) => new Date(reading.timestamp).getTime() >= since);
      const list = history.length ? history : station.history.slice(-12);
      const avgAqi = average(list.map((reading) => reading.aqi));
      const maxAqi = Math.max(...list.map((reading) => reading.aqi), 0);
      const avgPm25 = average(list.map((reading) => reading.pm25));
      return { station, list, avgAqi, maxAqi, avgPm25 };
    });
    const systemAvg = average(rows.map((row) => row.avgAqi));
    const maxStation = rows.slice().sort((a, b) => b.maxAqi - a.maxAqi)[0];
    const unresolved = alerts.filter((alert) => alert.status !== "resolved");
    els.reportGeneratedAt.textContent = `Cập nhật ${formatDateTime(new Date().toISOString())}`;
    els.reportSummary.innerHTML = [
      { label: "AQI trung bình", value: round(systemAvg, 0), text: "Toàn bộ trạm trong kỳ" },
      { label: "Đỉnh rủi ro", value: maxStation ? maxStation.station.name : "--", text: maxStation ? `AQI cao nhất ${maxStation.maxAqi}` : "Chưa có dữ liệu" },
      { label: "Cảnh báo chưa đóng", value: unresolved.length, text: unresolved.length ? "Cần tiếp tục xử lý" : "Không có cảnh báo tồn" },
      { label: "Mẫu dữ liệu", value: rows.reduce((sum, row) => sum + row.list.length, 0), text: "Đang lưu trong trình duyệt" }
    ].map((item) => `
      <article class="report-card">
        <span>${escapeHtml(item.label)}</span>
        <strong>${escapeHtml(item.value)}</strong>
        <p>${escapeHtml(item.text)}</p>
      </article>
    `).join("");
    els.reportStationTable.innerHTML = rows.map(({ station, list, avgAqi, maxAqi, avgPm25 }) => `
      <tr>
        <td><strong>${escapeHtml(station.name)}</strong><br><small>${escapeHtml(station.code)}</small></td>
        <td>${round(avgAqi, 0)}</td>
        <td>${maxAqi}</td>
        <td>${round(avgPm25, 1)}</td>
        <td>${station.online ? "Online" : "Offline"}</td>
        <td>${list.length}</td>
      </tr>
    `).join("");
    const reportAlerts = [...state.alertLog].slice(0, 12);
    els.reportAlertTable.innerHTML = reportAlerts.length ? reportAlerts.map((item) => `
      <tr>
        <td>${formatDateTime(item.timestamp)}</td>
        <td>${escapeHtml(item.title)}<br><small>${escapeHtml(item.message)}</small></td>
        <td>${escapeHtml(item.level || "--")}</td>
      </tr>
    `).join("") : `<tr><td colspan="3"><div class="empty-state">Chưa có cảnh báo trong kỳ</div></td></tr>`;
  }
  function renderMaintenance() {
    if (!els.maintenanceList) return;
    const station = getSelectedStation();
    els.maintenanceStationName.textContent = station ? `${station.name} · ${station.code}` : "Chọn trạm";
    const formFocused = els.maintenanceForm?.contains(document.activeElement);
    if (station && !formFocused) {
      $("#stationStatusSelect").value = normalizeStationStatus(station.status);
      $("#stationOwner").value = station.owner || "";
      $("#stationFirmware").value = station.firmware || "";
      $("#stationLastCalibration").value = station.lastCalibration || "";
      $("#stationNextMaintenance").value = station.nextMaintenance || "";
      $("#stationHardwareId").value = station.hardwareId || "";
      $("#stationNotes").value = station.notes || "";
    }
    els.maintenanceList.innerHTML = state.stations.map((item) => {
      const due = maintenanceState(item);
      const status = normalizeStationStatus(item.status);
      return `
        <article class="maintenance-card ${due.level === "due" ? "is-due" : due.level === "soon" ? "is-soon" : ""}">
          <div class="maintenance-main">
            <div class="maintenance-topline">
              <span class="maintenance-code">${escapeHtml(item.code)} · ${networkLabel(item.networkType)}</span>
              <span class="status-badge ${stationStatusClass(status)}">${stationStatusLabel(status)}</span>
            </div>
            <strong>${escapeHtml(item.name)}</strong>
            <div class="maintenance-meta">
              <span class="network-badge">Bảo trì: ${escapeHtml(due.text)}</span>
              <span class="network-badge">Phụ trách: ${escapeHtml(item.owner || "Chưa gán")}</span>
              <span class="network-badge">Pin ${item.latest.battery}%</span>
              <span class="network-badge">Tín hiệu ${item.latest.signal}%</span>
            </div>
          </div>
          <div class="maintenance-actions">
            <button class="mini-button" data-action="select" data-id="${escapeHtml(item.id)}" type="button">Mở</button>
            <button class="mini-button" data-action="edit-station" data-id="${escapeHtml(item.id)}" type="button">Sửa</button>
          </div>
        </article>
      `;
    }).join("");
  }
  function renderIntegrationGuide() {
    if (!els.integrationGuide) return;
    const station = getSelectedStation();
    const topic = (state.integration.mqttTopic || "gskk/+/telemetry").replace("+", station?.code || "+");
    const endpoint = state.integration.endpoint || "https://your-domain.vn/api/gskk/telemetry";
    els.integrationGuide.innerHTML = `
      <article class="integration-card">
        <span>HTTP endpoint</span>
        <strong>${escapeHtml(endpoint)}</strong>
        <p>Firmware hoặc gateway gửi POST JSON theo chuẩn payload đã cấu hình.</p>
      </article>
      <article class="integration-card">
        <span>MQTT topic mẫu</span>
        <strong>${escapeHtml(topic)}</strong>
        <p>Payload cần có stationCode trùng mã trạm trong hệ thống.</p>
      </article>
      <pre class="code-block">window.GSKK_DASHBOARD.pushReading("${escapeHtml(station?.code || "CNC-01")}", payload)</pre>
    `;
  }
  function renderIngestLog() {
    if (!els.ingestLog) return;
    els.ingestLog.innerHTML = state.ingestLog.length ? state.ingestLog.slice(0, 16).map((item) => `
      <article class="log-item">
        <strong>${escapeHtml(item.stationCode)} · ${escapeHtml(item.source)}</strong>
        <p>AQI ${item.aqi} · PM2.5 ${item.pm25} · ${formatDateTime(item.timestamp)}</p>
        <p>${escapeHtml(item.message || "Đã ghi dữ liệu vào hệ thống")}</p>
      </article>
    `).join("") : `<div class="empty-state">Chưa có dữ liệu thiết bị được ghi nhận</div>`;
  }
  function renderAuditLog() {
    if (!els.auditLog) return;
    els.auditLog.innerHTML = state.auditLog.length ? state.auditLog.slice(0, 40).map((item) => `
      <article class="log-item">
        <strong>${escapeHtml(item.title)}</strong>
        <p>${escapeHtml(item.message)}</p>
        <p>${formatDateTime(item.timestamp)}</p>
      </article>
    `).join("") : `<div class="empty-state">Chưa có thao tác quản trị</div>`;
  }
  function getReportPeriodMs() {
    const value = state.reportPeriod || "24h";
    if (value === "30d") return 30 * 24 * 60 * 60 * 1000;
    if (value === "7d") return 7 * 24 * 60 * 60 * 1000;
    return 24 * 60 * 60 * 1000;
  }
  function maintenanceState(station) {
    const next = new Date(station.nextMaintenance);
    if (Number.isNaN(next.getTime())) return { level: "unknown", text: "Chưa có lịch bảo trì" };
    const days = Math.ceil((next.getTime() - Date.now()) / (24 * 60 * 60 * 1000));
    if (days < 0) return { level: "due", text: `Quá hạn ${Math.abs(days)} ngày` };
    if (days <= 7) return { level: "soon", text: `Đến hạn trong ${days} ngày` };
    return { level: "ok", text: `Còn ${days} ngày` };
  }
  function getSelectedStation() {
    return state.stations.find((station) => station.id === state.selectedStationId) || state.stations[0] || null;
  }
  function selectStation(id) {
    if (!state.stations.some((station) => station.id === id)) return;
    state.selectedStationId = id;
    renderAll();
  }
  function addStationFromForm() {
    const editId = $("#stationEditId").value;
    const editingStation = editId ? state.stations.find((item) => item.id === editId) : null;
    const code = sanitizeCode($("#stationCode").value);
    if (!code) {
      showToast("Mã trạm không hợp lệ");
      return false;
    }
    if (state.stations.some((station) => station.id !== editId && station.code.toLowerCase() === code.toLowerCase())) {
      showToast("Mã trạm đã tồn tại");
      return false;
    }
    const payload = {
      ...(editingStation || {}),
      id: editingStation?.id || makeId("st"),
      name: $("#stationName").value.trim(),
      code,
      area: $("#stationArea").value.trim(),
      type: $("#stationType").value,
      networkType: $("#stationNetwork").value,
      lat: Number($("#stationLat").value),
      lng: Number($("#stationLng").value),
      hardwareId: $("#stationHardwareCode").value.trim() || code,
      owner: $("#stationOwnerInput").value.trim() || "Đội vận hành",
      status: $("#stationStatusInput").value,
      mapX: editingStation?.mapX ?? randomBetween(14, 86),
      mapY: editingStation?.mapY ?? randomBetween(16, 84),
      source: editingStation?.source || "simulation",
      online: $("#stationStatusInput").value !== "offline"
    };
    const station = normalizeStation(payload, editingStation ? state.stations.indexOf(editingStation) : state.stations.length);
    if (editingStation) {
      const index = state.stations.findIndex((item) => item.id === editId);
      state.stations[index] = station;
      addAudit("Cập nhật trạm", `${station.name} · ${station.code}`);
    } else {
      state.stations.push(station);
      addAudit("Thêm trạm", `${station.name} · ${station.code}`);
    }
    state.selectedStationId = station.id;
    closeStationDialog();
    renderAll();
    showToast(editingStation ? `Đã cập nhật ${station.name}` : `Đã thêm ${station.name}`);
    return true;
  }
  function deleteStation(id) {
    const station = state.stations.find((item) => item.id === id);
    if (!station || state.stations.length <= 1) {
      showToast("Cần giữ ít nhất một trạm");
      return;
    }
    if (!window.confirm(`Xóa trạm ${station.name}?`)) return;
    state.stations = state.stations.filter((item) => item.id !== id);
    if (state.selectedStationId === id) {
      state.selectedStationId = state.stations[0].id;
    }
    addAudit("Xóa trạm", `${station.name} · ${station.code}`);
    renderAll();
    showToast("Đã xóa trạm");
  }
  function updateManualReading(event) {
    event.preventDefault();
    const station = getSelectedStation();
    if (!station) return;
    const reading = normalizeReading({
      timestamp: new Date().toISOString(),
      pm25: $("#manualPm25").value,
      pm10: $("#manualPm10").value,
      co2: $("#manualCo2").value,
      temperature: $("#manualTemp").value,
      humidity: $("#manualHumidity").value,
      battery: $("#manualBattery").value,
      signal: $("#manualSignal").value
    }, station);
    station.source = "manual";
    station.online = $("#manualOnline").value === "online";
    station.status = station.online ? normalizeStationStatus(station.status) : "offline";
    appendReading(station, reading);
    syncAlerts(true);
    addAudit("Cập nhật số đo", `${station.name} · AQI ${reading.aqi}`);
    renderAll();
    showToast("Đã cập nhật số đo");
  }
  function appendReading(station, reading) {
    station.latest = normalizeReading(reading, station);
    station.history.push(station.latest);
    station.history = station.history.slice(-MAX_HISTORY);
  }
  function pushReading(stationCode, reading) {
    const station = state.stations.find((item) => item.code.toLowerCase() === String(stationCode).toLowerCase());
    if (!station) return false;
    station.source = "hardware";
    station.networkType = normalizeNetworkType(reading.networkType || reading.network || reading.connection || reading.transport || station.networkType);
    station.online = true;
    station.status = normalizeStationStatus(station.status);
    appendReading(station, {
      ...reading,
      deviceTimestamp: reading.timestamp,
      timestamp: new Date().toISOString()
    });
    logIngest(station, "hardware", "Đã nhận payload thiết bị");
    syncAlerts(true);
    renderAll();
    return true;
  }
  function ingestPayloadFromTester() {
    try {
      const payload = JSON.parse(els.payloadTester.value);
      const stationCode = payload.stationCode || payload.code || payload.station_id || payload.stationId;
      if (!stationCode) {
        showToast("Payload thiếu stationCode");
        return;
      }
      const ok = pushReading(stationCode, payload);
      if (!ok) {
        showToast("Không tìm thấy mã trạm trong hệ thống");
        return;
      }
      addAudit("Kiểm thử payload", `Ghi dữ liệu cho ${stationCode}`);
      showToast("Đã ghi payload thử vào hệ thống");
    } catch (error) {
      showToast("Payload JSON không hợp lệ");
    }
  }
  function logIngest(station, source, message) {
    state.ingestLog.unshift({
      id: makeId("ig"),
      stationCode: station.code,
      source,
      message,
      timestamp: station.latest.timestamp,
      aqi: station.latest.aqi,
      pm25: station.latest.pm25
    });
    state.ingestLog = state.ingestLog.slice(0, 80);
  }
  function updateAlertStatus(key, status, shouldRender = true) {
    if (!key) return;
    state.alertCases[key] = {
      ...(state.alertCases[key] || {}),
      status,
      updatedAt: new Date().toISOString()
    };
    addAudit("Cập nhật cảnh báo", `${key} · ${alertStatusLabel(status)}`);
    if (shouldRender) {
      renderAll();
      showToast(`Đã chuyển cảnh báo sang ${alertStatusLabel(status).toLowerCase()}`);
    }
  }
  function updateMaintenanceProfile(event) {
    event.preventDefault();
    const station = getSelectedStation();
    if (!station) return;
    station.status = $("#stationStatusSelect").value;
    station.online = station.status !== "offline";
    station.owner = $("#stationOwner").value.trim() || "Đội vận hành";
    station.firmware = $("#stationFirmware").value.trim() || "GSKK-FW-0.1";
    station.lastCalibration = $("#stationLastCalibration").value;
    station.nextMaintenance = $("#stationNextMaintenance").value;
    station.hardwareId = $("#stationHardwareId").value.trim() || station.code;
    station.notes = $("#stationNotes").value.trim();
    addAudit("Cập nhật hồ sơ vận hành", `${station.name} · ${stationStatusLabel(station.status)}`);
    renderAll();
    showToast("Đã lưu hồ sơ trạm");
  }
  function simulateTick() {
    if (!state.simulationEnabled) return;
    state.stations.forEach((station) => {
      if (station.source === "hardware") return;
      const shouldDrop = Math.random() < 0.012;
      station.online = shouldDrop ? false : Math.random() > 0.025;
      if (!station.online) return;
      station.source = station.source === "manual" ? "manual" : "simulation";
      appendReading(station, generateReading(station));
    });
    syncAlerts(true);
    renderAll();
  }
  function syncAlerts(recordNew) {
    const alerts = getActiveAlerts();
    const activeKeys = {};
    alerts.forEach((alert) => {
      activeKeys[alert.key] = true;
      if (recordNew && !state.activeAlertKeys[alert.key]) {
        state.alertCases[alert.key] = {
          status: "open",
          updatedAt: new Date().toISOString()
        };
        state.alertLog.unshift({
          id: makeId("al"),
          title: alert.title,
          message: alert.message,
          timestamp: new Date().toISOString(),
          level: alert.level
        });
        state.alertLog = state.alertLog.slice(0, 80);
        deliverAlert(alert);
      }
    });
    state.activeAlertKeys = activeKeys;
    return alerts;
  }
  function getActiveAlerts() {
    const now = Date.now();
    const offlineMs = state.rules.offlineMinutes * 60 * 1000;
    const alerts = [];
    state.stations.forEach((station) => {
      const reading = station.latest;
      const age = now - new Date(reading.timestamp).getTime();
      if (!station.online || age > offlineMs) {
        alerts.push({
          key: `offline:${station.id}`,
          stationId: station.id,
          stationName: station.name,
          title: "Mất dữ liệu trạm",
          message: `${station.name} không có số đo mới trong ${state.rules.offlineMinutes} phút`,
          level: "danger",
          timestamp: reading.timestamp
        });
      }
      if (reading.aqi >= state.rules.aqiDanger) {
        alerts.push({
          key: `aqi-danger:${station.id}`,
          stationId: station.id,
          stationName: station.name,
          title: "AQI vượt ngưỡng nguy hiểm",
          message: `AQI ${reading.aqi} tại ${station.area}`,
          level: "danger",
          timestamp: reading.timestamp
        });
      } else if (reading.aqi >= state.rules.aqiWarn) {
        alerts.push({
          key: `aqi-warn:${station.id}`,
          stationId: station.id,
          stationName: station.name,
          title: "AQI cần theo dõi",
          message: `AQI ${reading.aqi} tại ${station.area}`,
          level: "warning",
          timestamp: reading.timestamp
        });
      }
      if (reading.co2 >= state.rules.co2Warn) {
        alerts.push({
          key: `co2:${station.id}`,
          stationId: station.id,
          stationName: station.name,
          title: "CO2 cao",
          message: `${reading.co2} ppm tại ${station.name}`,
          level: reading.co2 > state.rules.co2Warn * 1.25 ? "danger" : "warning",
          timestamp: reading.timestamp
        });
      }
      if (reading.battery <= state.rules.batteryWarn) {
        alerts.push({
          key: `battery:${station.id}`,
          stationId: station.id,
          stationName: station.name,
          title: "Pin trạm yếu",
          message: `${reading.battery}% tại ${station.name}`,
          level: reading.battery <= Math.max(8, state.rules.batteryWarn / 2) ? "danger" : "warning",
          timestamp: reading.timestamp
        });
      }
      if (reading.signal <= state.rules.signalWarn) {
        alerts.push({
          key: `signal:${station.id}`,
          stationId: station.id,
          stationName: station.name,
          title: "Tín hiệu đường truyền yếu",
          message: `${reading.signal}% qua ${networkLabel(station.networkType)} tại ${station.name}`,
          level: "warning",
          timestamp: reading.timestamp
        });
      }
    });
    return alerts
      .map((alert) => {
        const saved = state.alertCases[alert.key] || {};
        return {
          ...alert,
          status: saved.status || "open",
          note: saved.note || "",
          updatedAt: saved.updatedAt || alert.timestamp
        };
      })
      .sort((a, b) => (a.level === "danger" ? -1 : 1) - (b.level === "danger" ? -1 : 1));
  }
  function deliverAlert(alert) {
    if (state.rules.soundEnabled) playAlarm();
    if (state.rules.notifyEnabled && "Notification" in window) {
      if (Notification.permission === "granted") {
        new Notification(alert.title, { body: alert.message });
      } else if (Notification.permission !== "denied") {
        Notification.requestPermission();
      }
    }
  }
  function playAlarm() {
    try {
      audioContext = audioContext || new (window.AudioContext || window.webkitAudioContext)();
      const now = audioContext.currentTime;
      [0, 0.18, 0.36].forEach((offset) => {
        const osc = audioContext.createOscillator();
        const gain = audioContext.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(720, now + offset);
        gain.gain.setValueAtTime(0.001, now + offset);
        gain.gain.exponentialRampToValueAtTime(0.16, now + offset + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + offset + 0.14);
        osc.connect(gain).connect(audioContext.destination);
        osc.start(now + offset);
        osc.stop(now + offset + 0.16);
      });
    } catch (error) {
      console.warn("Alarm unavailable", error);
    }
  }
  async function runGeminiAnalysis({ silent = false } = {}) {
    setEarlyWarningStatus("Đang phân tích");
    if (!backendEnabled()) {
      renderAiAnalysis(null, "Dữ liệu nội bộ");
      setEarlyWarningStatus("Dự phòng nội bộ");
      if (!silent) showToast("Dùng phân tích nội bộ");
      return;
    }
    try {
      const response = await apiFetch("/api/analyze/early-warning", {
        method: "POST",
        body: JSON.stringify({
          force: !silent
        })
      });
      if (!response.ok) {
        throw new Error(`Prediction service HTTP ${response.status}`);
      }
      const data = await response.json();
      const aiData = data.item || data;
      renderAiAnalysis(aiData, `Hệ thống cập nhật lúc ${formatDateTime(new Date().toISOString())}`);
      setEarlyWarningStatus("Đã cập nhật");
      if (!silent) showToast("Đã cập nhật bản tin cảnh báo sớm");
    } catch (error) {
      console.warn("Early warning analysis unavailable", error);
      renderAiAnalysis(null, "Dữ liệu dự phòng");
      setEarlyWarningStatus("Dự phòng nội bộ");
      if (!silent) showToast("Dùng phân tích nội bộ");
    }
  }
  function buildGeminiPrompt() {
    const station = getSelectedStation();
    const alerts = getActiveAlerts();
    const payload = {
      selectedStation: station,
      activeAlerts: alerts,
      fleetSummary: state.stations.map((item) => ({
        code: item.code,
        name: item.name,
        area: item.area,
        online: item.online,
        latest: item.latest
      })),
      rules: state.rules
    };
    return `${DEFAULT_PROMPT}
Yêu cầu:
- Đánh giá tình hình hệ thống giám sát trong 5 phút tới.
- Trả về kết quả bằng định dạng JSON thuần túy (không có markdown code block, chỉ nội dung JSON).
- JSON phải có cấu trúc chính xác như sau:
{
  "level": "ok" | "warning" | "danger", // ok nếu bình thường, warning nếu có bất thường nhẹ, danger nếu vượt ngưỡng nguy hiểm
  "summary": "Tóm tắt ngắn gọn 1 câu về tình hình",
  "cause": "Nguyên nhân khả dĩ (nếu bình thường thì ghi không có vấn đề)",
  "actions": ["Hành động 1", "Hành động 2"] // 2-3 hành động vận hành gợi ý
}
Dữ liệu JSON:
${JSON.stringify(payload, null, 2)}`;
  }
  function setEarlyWarningStatus(text) {
    if (els.earlyWarningStatus) {
      els.earlyWarningStatus.textContent = text;
    }
  }
  function startEarlyWarningLoop() {
    stopEarlyWarningLoop();
    earlyWarningTimer = window.setInterval(() => {
      runGeminiAnalysis({ silent: true });
    }, EARLY_WARNING_INTERVAL_MS);
  }
  function stopEarlyWarningLoop() {
    if (earlyWarningTimer) window.clearInterval(earlyWarningTimer);
    earlyWarningTimer = null;
  }
  function buildLocalAdvice() {
    const alerts = getActiveAlerts();
    const station = getSelectedStation();
    if (!station) return null;
    const reading = station.latest;
    const actions = [];
    if (reading.aqi >= state.rules.aqiDanger) {
      actions.push("Kiểm tra vị trí đặt cảm biến", "Đối chiếu nguồn bụi cục bộ");
    } else if (reading.aqi >= state.rules.aqiWarn) {
      actions.push("Theo dõi xu hướng 30 phút", "So sánh với trạm lân cận");
    }
    if (reading.battery <= state.rules.batteryWarn) actions.push("Lên lịch thay pin/sạc");
    if (reading.signal <= state.rules.signalWarn) actions.push("Kiểm tra anten truyền dẫn");
    if (!actions.length) actions.push("Hệ thống hoạt động ổn định");

    return {
      level: alerts.length ? "warning" : "ok",
      summary: `Trạm ${station.name} đang ở mức AQI ${reading.aqi}`,
      cause: "Phân tích tự động dựa trên ngưỡng cấu hình nội bộ.",
      actions: actions
    };
  }
  function renderAdvice(text, label) {
    renderAiAnalysis(null, label);
  }

  function renderAiAnalysis(data, label) {
    els.aiGeneratedAt.textContent = label;
    if (!data) data = buildLocalAdvice();
    if (!data) return;

    const colors = { ok: "var(--green)", warning: "var(--amber)", danger: "var(--red)" };
    const icons = { ok: "Ổn định", warning: "Theo dõi", danger: "Khẩn cấp" };

    const actionsHtml = (data.actions || []).map(a => `<li><span class="ai-bullet"></span>${escapeHtml(a)}</li>`).join("");

    els.aiOutput.innerHTML = `
      <div class="ai-insight-card" style="--ai-color: ${colors[data.level] || colors.warning}">
        <div class="ai-insight-header">
          <div class="ai-insight-title">
            <span class="ai-insight-icon">${icons[data.level] || "Tự động"}</span>
            <h3>Bản tin thông minh</h3>
          </div>
          <div class="ai-insight-badge" style="background: ${colors[data.level] || colors.warning}">
            ${(data.level || "warning").toUpperCase()}
          </div>
        </div>
        <div class="ai-insight-body">
          <div class="ai-insight-summary">
            <strong>Tình hình:</strong> ${escapeHtml(data.summary)}
          </div>
          ${data.cause ? `<div class="ai-insight-cause"><strong>Phân tích:</strong> ${escapeHtml(data.cause)}</div>` : ""}
          ${actionsHtml ? `<div class="ai-insight-actions"><strong>Khuyến nghị xử lý:</strong><ul>${actionsHtml}</ul></div>` : ""}
        </div>
      </div>
    `;
  }
  function exportCsv() {
    const station = getSelectedStation();
    if (!station) return;
    const header = ["station_code", "station_name", "network_type", "timestamp", "aqi", "pm25", "pm10", "co2", "temperature", "humidity", "battery", "signal"];
    const rows = station.history.map((reading) => [
      station.code,
      station.name,
      station.networkType,
      reading.timestamp,
      reading.aqi,
      reading.pm25,
      reading.pm10,
      reading.co2,
      reading.temperature,
      reading.humidity,
      reading.battery,
      reading.signal
    ]);
    const csv = [header, ...rows].map((row) => row.map(csvCell).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${station.code}-history.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }
  function exportAllCsv() {
    const header = ["station_code", "station_name", "area", "network_type", "timestamp", "aqi", "pm25", "pm10", "co2", "temperature", "humidity", "battery", "signal", "source"];
    const rows = state.stations.flatMap((station) => station.history.map((reading) => [
      station.code,
      station.name,
      station.area,
      station.networkType,
      reading.timestamp,
      reading.aqi,
      reading.pm25,
      reading.pm10,
      reading.co2,
      reading.temperature,
      reading.humidity,
      reading.battery,
      reading.signal,
      station.source
    ]));
    const csv = [header, ...rows].map((row) => row.map(csvCell).join(",")).join("\n");
    downloadText("gskk-all-stations.csv", csv, "text/csv;charset=utf-8");
    addAudit("Xuất CSV toàn hệ thống", `${rows.length} mẫu dữ liệu`);
  }
  function downloadText(filename, text, type = "text/plain;charset=utf-8") {
    const blob = new Blob([text], { type });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  }
  function csvCell(value) {
    const text = String(value ?? "");
    return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  }
  function buildSamplePayload() {
    const station = getSelectedStation() || state.stations[0];
    const reading = station?.latest || {};
    return JSON.stringify({
      stationCode: station?.code || "CNC-01",
      timestamp: new Date().toISOString(),
      pm25: round(Number(reading.pm25 || 25) + 1.8, 1),
      pm10: round(Number(reading.pm10 || 50) + 2.4, 1),
      co2: Math.round(Number(reading.co2 || 620) + 18),
      temperature: round(Number(reading.temperature || 30) + 0.2, 1),
      humidity: round(Number(reading.humidity || 70) - 0.4, 1),
      battery: Math.max(0, Math.round(Number(reading.battery || 92) - 1)),
      signal: Math.max(0, Math.round(Number(reading.signal || 88) - 2)),
      networkType: station?.networkType || "wifi"
    }, null, 2);
  }
  function openStationDialog(id = "") {
    const selectedStation = getSelectedStation();
    const station = id ? state.stations.find((item) => item.id === id) : null;
    $("#stationEditId").value = station?.id || "";
    els.stationDialogTitle.textContent = station ? "Sửa trạm" : "Thêm trạm";
    els.saveStationButton.textContent = station ? "Lưu trạm" : "Tạo trạm";
    $("#stationName").value = station?.name || "";
    $("#stationCode").value = station?.code || `GSKK-${String(state.stations.length + 1).padStart(2, "0")}`;
    $("#stationArea").value = station?.area || "";
    $("#stationType").value = station?.type || "outdoor";
    $("#stationNetwork").value = station?.networkType || "wifi";
    $("#stationHardwareCode").value = station?.hardwareId || "";
    $("#stationOwnerInput").value = station?.owner || "Đội vận hành";
    $("#stationStatusInput").value = normalizeStationStatus(station?.status || "active");
    $("#stationLat").value = station ? station.lat : round((selectedStation?.lat || 21.028511) + randomBetween(-0.008, 0.008), 6);
    $("#stationLng").value = station ? station.lng : round((selectedStation?.lng || 105.804817) + randomBetween(-0.008, 0.008), 6);
    if (els.stationDialog.showModal) els.stationDialog.showModal();
    else els.stationDialog.setAttribute("open", "open");
    setTimeout(() => $("#stationName").focus(), 20);
  }
  function closeStationDialog() {
    if (els.stationDialog.close) els.stationDialog.close();
    else els.stationDialog.removeAttribute("open");
  }
  function bindEvents() {
    $$(".tab-link").forEach((button) => {
      button.addEventListener("click", () => {
        $$(".tab-link").forEach((item) => item.classList.remove("is-active"));
        $$(".tab-panel").forEach((panel) => panel.classList.remove("is-active"));
        button.classList.add("is-active");
        $(`#tab-${button.dataset.tab}`).classList.add("is-active");
        window.scrollTo({ top: 0, left: 0, behavior: "auto" });
        drawTrendChart();
      });
    });
    els.stationSelect.addEventListener("change", (event) => selectStation(event.target.value));
    els.toggleSimulation.addEventListener("click", () => {
      state.simulationEnabled = !state.simulationEnabled;
      state.simulationEnabled ? startSimulation() : stopSimulation();
      renderAll();
    });
    [els.quickAddStation, els.openStationForm].forEach((button) => button.addEventListener("click", () => openStationDialog()));
    els.closeStationDialog.addEventListener("click", closeStationDialog);
    els.cancelStationForm.addEventListener("click", closeStationDialog);
    els.stationForm.addEventListener("submit", (event) => {
      event.preventDefault();
      addStationFromForm();
    });
    document.addEventListener("click", (event) => {
      const target = event.target.closest("[data-action]");
      if (!target) return;
      const action = target.dataset.action;
      const id = target.dataset.id;
      if (action === "select") selectStation(id);
      if (action === "delete") deleteStation(id);
      if (action === "edit-station") openStationDialog(id);
      if (action === "alert-status") updateAlertStatus(id, target.dataset.status);
    });
    els.manualReadingForm.addEventListener("submit", updateManualReading);
    els.deleteSelectedStation.addEventListener("click", () => {
      const station = getSelectedStation();
      if (station) deleteStation(station.id);
    });
    els.alertRuleForm.addEventListener("submit", (event) => {
      event.preventDefault();
      state.rules.aqiWarn = Number($("#ruleAqiWarn").value) || 100;
      state.rules.aqiDanger = Number($("#ruleAqiDanger").value) || 150;
      state.rules.co2Warn = Number($("#ruleCo2Warn").value) || 1000;
      state.rules.offlineMinutes = Number($("#ruleOfflineMinutes").value) || 20;
      state.rules.batteryWarn = Number($("#ruleBatteryWarn").value) || 20;
      state.rules.signalWarn = Number($("#ruleSignalWarn").value) || 35;
      state.rules.soundEnabled = $("#ruleSound").checked;
      state.rules.notifyEnabled = $("#ruleNotify").checked;
      if (state.rules.notifyEnabled && "Notification" in window && Notification.permission === "default") {
        Notification.requestPermission();
      }
      renderAll();
      showToast("Đã lưu luật cảnh báo");
    });
    els.testAlarm.addEventListener("click", playAlarm);
    els.ackAllAlerts.addEventListener("click", () => {
      getActiveAlerts().forEach((alert) => updateAlertStatus(alert.key, "resolved", false));
      renderAll();
      showToast("Đã hoàn tất cảnh báo đang mở");
    });
    els.clearAlertLog.addEventListener("click", () => {
      state.alertLog = [];
      renderAll();
      showToast("Đã xóa nhật ký");
    });
    els.refreshEarlyWarning.addEventListener("click", () => runGeminiAnalysis());
    els.fullscreenBoard?.addEventListener("click", toggleFullscreenMode);
    els.reportPeriod?.addEventListener("change", (event) => {
      state.reportPeriod = event.target.value;
      renderAll();
    });
    els.exportAllCsv?.addEventListener("click", exportAllCsv);
    els.printReport?.addEventListener("click", () => {
      addAudit("In báo cáo", `Khoảng thời gian ${state.reportPeriod}`);
      window.print();
    });
    els.maintenanceForm?.addEventListener("submit", updateMaintenanceProfile);
    els.clearAuditLog?.addEventListener("click", () => {
      state.auditLog = [];
      renderAll();
      showToast("Đã xóa nhật ký thao tác");
    });
    els.hardwareForm.addEventListener("submit", (event) => {
      event.preventDefault();
      state.integration.endpoint = $("#hardwareEndpoint").value.trim();
      state.integration.mqttTopic = $("#mqttTopic").value.trim();
      state.integration.payloadSchema = $("#payloadSchema").value.trim() || DEFAULT_SCHEMA;
      renderSettingsForms();
      addAudit("Lưu cấu hình tích hợp", state.integration.mqttTopic || "Chưa cấu hình MQTT");
      saveState();
      showToast("Đã lưu tích hợp");
    });
    els.fillSamplePayload?.addEventListener("click", () => {
      els.payloadTester.value = buildSamplePayload();
    });
    els.testPayload?.addEventListener("click", ingestPayloadFromTester);
    els.exportCsv.addEventListener("click", exportCsv);
    window.addEventListener("resize", debounce(() => {
      drawTrendChart();
      if (leafletMap) leafletMap.invalidateSize();
    }, 120));
  }
  function startSimulation() {
    stopSimulation();
    simulationTimer = window.setInterval(simulateTick, SIMULATION_INTERVAL_MS);
  }
  function stopSimulation() {
    if (simulationTimer) window.clearInterval(simulationTimer);
    simulationTimer = null;
  }
  function showToast(message) {
    const toast = document.createElement("div");
    toast.className = "toast";
    toast.textContent = message;
    els.toastStack.appendChild(toast);
    window.setTimeout(() => toast.remove(), 2800);
  }
  function sourceLabel(source) {
    if (source === "hardware") return "Thiết bị";
    if (source === "manual") return "Nhập tay";
    return "Dữ liệu hệ thống";
  }
  function normalizeNetworkType(value) {
    const normalized = String(value || "")
      .trim()
      .toLowerCase()
      .replace(/\s+/g, "");
    if (["4g", "lte", "cellular", "mobile", "sim", "sim4g"].includes(normalized)) return "4g";
    return "wifi";
  }
  function normalizeStationStatus(value) {
    const status = String(value || "").trim().toLowerCase();
    if (["maintenance", "bao-tri", "baotri"].includes(status)) return "maintenance";
    if (["offline", "paused", "inactive", "tam-ngung"].includes(status)) return "offline";
    return "active";
  }
  function stationStatusLabel(value) {
    const status = normalizeStationStatus(value);
    if (status === "maintenance") return "Bảo trì";
    if (status === "offline") return "Tạm ngừng";
    return "Đang hoạt động";
  }
  function stationStatusClass(value) {
    const status = normalizeStationStatus(value);
    if (status === "maintenance") return "status-maintenance";
    if (status === "offline") return "status-offline";
    return "status-online";
  }
  function networkLabel(value) {
    return normalizeNetworkType(value) === "4g" ? "4G" : "WiFi";
  }
  function networkClass(value) {
    return normalizeNetworkType(value) === "4g" ? "network-4g" : "network-wifi";
  }
  function co2ToAqiHint(co2) {
    if (co2 >= state.rules.co2Warn * 1.4) return 175;
    if (co2 >= state.rules.co2Warn) return 125;
    if (co2 >= state.rules.co2Warn * 0.75) return 85;
    return 45;
  }
  function makeId(prefix) {
    return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  }
  function sanitizeCode(value) {
    return String(value || "")
      .trim()
      .toUpperCase()
      .replace(/[^A-Z0-9_-]/g, "-")
      .replace(/-+/g, "-")
      .slice(0, 32);
  }
  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, Number(value) || 0));
  }
  function round(value, digits = 0) {
    const factor = 10 ** digits;
    return Math.round((Number(value) + Number.EPSILON) * factor) / factor;
  }
  function randomBetween(min, max) {
    return min + Math.random() * (max - min);
  }
  function repairMojibakeText(value) {
    if (typeof value !== "string" || !value) return value;
    const mojibakePattern = /(?:Ã|Ä|Æ|áº|á»|Âµ|Â·|ã€|ï¼|â€|â€¢)/;
    if (!mojibakePattern.test(value)) return value;
    const cp1252Reverse = {
      0x20ac: 0x80,
      0x201a: 0x82,
      0x0192: 0x83,
      0x201e: 0x84,
      0x2026: 0x85,
      0x2020: 0x86,
      0x2021: 0x87,
      0x02c6: 0x88,
      0x2030: 0x89,
      0x0160: 0x8a,
      0x2039: 0x8b,
      0x0152: 0x8c,
      0x017d: 0x8e,
      0x2018: 0x91,
      0x2019: 0x92,
      0x201c: 0x93,
      0x201d: 0x94,
      0x2022: 0x95,
      0x2013: 0x96,
      0x2014: 0x97,
      0x02dc: 0x98,
      0x2122: 0x99,
      0x0161: 0x9a,
      0x203a: 0x9b,
      0x0153: 0x9c,
      0x017e: 0x9e,
      0x0178: 0x9f
    };
    const bytes = [];
    for (const char of value) {
      const code = char.codePointAt(0);
      if (code <= 0xff) {
        bytes.push(code);
      } else if (cp1252Reverse[code]) {
        bytes.push(cp1252Reverse[code]);
      } else {
        return value;
      }
    }
    try {
      const decoded = new TextDecoder("utf-8", { fatal: true }).decode(new Uint8Array(bytes));
      return mojibakePattern.test(decoded) ? value : decoded;
    } catch (error) {
      return value;
    }
  }
  function dateOffset(days) {
    return new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  }
  function average(values) {
    const nums = values.map(Number).filter(Number.isFinite);
    return nums.length ? nums.reduce((sum, value) => sum + value, 0) / nums.length : 0;
  }
  function unique(items) {
    return [...new Set(items.filter(Boolean))];
  }
  function addAudit(title, message) {
    state.auditLog.unshift({
      id: makeId("au"),
      title,
      message,
      timestamp: new Date().toISOString()
    });
    state.auditLog = state.auditLog.slice(0, 120);
  }
  function toggleFullscreenMode() {
    const target = document.querySelector(".app-shell");
    if (!document.fullscreenElement) {
      target?.requestFullscreen?.();
      addAudit("Bật màn hình giám sát", "Chế độ toàn màn hình");
    } else {
      document.exitFullscreen?.();
      addAudit("Tắt màn hình giám sát", "Quay lại chế độ thường");
    }
  }
  function formatDateTime(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "--";
    return new Intl.DateTimeFormat("vi-VN", {
      hour: "2-digit",
      minute: "2-digit",
      day: "2-digit",
      month: "2-digit"
    }).format(date);
  }
  function formatTime(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "--";
    return new Intl.DateTimeFormat("vi-VN", {
      hour: "2-digit",
      minute: "2-digit"
    }).format(date);
  }
  function timeAgo(value) {
    const date = new Date(value);
    if (Number.isNaN(date.getTime())) return "--";
    const seconds = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
    if (seconds < 45) return "vừa xong";
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes} phút trước`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours} giờ trước`;
    return formatDateTime(value);
  }
  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }
  function debounce(fn, delay) {
    let timer;
    return (...args) => {
      window.clearTimeout(timer);
      timer = window.setTimeout(() => fn(...args), delay);
    };
  }
  bindEvents();
  bindAuthEvents();
  updateAuthShell();

  window.GSKK_DASHBOARD = {
    pushReading,
    ingestPayload: (payload) => pushReading(payload.stationCode || payload.code || payload.station_id || payload.stationId, payload),
    getStations: () => state.stations.map(({ history, ...station }) => ({ ...station, historyCount: history.length })),
    getActiveAlerts,
    exportState: () => JSON.parse(JSON.stringify(state)),
    selectStation
  };
})();
