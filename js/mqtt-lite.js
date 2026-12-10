/* ==========================================================================
   Cliente MQTT 3.1.1 Minimalista sobre WebSocket Nativo (Zero dependências)
   Compatível com Safari 12.1 (iOS 12 / iPad Air 1) e Node (testes unitários)
   ========================================================================== */
(function (root) {
  'use strict';

  var DND = root.DND = root.DND || {};
  var utils = DND.utils;

  var DEFAULT_BROKERS = [
    { name: 'EMQX Público (WSS)', url: 'wss://broker.emqx.io:8084/mqtt' },
    { name: 'HiveMQ Público (WSS)', url: 'wss://broker.hivemq.com:8884/mqtt' },
    { name: 'Mosquitto Público (WSS)', url: 'wss://test.mosquitto.org:8081/mqtt' }
  ];

  function encodeVarInt(num) {
    var out = [];
    var x = num;
    do {
      var digit = x % 128;
      x = Math.floor(x / 128);
      if (x > 0) {
        digit = digit | 128;
      }
      out.push(digit);
    } while (x > 0);
    return out;
  }

  function decodeVarInt(buf, offset) {
    var multiplier = 1;
    var value = 0;
    var idx = offset;
    var encodedByte = 0;
    do {
      if (idx >= buf.length) {
        return null; // incompleto
      }
      encodedByte = buf[idx++];
      value += (encodedByte & 127) * multiplier;
      if (multiplier > 128 * 128 * 128) {
        throw new Error('MQTT Remaining Length malformado');
      }
      multiplier *= 128;
    } while ((encodedByte & 128) !== 0);
    return { value: value, nextOffset: idx };
  }

  function encodeMqttString(str) {
    var bytes = utils.utf8Encode(str);
    var len = bytes.length;
    var out = new Uint8Array(2 + len);
    out[0] = (len >> 8) & 0xff;
    out[1] = len & 0xff;
    out.set(bytes, 2);
    return out;
  }

  function buildPacket(fixedHeaderByte, parts) {
    var bodyLen = 0;
    var i;
    for (i = 0; i < parts.length; i++) {
      bodyLen += parts[i].length;
    }
    var lenBytes = encodeVarInt(bodyLen);
    var packet = new Uint8Array(1 + lenBytes.length + bodyLen);
    var pos = 0;
    packet[pos++] = fixedHeaderByte;
    for (i = 0; i < lenBytes.length; i++) {
      packet[pos++] = lenBytes[i];
    }
    for (i = 0; i < parts.length; i++) {
      packet.set(parts[i], pos);
      pos += parts[i].length;
    }
    return packet;
  }

  function buildConnectPacket(clientId, keepAliveSec) {
    var ka = keepAliveSec || 30;
    var varHeader = new Uint8Array([
      0x00, 0x04, 0x4d, 0x51, 0x54, 0x54, // "MQTT"
      0x04, // Versão 3.1.1
      0x02, // Clean Session
      (ka >> 8) & 0xff, ka & 0xff
    ]);
    var clientBytes = encodeMqttString(clientId);
    return buildPacket(0x10, [varHeader, clientBytes]);
  }

  function buildSubscribePacket(packetId, topicFilter) {
    var varHeader = new Uint8Array([(packetId >> 8) & 0xff, packetId & 0xff]);
    var topicBytes = encodeMqttString(topicFilter);
    var qosByte = new Uint8Array([0x00]);
    return buildPacket(0x82, [varHeader, topicBytes, qosByte]);
  }

  function buildPublishPacket(topic, messageStr) {
    var topicBytes = encodeMqttString(topic);
    var payloadBytes = utils.utf8Encode(messageStr);
    return buildPacket(0x30, [topicBytes, payloadBytes]);
  }

  function parsePublishPacket(flags, body) {
    if (body.length < 2) return null;
    var topicLen = (body[0] << 8) | body[1];
    var pos = 2 + topicLen;
    if (pos > body.length) return null;
    var topic = utils.utf8Decode(body.subarray(2, pos));
    var qos = (flags >> 1) & 0x03;
    if (qos > 0) {
      pos += 2; // pular Packet Identifier em QoS 1/2
    }
    if (pos > body.length) return null;
    var payload = utils.utf8Decode(body.subarray(pos));
    return { topic: topic, payload: payload };
  }

  function concatUint8(a, b) {
    if (!a || a.length === 0) return b;
    var out = new Uint8Array(a.length + b.length);
    out.set(a, 0);
    out.set(b, a.length);
    return out;
  }

  function MqttClient(options) {
    var opts = options || {};
    this.brokers = opts.brokers || DEFAULT_BROKERS;
    var brokerCount = this.brokers.length || 1;
    var rawIdx = utils.toInt(opts.brokerIndex, 0);
    this.brokerIndex = ((rawIdx % brokerCount) + brokerCount) % brokerCount;
    this.clientId = opts.clientId || ('dnd_' + Math.random().toString(36).slice(2, 10));
    this.keepAliveSec = 30;
    this.ws = null;
    this.rxBuffer = new Uint8Array(0);
    this.packetSeq = 1;
    this.pingTimer = null;
    this.pingTimeoutTimer = null;
    this.reconnectTimer = null;
    this.connectTimeoutTimer = null;
    this.manualClose = false;
    this.isConnected = false;
    this.reconnectAttempts = 0;
    this.subscriptions = [];

    this.onStatus = opts.onStatus || function () {};
    this.onMessage = opts.onMessage || function () {};
  }

  MqttClient.prototype.getBrokerInfo = function () {
    return this.brokers[this.brokerIndex] || this.brokers[0];
  };

  MqttClient.prototype.connect = function () {
    var self = this;
    this.manualClose = false;
    this._clearTimers();
    this._cleanupSocket();

    var broker = this.getBrokerInfo();
    this.onStatus('connecting', broker);

    try {
      this.ws = new WebSocket(broker.url, ['mqtt']);
      this.ws.binaryType = 'arraybuffer';
    } catch (e) {
      this._handleDisconnect(true);
      return;
    }

    this.connectTimeoutTimer = setTimeout(function () {
      if (!self.isConnected && self.ws) {
        try { self.ws.close(); } catch (err) {}
      }
    }, 6500);

    this.ws.onopen = function () {
      self.rxBuffer = new Uint8Array(0);
      self._sendRaw(buildConnectPacket(self.clientId, self.keepAliveSec));
    };

    this.ws.onmessage = function (ev) {
      if (!ev || !(ev.data instanceof ArrayBuffer)) return;
      var chunk = new Uint8Array(ev.data);
      self.rxBuffer = concatUint8(self.rxBuffer, chunk);
      self._drainBuffer();
    };

    this.ws.onerror = function () {
      // onclose cuidará da reconexão / failover
    };

    this.ws.onclose = function () {
      var wasConnected = self.isConnected;
      self.isConnected = false;
      self._clearTimers();
      if (!self.manualClose) {
        self._handleDisconnect(!wasConnected);
      } else {
        self.onStatus('offline', broker);
      }
    };
  };

  MqttClient.prototype.disconnect = function () {
    this.manualClose = true;
    this._clearTimers();
    if (this.ws && this.isConnected) {
      this._sendRaw(new Uint8Array([0xe0, 0x00]));
    }
    this._cleanupSocket();
    this.isConnected = false;
    this.onStatus('offline', this.getBrokerInfo());
  };

  MqttClient.prototype.subscribe = function (topic) {
    if (this.subscriptions.indexOf(topic) === -1) {
      this.subscriptions.push(topic);
    }
    if (this.isConnected) {
      this.packetSeq = (this.packetSeq % 65000) + 1;
      this._sendRaw(buildSubscribePacket(this.packetSeq, topic));
    }
  };

  MqttClient.prototype.publish = function (topic, messageStr) {
    if (!this.isConnected || !this.ws || this.ws.readyState !== 1) {
      return false;
    }
    this._sendRaw(buildPublishPacket(topic, messageStr));
    return true;
  };

  MqttClient.prototype._sendRaw = function (u8) {
    if (this.ws && this.ws.readyState === 1) {
      var payload = (u8.byteOffset === 0 && u8.byteLength === u8.buffer.byteLength)
        ? u8.buffer
        : u8.buffer.slice(u8.byteOffset, u8.byteOffset + u8.byteLength);
      this.ws.send(payload);
    }
  };

  MqttClient.prototype._drainBuffer = function () {
    while (this.rxBuffer.length >= 2) {
      var header = this.rxBuffer[0];
      var packetType = (header >> 4) & 0x0f;
      var flags = header & 0x0f;

      var lenInfo;
      try {
        lenInfo = decodeVarInt(this.rxBuffer, 1);
      } catch (e) {
        this.rxBuffer = new Uint8Array(0);
        return;
      }
      if (!lenInfo) {
        return; // esperar mais bytes
      }

      var totalPacketLen = lenInfo.nextOffset + lenInfo.value;
      if (this.rxBuffer.length < totalPacketLen) {
        return; // pacote parcial
      }

      var body = this.rxBuffer.subarray(lenInfo.nextOffset, totalPacketLen);
      if (totalPacketLen === this.rxBuffer.length) {
        this.rxBuffer = new Uint8Array(0);
      } else {
        this.rxBuffer = this.rxBuffer.subarray(totalPacketLen);
      }
      this._handlePacket(packetType, flags, body);
    }
  };

  MqttClient.prototype._handlePacket = function (packetType, flags, body) {
    var self = this;
    if (packetType === 2) {
      // CONNACK
      if (body.length >= 2 && body[1] === 0) {
        this.isConnected = true;
        this.reconnectAttempts = 0;
        if (this.connectTimeoutTimer) {
          clearTimeout(this.connectTimeoutTimer);
          this.connectTimeoutTimer = null;
        }
        this.pingTimer = setInterval(function () {
          if (!self.isConnected) return;
          if (self.pingTimeoutTimer) {
            clearTimeout(self.pingTimeoutTimer);
            self.pingTimeoutTimer = null;
          }
          self._sendRaw(new Uint8Array([0xc0, 0x00]));
          self.pingTimeoutTimer = setTimeout(function () {
            self.pingTimeoutTimer = null;
            if (self.isConnected && !self.manualClose) {
              self.isConnected = false;
              self._clearTimers();
              self._cleanupSocket();
              self._handleDisconnect(false);
            }
          }, 10000);
        }, 22000);

        for (var i = 0; i < this.subscriptions.length; i++) {
          this.packetSeq = (this.packetSeq % 65000) + 1;
          this._sendRaw(buildSubscribePacket(this.packetSeq, this.subscriptions[i]));
        }
        this.onStatus('connected', this.getBrokerInfo());
      } else {
        this._cleanupSocket();
        this._handleDisconnect(true);
      }
    } else if (packetType === 3) {
      // PUBLISH
      var msg = parsePublishPacket(flags, body);
      if (msg) {
        this.onMessage(msg.topic, msg.payload);
      }
    } else if (packetType === 13) {
      // PINGRESP
      if (this.pingTimeoutTimer) {
        clearTimeout(this.pingTimeoutTimer);
        this.pingTimeoutTimer = null;
      }
    }
  };

  MqttClient.prototype._handleDisconnect = function (switchBroker) {
    var self = this;
    if (this.manualClose) return;

    this.reconnectAttempts += 1;
    if (switchBroker && this.brokers.length > 1) {
      this.brokerIndex = (this.brokerIndex + 1) % this.brokers.length;
    }

    var delay = Math.min(12000, 1000 + this.reconnectAttempts * 1500);
    this.onStatus('reconnecting', this.getBrokerInfo());
    this.reconnectTimer = setTimeout(function () {
      self.connect();
    }, delay);
  };

  MqttClient.prototype._clearTimers = function () {
    if (this.pingTimer) {
      clearInterval(this.pingTimer);
      this.pingTimer = null;
    }
    if (this.pingTimeoutTimer) {
      clearTimeout(this.pingTimeoutTimer);
      this.pingTimeoutTimer = null;
    }
    if (this.reconnectTimer) {
      clearTimeout(this.reconnectTimer);
      this.reconnectTimer = null;
    }
    if (this.connectTimeoutTimer) {
      clearTimeout(this.connectTimeoutTimer);
      this.connectTimeoutTimer = null;
    }
  };

  MqttClient.prototype._cleanupSocket = function () {
    if (this.ws) {
      this.ws.onopen = null;
      this.ws.onmessage = null;
      this.ws.onerror = null;
      this.ws.onclose = null;
      try { this.ws.close(); } catch (e) {}
      this.ws = null;
    }
  };

  DND.MqttLite = {
    DEFAULT_BROKERS: DEFAULT_BROKERS,
    MqttClient: MqttClient
  };
})(typeof window !== 'undefined' ? window : global);
