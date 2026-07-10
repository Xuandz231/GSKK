(function () {
  function stationCodeFromTopic(topic) {
    const parts = String(topic || "").split("/");
    if (parts.length >= 3 && parts[0] === "gskk" && parts[2] === "telemetry") {
      return parts[1];
    }
    return "";
  }

  function initMQTT(onMessageCallback, options = {}) {
    const config = window.GSKK_CONFIG || {};
    const mqttConfig = config.MQTT || {};
    const onStatus = typeof options.onStatus === "function" ? options.onStatus : () => {};

    if (typeof window.mqtt === "undefined") {
      onStatus("unavailable");
      return null;
    }

    if (!mqttConfig.URL || !mqttConfig.USERNAME || !mqttConfig.PASSWORD) {
      onStatus("missing-config");
      return null;
    }

    onStatus("connecting");
    const client = window.mqtt.connect(mqttConfig.URL, {
      username: mqttConfig.USERNAME,
      password: mqttConfig.PASSWORD,
      clientId: `gskk_web_${Math.random().toString(16).slice(2, 10)}`,
      reconnectPeriod: 5000,
      connectTimeout: 12000
    });

    client.on("connect", () => {
      onStatus("connected");
      const topic = "gskk/+/telemetry";
      client.subscribe(topic, (error) => {
        onStatus(error ? "subscribe-error" : "subscribed");
      });
    });

    client.on("reconnect", () => onStatus("reconnecting"));
    client.on("close", () => onStatus("closed"));
    client.on("offline", () => onStatus("offline"));

    client.on("message", (topic, message) => {
      try {
        const payload = JSON.parse(message.toString());
        const topicStationCode = stationCodeFromTopic(topic);
        if (topicStationCode && !payload.stationCode && !payload.code && !payload.stationId && !payload.station_id) {
          payload.stationCode = topicStationCode;
        }
        onMessageCallback?.(payload, topic);
      } catch (error) {
        onStatus("parse-error");
      }
    });

    client.on("error", () => {
      onStatus("error");
    });

    return client;
  }

  window.GSKK_MQTT = {
    initMQTT,
    stationCodeFromTopic
  };
})();
