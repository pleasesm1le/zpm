(() => {
  const DEFAULT_RTC_CONFIG = { iceServers: [{ urls: "stun:stun.l.google.com:19302" }] };
  const RING_TIMEOUT_MS = 25000;
  const CONNECT_TIMEOUT_MS = 18000;
  const MAX_RECONNECT_ATTEMPTS = 2;

  function createCallController(deps) {
    const {
      t,
      getSettings,
      hasWebCrypto,
      getMyIdentity,
      getCurrentChatId,
      toInputEl,
      trustedMetaMap,
      trustApi,
      addSystemMessage,
      sendPrivateAction,
      normalizeDeviceId,
      createMsgId,
      setAvatarImg,
      setActiveChat,
      peerNameLineEl
    } = deps;

    const callAudioBtnEl = document.getElementById("call-audio-btn");
    const callVideoBtnEl = document.getElementById("call-video-btn");
    const callLayerEl = document.getElementById("call-layer");
    const incomingCallScreenEl = document.getElementById("incoming-call-screen");
    const activeCallScreenEl = document.getElementById("active-call-screen");
    const endedCallScreenEl = document.getElementById("ended-call-screen");
    const callIncomingAvatarEl = document.getElementById("call-incoming-avatar");
    const callIncomingNameEl = document.getElementById("call-incoming-name");
    const callIncomingModeEl = document.getElementById("call-incoming-mode");
    const callAcceptBtnEl = document.getElementById("call-accept-btn");
    const callDeclineBtnEl = document.getElementById("call-decline-btn");
    const callActiveLabelEl = document.getElementById("call-active-label");
    const callActiveNameEl = document.getElementById("call-active-name");
    const callActiveTimeEl = document.getElementById("call-active-time");
    const callStatsTitleEl = document.getElementById("call-stats-title");
    const callStatsMainEl = document.getElementById("call-stats-main");
    const callStatsPairEl = document.getElementById("call-stats-pair");
    const callRemoteVideoEl = document.getElementById("call-remote-video");
    const callLocalVideoEl = document.getElementById("call-local-video");
    const callSwitchCameraBtnEl = document.getElementById("call-switch-camera-btn");
    const callToggleMicBtnEl = document.getElementById("call-toggle-mic-btn");
    const callToggleVideoBtnEl = document.getElementById("call-toggle-video-btn");
    const callSpeakerBtnEl = document.getElementById("call-speaker-btn");
    const callEndBtnEl = document.getElementById("call-end-btn");
    const callEndedNameEl = document.getElementById("call-ended-name");
    const callEndedReasonEl = document.getElementById("call-ended-reason");
    const callRetryBtnEl = document.getElementById("call-retry-btn");
    const callEndedCloseBtnEl = document.getElementById("call-ended-close-btn");

    const remoteAudioEl = document.createElement("audio");
    remoteAudioEl.autoplay = true;
    remoteAudioEl.playsInline = true;
    remoteAudioEl.setAttribute("webkit-playsinline", "true");
    remoteAudioEl.style.display = "none";
    remoteAudioEl.volume = 1;
    remoteAudioEl.muted = false;
    document.body.appendChild(remoteAudioEl);

    let callState = null;
    let incomingCallOffer = null;
    let callDurationTimer = null;
    let callRingTimer = null;
    let callConnectTimer = null;
    let reconnectTimer = null;
    let statsTimer = null;
    let lastRetryTarget = null;
    let rtcConfig = DEFAULT_RTC_CONFIG;
    const earlyIceByCall = new Map();
    let playbackUnlockArmed = false;

    const rtcConfigReady = loadRtcConfig();

    async function loadRtcConfig() {
      try {
        const res = await fetch("/rtc-config", { cache: "no-store" });
        if (!res.ok) return;
        const data = await res.json();
        if (!data || !Array.isArray(data.iceServers) || !data.iceServers.length) return;
        rtcConfig = {
          iceServers: data.iceServers,
          iceCandidatePoolSize: 4,
          // Adaptive mode: gather host/srflx/relay candidates to avoid zero-candidate failures.
          // Force relay only with your own stable TURN if needed.
          iceTransportPolicy: "all"
        };
      } catch {
        rtcConfig = DEFAULT_RTC_CONFIG;
      }
    }

    function delay(ms) {
      return new Promise((resolve) => setTimeout(resolve, ms));
    }

    function buzz(pattern = [24]) {
      try {
        if (navigator.vibrate) navigator.vibrate(pattern);
      } catch {}
    }

    function clearCallTimers() {
      if (callDurationTimer) {
        clearInterval(callDurationTimer);
        callDurationTimer = null;
      }
      if (callRingTimer) {
        clearTimeout(callRingTimer);
        callRingTimer = null;
      }
      if (callConnectTimer) {
        clearTimeout(callConnectTimer);
        callConnectTimer = null;
      }
      if (reconnectTimer) {
        clearTimeout(reconnectTimer);
        reconnectTimer = null;
      }
      if (statsTimer) {
        clearInterval(statsTimer);
        statsTimer = null;
      }
    }

    function setCallScreen(screen) {
      if (!callLayerEl || !incomingCallScreenEl || !activeCallScreenEl || !endedCallScreenEl) return;
      callLayerEl.classList.toggle("hidden", !screen);
      incomingCallScreenEl.classList.toggle("hidden", screen !== "incoming");
      activeCallScreenEl.classList.toggle("hidden", screen !== "active");
      endedCallScreenEl.classList.toggle("hidden", screen !== "ended");
    }

    function setRetryButton(target) {
      lastRetryTarget = target || null;
      if (!callRetryBtnEl) return;
      callRetryBtnEl.classList.toggle("hidden", !lastRetryTarget);
    }

    function keyForCall(peerId, callId) {
      return `${String(peerId || "")}:${String(callId || "")}`;
    }

    function pushEarlyIce(peerId, callId, candidate) {
      if (!peerId || !callId || !candidate) return;
      const key = keyForCall(peerId, callId);
      const list = earlyIceByCall.get(key) || [];
      list.push(candidate);
      earlyIceByCall.set(key, list);
    }

    function pullEarlyIce(peerId, callId) {
      const key = keyForCall(peerId, callId);
      const list = earlyIceByCall.get(key) || [];
      earlyIceByCall.delete(key);
      return list;
    }

    function setStatus(text) {
      if (callActiveLabelEl) callActiveLabelEl.textContent = text;
    }

    function renderStatsMain(text) {
      if (callStatsMainEl) callStatsMainEl.textContent = text;
    }

    function renderStatsPair(text) {
      if (callStatsPairEl) callStatsPairEl.textContent = text;
    }

    function setSpeaker(enabled) {
      if (!callState) return;
      callState.speakerEnabled = Boolean(enabled);
      remoteAudioEl.muted = !callState.speakerEnabled;
      if (callRemoteVideoEl) callRemoteVideoEl.muted = !callState.speakerEnabled;
      if (callSpeakerBtnEl) {
        callSpeakerBtnEl.textContent = callState.speakerEnabled ? "🔊" : "🔈";
        callSpeakerBtnEl.classList.toggle("is-off", !callState.speakerEnabled);
      }
    }

    function updateCallControlsUi() {
      if (!callState) return;
      if (callStatsTitleEl) callStatsTitleEl.textContent = t("statsTitle") || "WebRTC stats";
      if (callToggleMicBtnEl) {
        callToggleMicBtnEl.textContent = callState.micEnabled ? "🎙" : "🔇";
        callToggleMicBtnEl.classList.toggle("is-off", !callState.micEnabled);
      }
      if (callToggleVideoBtnEl) {
        callToggleVideoBtnEl.textContent = callState.videoEnabled ? "🎥" : "📷";
        callToggleVideoBtnEl.classList.toggle("is-off", !callState.videoEnabled);
      }
      if (callSwitchCameraBtnEl) {
        const hasVideoTrack = Boolean(callState.localStream?.getVideoTracks()?.length);
        callSwitchCameraBtnEl.disabled = !hasVideoTrack;
      }
      setSpeaker(callState.speakerEnabled !== false);
    }

    function kbps(bytesDelta, msDelta) {
      if (!Number.isFinite(bytesDelta) || !Number.isFinite(msDelta) || msDelta <= 0) return 0;
      return (bytesDelta * 8) / msDelta;
    }

    function pct(lost, recv) {
      const d = (lost || 0) + (recv || 0);
      if (!d) return 0;
      return ((lost || 0) * 100) / d;
    }

    async function updateStatsOnce() {
      if (!callState?.pc) return;
      try {
        const report = await callState.pc.getStats();
        let inboundAudio = null;
        let inboundVideo = null;
        let outboundAudio = null;
        let outboundVideo = null;
        let candidatePair = null;
        let localCand = null;
        let remoteCand = null;
        let transportSelectedPairId = "";

        report.forEach((r) => {
          if (r.type === "transport" && r.selectedCandidatePairId) {
            transportSelectedPairId = r.selectedCandidatePairId;
          }
          if (r.type === "inbound-rtp" && !r.isRemote && r.kind === "audio") inboundAudio = r;
          if (r.type === "inbound-rtp" && !r.isRemote && r.kind === "video") inboundVideo = r;
          if (r.type === "outbound-rtp" && !r.isRemote && r.kind === "audio") outboundAudio = r;
          if (r.type === "outbound-rtp" && !r.isRemote && r.kind === "video") outboundVideo = r;
        });

        report.forEach((r) => {
          if (r.type === "candidate-pair") {
            const byTransport = transportSelectedPairId && r.id === transportSelectedPairId;
            const byFlag = r.selected || (r.nominated && r.state === "succeeded");
            if (byTransport || byFlag) candidatePair = r;
          }
        });

        if (candidatePair) {
          localCand = report.get(candidatePair.localCandidateId) || null;
          remoteCand = report.get(candidatePair.remoteCandidateId) || null;
        }

        const now = Date.now();
        const prev = callState.prevStats || {};

        const inAudioKbps = inboundAudio
          ? kbps((inboundAudio.bytesReceived || 0) - (prev.inAudioBytes || 0), now - (prev.ts || now))
          : 0;
        const inVideoKbps = inboundVideo
          ? kbps((inboundVideo.bytesReceived || 0) - (prev.inVideoBytes || 0), now - (prev.ts || now))
          : 0;
        const outAudioKbps = outboundAudio
          ? kbps((outboundAudio.bytesSent || 0) - (prev.outAudioBytes || 0), now - (prev.ts || now))
          : 0;
        const outVideoKbps = outboundVideo
          ? kbps((outboundVideo.bytesSent || 0) - (prev.outVideoBytes || 0), now - (prev.ts || now))
          : 0;

        callState.prevStats = {
          ts: now,
          inAudioBytes: inboundAudio?.bytesReceived || prev.inAudioBytes || 0,
          inVideoBytes: inboundVideo?.bytesReceived || prev.inVideoBytes || 0,
          outAudioBytes: outboundAudio?.bytesSent || prev.outAudioBytes || 0,
          outVideoBytes: outboundVideo?.bytesSent || prev.outVideoBytes || 0
        };

        const rttMs = candidatePair?.currentRoundTripTime ? Math.round(candidatePair.currentRoundTripTime * 1000) : 0;
        const jitterMs = inboundAudio?.jitter ? Math.round(inboundAudio.jitter * 1000) : 0;
        const lossIn = inboundAudio ? pct(inboundAudio.packetsLost, inboundAudio.packetsReceived) : 0;
        const pcState = callState?.pc?.connectionState || "-";
        const iceState = callState?.pc?.iceConnectionState || "-";
        const localC = callState?.localCandidateCount || 0;
        const remoteC = callState?.remoteCandidateCount || 0;

        renderStatsMain(
          `pc=${pcState} ice=${iceState} cands(L/R)=${localC}/${remoteC}  rtt=${rttMs}ms  jitter=${jitterMs}ms  loss=${lossIn.toFixed(1)}%  inA=${inAudioKbps.toFixed(1)}kbps  outA=${outAudioKbps.toFixed(1)}kbps  inV=${inVideoKbps.toFixed(1)}kbps  outV=${outVideoKbps.toFixed(1)}kbps`
        );
        if (candidatePair && localCand && remoteCand) {
          renderStatsPair(
            `pair: ${localCand.candidateType || "?"}/${remoteCand.candidateType || "?"}  ${localCand.protocol || "?"}  ${localCand.networkType || ""}  rtt=${rttMs}ms`
          );
        } else {
          renderStatsPair("pair: -");
        }
      } catch {
        renderStatsMain("stats unavailable");
      }
    }

    function startStatsLoop() {
      if (statsTimer) clearInterval(statsTimer);
      updateStatsOnce();
      statsTimer = setInterval(updateStatsOnce, 1000);
    }

    function formatCallDuration(ms) {
      const sec = Math.max(0, Math.floor(ms / 1000));
      const mm = String(Math.floor(sec / 60)).padStart(2, "0");
      const ss = String(sec % 60).padStart(2, "0");
      return `${mm}:${ss}`;
    }

    function closeRtcPc() {
      if (!callState?.pc) return;
      try {
        callState.pc.ontrack = null;
        callState.pc.onicecandidate = null;
        callState.pc.onconnectionstatechange = null;
        callState.pc.oniceconnectionstatechange = null;
        callState.pc.close();
      } catch {}
    }

    function attachAndPlayRemote(remoteStream) {
      if (callRemoteVideoEl) {
        if (callRemoteVideoEl.srcObject !== remoteStream) callRemoteVideoEl.srcObject = remoteStream;
        const p = callRemoteVideoEl.play();
        if (p && typeof p.catch === "function") p.catch(() => {});
      }
      if (remoteAudioEl) {
        if (remoteAudioEl.srcObject !== remoteStream) remoteAudioEl.srcObject = remoteStream;
        const p = remoteAudioEl.play();
        if (p && typeof p.catch === "function") p.catch(() => {});
      }
      armPlaybackUnlock();
    }

    function armPlaybackUnlock() {
      if (playbackUnlockArmed) return;
      playbackUnlockArmed = true;
      const tryResume = () => {
        const s = callState?.remoteStream || remoteAudioEl.srcObject;
        if (s) attachAndPlayRemote(s);
      };
      const once = () => {
        tryResume();
        document.removeEventListener("click", once, true);
        document.removeEventListener("touchend", once, true);
        document.removeEventListener("keydown", once, true);
        playbackUnlockArmed = false;
      };
      document.addEventListener("click", once, true);
      document.addEventListener("touchend", once, true);
      document.addEventListener("keydown", once, true);
    }

    function stopCallStreams() {
      if (callState?.localStream) callState.localStream.getTracks().forEach((t) => t.stop());
      if (callState?.remoteStream) callState.remoteStream.getTracks().forEach((t) => t.stop());
      if (callRemoteVideoEl) callRemoteVideoEl.srcObject = null;
      if (callLocalVideoEl) callLocalVideoEl.srcObject = null;
      remoteAudioEl.srcObject = null;
      playbackUnlockArmed = false;
    }

    async function sendCallAction(peerId, payload) {
      const trusted = await trustApi.trustGet(peerId);
      if (!trusted?.encPublicJwk) return false;
      await sendPrivateAction(peerId, trusted.encPublicJwk, { kind: "call", ...payload });
      return true;
    }

    async function waitForIceGatheringComplete(pc, timeoutMs = 1600) {
      if (!pc || pc.iceGatheringState === "complete") return;
      await new Promise((resolve) => {
        let done = false;
        const finish = () => {
          if (done) return;
          done = true;
          pc.removeEventListener("icegatheringstatechange", onChange);
          clearTimeout(timer);
          resolve();
        };
        const onChange = () => {
          if (pc.iceGatheringState === "complete") finish();
        };
        const timer = setTimeout(finish, timeoutMs);
        pc.addEventListener("icegatheringstatechange", onChange);
      });
    }

    async function flushPendingIce() {
      if (!callState?.pc || !callState.remoteDescriptionSet) return;
      const queue = callState.pendingRemoteCandidates || [];
      callState.pendingRemoteCandidates = [];
      for (const candidate of queue) {
        try {
          await callState.pc.addIceCandidate(new RTCIceCandidate(candidate));
        } catch {}
      }
    }

    async function maybeRestartIce(reason = "reconnecting") {
      if (!callState?.pc) return;
      if (callState.startedAt && callState.reconnectAttempts >= MAX_RECONNECT_ATTEMPTS) {
        await endCurrentCall(getSettings().lang === "ru" ? "Не удалось восстановить связь" : "Reconnect failed", true);
        return;
      }
      if (callState.reconnectAttempts >= MAX_RECONNECT_ATTEMPTS) return;
      callState.reconnectAttempts += 1;
      setStatus(reason);
      if (reconnectTimer) clearTimeout(reconnectTimer);
      reconnectTimer = setTimeout(async () => {
        if (!callState?.pc) return;
        try {
          callState.pc.restartIce();
          if (callState.direction === "outgoing") {
            const offer = await callState.pc.createOffer({ iceRestart: true });
            await callState.pc.setLocalDescription(offer);
            await waitForIceGatheringComplete(callState.pc);
            const finalOffer = callState.pc.localDescription || offer;
            await sendCallAction(callState.peerId, {
              action: "renegotiate_offer",
              callId: callState.callId,
              mode: callState.mode,
              sdp: finalOffer.sdp,
              type: finalOffer.type
            });
          }
        } catch {}
      }, 350);
    }

    function bindPcStateHandlers(pc, callId) {
      pc.oniceconnectionstatechange = () => {
        if (!callState || callState.callId !== callId) return;
        const s = pc.iceConnectionState;
        if (s === "checking") setStatus(t("connecting"));
        if (s === "connected" || s === "completed") markCallConnected();
        if (s === "disconnected") maybeRestartIce(t("reconnecting"));
        if (s === "failed") maybeRestartIce(t("reconnecting"));
      };
      pc.onconnectionstatechange = () => {
        if (!callState || callState.callId !== callId) return;
        const st = pc.connectionState;
        if (st === "connecting") setStatus(t("connecting"));
        if (st === "connected") markCallConnected();
        if (st === "disconnected") maybeRestartIce(t("reconnecting"));
        if (st === "failed") {
          maybeRestartIce(t("reconnecting"));
        }
        if (st === "closed") {
          endCurrentCall(getSettings().lang === "ru" ? "Звонок завершен" : "Call ended", false);
        }
      };
    }

    async function createCallPeerConnection(peerId, callId) {
      await rtcConfigReady;
      const pc = new RTCPeerConnection(rtcConfig);
      try {
        pc.addTransceiver("audio", { direction: "sendrecv" });
        pc.addTransceiver("video", { direction: "sendrecv" });
      } catch {}

      const remoteStream = new MediaStream();
      attachAndPlayRemote(remoteStream);
      pc.ontrack = (event) => {
        if (event.track && !remoteStream.getTracks().some((t) => t.id === event.track.id)) {
          event.track.enabled = true;
          remoteStream.addTrack(event.track);
          event.track.onunmute = () => attachAndPlayRemote(remoteStream);
        }
        if (event.streams && event.streams.length) {
          event.streams.forEach((s) => {
            s.getTracks().forEach((track) => {
              if (!remoteStream.getTracks().some((t) => t.id === track.id)) {
                track.enabled = true;
                remoteStream.addTrack(track);
                track.onunmute = () => attachAndPlayRemote(remoteStream);
              }
            });
          });
        }
        attachAndPlayRemote(remoteStream);
      };
      pc.onicecandidate = async (event) => {
        if (!event.candidate || !callState || callState.callId !== callId) return;
        callState.localCandidateCount = (callState.localCandidateCount || 0) + 1;
        await sendCallAction(peerId, {
          action: "ice",
          callId,
          candidate: event.candidate.toJSON()
        });
      };
      bindPcStateHandlers(pc, callId);
      return { pc, remoteStream };
    }

    async function getCallMediaStream(mode = "audio", frontCamera = true) {
      const wantsVideo = mode === "video";
      const videoPref = wantsVideo ? { facingMode: frontCamera ? "user" : "environment", width: 640, height: 360 } : false;
      const attempts = [
        {
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true
          },
          video: videoPref
        },
        { audio: true, video: videoPref },
        { audio: true, video: wantsVideo ? true : false }
      ];

      let lastError = null;
      for (let i = 0; i < attempts.length; i += 1) {
        try {
          return await navigator.mediaDevices.getUserMedia(attempts[i]);
        } catch (err) {
          lastError = err;
          const name = String(err?.name || "");
          if (name === "NotAllowedError") throw err;
          if (name === "NotFoundError") throw err;
          await delay(220);
        }
      }
      throw lastError || new Error("getUserMedia failed");
    }

    function setHeaderButtonsEnabled(enabled) {
      if (callAudioBtnEl) callAudioBtnEl.disabled = !enabled;
      if (callVideoBtnEl) callVideoBtnEl.disabled = !enabled;
    }

    function scheduleOutgoingTimeout(callId) {
      if (callRingTimer) clearTimeout(callRingTimer);
      callRingTimer = setTimeout(() => {
        if (!callState || callState.callId !== callId) return;
        if (callState.startedAt) return;
        endCurrentCall(getSettings().lang === "ru" ? "Нет ответа (25 сек)" : "No answer (25s)", true);
      }, RING_TIMEOUT_MS);
    }

    function scheduleConnectTimeout(callId) {
      if (callConnectTimer) clearTimeout(callConnectTimer);
      callConnectTimer = setTimeout(() => {
        if (!callState || callState.callId !== callId) return;
        if (callState.startedAt) return;
        maybeRestartIce(t("reconnecting"));
      }, CONNECT_TIMEOUT_MS);
    }

    async function startOutgoingCall(mode = "audio", forcedPeerId = "") {
      if (!getMyIdentity() || !hasWebCrypto) return;
      if (callState) {
        addSystemMessage(getSettings().lang === "ru" ? "[Звонок уже активен]" : "[Call already active]");
        return;
      }
      setRetryButton(null);
      const peerId = normalizeDeviceId(forcedPeerId || getCurrentChatId() || toInputEl?.value || "");
      if (peerId.length !== 16) {
        addSystemMessage(getSettings().lang === "ru" ? "[Сначала откройте чат с контактом]" : "[Open a contact chat first]");
        return;
      }
      const trusted = await trustApi.trustGet(peerId);
      if (!trusted?.encPublicJwk) {
        addSystemMessage(`[Peer key unknown for ${peerId}]`);
        return;
      }

      buzz([20, 30, 20]);
      const callId = createMsgId();
      try {
        const localStream = await getCallMediaStream(mode, true);
        const { pc, remoteStream } = await createCallPeerConnection(peerId, callId);
        localStream.getTracks().forEach((track) => pc.addTrack(track, localStream));
        if (callLocalVideoEl) {
          callLocalVideoEl.srcObject = localStream;
          const p = callLocalVideoEl.play();
          if (p && typeof p.catch === "function") p.catch(() => {});
        }

        callState = {
          callId,
          peerId,
          direction: "outgoing",
          mode,
          pc,
          localStream,
          remoteStream,
          startedAt: 0,
          micEnabled: true,
          videoEnabled: mode === "video",
          speakerEnabled: true,
          frontCamera: true,
          reconnectAttempts: 0,
          pendingRemoteCandidates: [],
          remoteDescriptionSet: false,
          localCandidateCount: 0,
          remoteCandidateCount: 0
        };
        updateCallControlsUi();
        startStatsLoop();
        const trustedMeta = trustedMetaMap.get(peerId) || {};
        const peerName = trustedMeta.displayName || peerId;
        if (callActiveNameEl) callActiveNameEl.textContent = peerName;
        if (callActiveTimeEl) callActiveTimeEl.textContent = "00:00";
        setStatus(t("connecting"));
        setCallScreen("active");

        const offer = await pc.createOffer({ offerToReceiveAudio: true, offerToReceiveVideo: mode === "video" });
        await pc.setLocalDescription(offer);
        await waitForIceGatheringComplete(pc);
        const finalOffer = pc.localDescription || offer;
        await sendCallAction(peerId, {
          action: "offer",
          callId,
          mode,
          sdp: finalOffer.sdp,
          type: finalOffer.type
        });
        scheduleOutgoingTimeout(callId);
        scheduleConnectTimeout(callId);
      } catch (error) {
        addSystemMessage(getSettings().lang === "ru" ? `[Ошибка звонка: ${error?.name || "Error"}]` : `[Call error: ${error?.name || "Error"}]`);
        endCurrentCall(getSettings().lang === "ru" ? "Ошибка инициализации" : "Init failed", false);
      }
    }

    function showIncomingCallUi(offerData) {
      if (!offerData) return;
      buzz([80, 40, 80]);
      setRetryButton(null);
      incomingCallOffer = offerData;
      if (!incomingCallOffer.pendingCandidates) incomingCallOffer.pendingCandidates = [];
      incomingCallOffer.pendingCandidates.push(...pullEarlyIce(offerData.peerId, offerData.callId));
      if (getCurrentChatId() !== offerData.peerId) setActiveChat(offerData.peerId, false, true);
      const trustedMeta = trustedMetaMap.get(offerData.peerId) || {};
      const peerName = trustedMeta.displayName || offerData.peerId;
      if (callIncomingNameEl) callIncomingNameEl.textContent = peerName;
      if (callIncomingModeEl) callIncomingModeEl.textContent = offerData.mode === "video" ? t("videoMode") : t("audioMode");
      if (callIncomingAvatarEl) setAvatarImg(callIncomingAvatarEl, trustedMeta.avatarDataUrl || "", peerName);
      setCallScreen("incoming");
    }

    async function acceptIncomingCall() {
      const offerData = incomingCallOffer;
      if (!offerData || callState) return;
      buzz([20]);
      incomingCallOffer = null;

      try {
        const localStream = await getCallMediaStream(offerData.mode, true);
        const { pc, remoteStream } = await createCallPeerConnection(offerData.peerId, offerData.callId);
        localStream.getTracks().forEach((track) => pc.addTrack(track, localStream));
        if (callLocalVideoEl) {
          callLocalVideoEl.srcObject = localStream;
          const p = callLocalVideoEl.play();
          if (p && typeof p.catch === "function") p.catch(() => {});
        }

        callState = {
          callId: offerData.callId,
          peerId: offerData.peerId,
          direction: "incoming",
          mode: offerData.mode,
          pc,
          localStream,
          remoteStream,
          startedAt: 0,
          micEnabled: true,
          videoEnabled: offerData.mode === "video",
          speakerEnabled: true,
          frontCamera: true,
          reconnectAttempts: 0,
          pendingRemoteCandidates: Array.isArray(offerData.pendingCandidates) ? offerData.pendingCandidates.slice() : [],
          remoteDescriptionSet: false,
          localCandidateCount: 0,
          remoteCandidateCount: Array.isArray(offerData.pendingCandidates) ? offerData.pendingCandidates.length : 0
        };
        updateCallControlsUi();
        startStatsLoop();

        const trustedMeta = trustedMetaMap.get(offerData.peerId) || {};
        const peerName = trustedMeta.displayName || offerData.peerId;
        if (callActiveNameEl) callActiveNameEl.textContent = peerName;
        if (callActiveTimeEl) callActiveTimeEl.textContent = "00:00";
        setStatus(t("connecting"));
        setCallScreen("active");

        await pc.setRemoteDescription(new RTCSessionDescription({ type: offerData.type || "offer", sdp: offerData.sdp }));
        callState.remoteDescriptionSet = true;
        await flushPendingIce();

        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);
        await waitForIceGatheringComplete(pc);
        const finalAnswer = pc.localDescription || answer;
        await sendCallAction(offerData.peerId, {
          action: "answer",
          callId: offerData.callId,
          mode: offerData.mode,
          sdp: finalAnswer.sdp,
          type: finalAnswer.type
        });
        scheduleConnectTimeout(offerData.callId);
      } catch (error) {
        addSystemMessage(getSettings().lang === "ru" ? `[Ошибка ответа на звонок: ${error?.name || "Error"}]` : `[Call answer error: ${error?.name || "Error"}]`);
        endCurrentCall(getSettings().lang === "ru" ? "Не удалось ответить" : "Answer failed", false);
      }
    }

    async function declineIncomingCall() {
      if (!incomingCallOffer) return;
      buzz([20]);
      const payload = incomingCallOffer;
      incomingCallOffer = null;
      setCallScreen("");
      await sendCallAction(payload.peerId, { action: "reject", callId: payload.callId });
    }

    function markCallConnected() {
      if (!callState || callState.startedAt) return;
      callState.startedAt = Date.now();
      callState.reconnectAttempts = 0;
      setStatus(t("inCall"));
      clearCallTimers();
      callDurationTimer = setInterval(() => {
        if (!callState || !callState.startedAt) return;
        if (callActiveTimeEl) callActiveTimeEl.textContent = formatCallDuration(Date.now() - callState.startedAt);
      }, 500);
    }

    async function endCurrentCall(reason, notifyPeer = true) {
      const prev = callState;
      clearCallTimers();
      if (prev && notifyPeer) {
        try {
          await sendCallAction(prev.peerId, { action: "end", callId: prev.callId });
        } catch {}
      }
      closeRtcPc();
      stopCallStreams();
      callState = null;
      incomingCallOffer = null;
      earlyIceByCall.clear();
      const trustedMeta = prev ? trustedMetaMap.get(prev.peerId) || {} : {};
      const name = trustedMeta.displayName || prev?.peerId || peerNameLineEl?.textContent || "Unknown";
      if (prev && prev.peerId && prev.mode) setRetryButton({ peerId: prev.peerId, mode: prev.mode });
      else setRetryButton(null);
      if (callEndedNameEl) callEndedNameEl.textContent = name;
      if (callEndedReasonEl) callEndedReasonEl.textContent = reason || t("callEnded");
      setCallScreen("ended");
    }

    async function applyRemoteCallAction(peerId, action) {
      if (!action || !action.action || !peerId) return;

      if (action.action === "offer" && action.callId && action.sdp) {
        if (callState) {
          await sendCallAction(peerId, { action: "reject", callId: action.callId });
          return;
        }
        showIncomingCallUi({
          callId: action.callId,
          peerId,
          mode: action.mode === "video" ? "video" : "audio",
          sdp: action.sdp,
          type: action.type || "offer",
          pendingCandidates: pullEarlyIce(peerId, action.callId)
        });
        return;
      }

      if (action.action === "ice" && action.candidate) {
        const candidate = action.candidate;
        if (!callState) {
          if (
            incomingCallOffer &&
            incomingCallOffer.callId === action.callId &&
            incomingCallOffer.peerId === peerId
          ) {
            if (!Array.isArray(incomingCallOffer.pendingCandidates)) incomingCallOffer.pendingCandidates = [];
            incomingCallOffer.pendingCandidates.push(candidate);
            return;
          }
          pushEarlyIce(peerId, action.callId, candidate);
          return;
        }
        callState.remoteCandidateCount = (callState.remoteCandidateCount || 0) + 1;
        if (!callState.remoteDescriptionSet) {
          callState.pendingRemoteCandidates.push(candidate);
          return;
        }
        try {
          await callState.pc.addIceCandidate(new RTCIceCandidate(candidate));
        } catch {}
        return;
      }

      if (!callState || callState.callId !== action.callId || callState.peerId !== peerId) return;

      if (action.action === "answer" && action.sdp) {
        await callState.pc.setRemoteDescription(new RTCSessionDescription({ type: action.type || "answer", sdp: action.sdp }));
        callState.remoteDescriptionSet = true;
        await flushPendingIce();
        markCallConnected();
        return;
      }

      if (action.action === "renegotiate_offer" && action.sdp) {
        await callState.pc.setRemoteDescription(new RTCSessionDescription({ type: action.type || "offer", sdp: action.sdp }));
        callState.remoteDescriptionSet = true;
        await flushPendingIce();
        const answer = await callState.pc.createAnswer();
        await callState.pc.setLocalDescription(answer);
        await waitForIceGatheringComplete(callState.pc);
        const finalAnswer = callState.pc.localDescription || answer;
        await sendCallAction(peerId, {
          action: "renegotiate_answer",
          callId: callState.callId,
          mode: callState.mode,
          sdp: finalAnswer.sdp,
          type: finalAnswer.type
        });
        return;
      }

      if (action.action === "renegotiate_answer" && action.sdp) {
        await callState.pc.setRemoteDescription(new RTCSessionDescription({ type: action.type || "answer", sdp: action.sdp }));
        callState.remoteDescriptionSet = true;
        await flushPendingIce();
        return;
      }

      if (action.action === "reject") {
        await endCurrentCall(getSettings().lang === "ru" ? "Контакт отклонил звонок" : "Call declined", false);
        return;
      }

      if (action.action === "end") {
        await endCurrentCall(getSettings().lang === "ru" ? "Контакт завершил звонок" : "Call ended by peer", false);
      }
    }

    async function toggleMic() {
      if (!callState?.localStream) return;
      callState.micEnabled = !callState.micEnabled;
      callState.localStream.getAudioTracks().forEach((t) => {
        t.enabled = callState.micEnabled;
      });
      updateCallControlsUi();
      buzz([10]);
    }

    async function toggleVideo() {
      if (!callState?.localStream) return;
      const currentTracks = callState.localStream.getVideoTracks();
      if (!currentTracks.length) {
        try {
          const newVideo = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: callState.frontCamera ? "user" : "environment", width: 640, height: 360 },
            audio: false
          });
          const track = newVideo.getVideoTracks()[0];
          callState.localStream.addTrack(track);
          const sender = callState.pc.getSenders().find((s) => s.track && s.track.kind === "video");
          if (sender) await sender.replaceTrack(track);
          else callState.pc.addTrack(track, callState.localStream);
          callState.videoEnabled = true;
        } catch {
          addSystemMessage(getSettings().lang === "ru" ? "[Нет доступа к камере]" : "[No camera access]");
        }
      } else {
        callState.videoEnabled = !callState.videoEnabled;
        currentTracks.forEach((t) => {
          t.enabled = callState.videoEnabled;
        });
      }
      updateCallControlsUi();
      buzz([10]);
    }

    async function switchCamera() {
      if (!callState?.localStream) return;
      const oldTrack = callState.localStream.getVideoTracks()[0];
      if (!oldTrack) return;
      callState.frontCamera = !callState.frontCamera;
      try {
        const swapped = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: callState.frontCamera ? "user" : "environment", width: 640, height: 360 },
          audio: false
        });
        const newTrack = swapped.getVideoTracks()[0];
        const sender = callState.pc.getSenders().find((s) => s.track && s.track.kind === "video");
        if (sender) await sender.replaceTrack(newTrack);
        callState.localStream.removeTrack(oldTrack);
        oldTrack.stop();
        callState.localStream.addTrack(newTrack);
        if (callLocalVideoEl) {
          callLocalVideoEl.srcObject = callState.localStream;
          const p = callLocalVideoEl.play();
          if (p && typeof p.catch === "function") p.catch(() => {});
        }
        buzz([10]);
      } catch {
        addSystemMessage(getSettings().lang === "ru" ? "[Не удалось переключить камеру]" : "[Cannot switch camera]");
      }
    }

    function bindUi() {
      if (callAudioBtnEl) callAudioBtnEl.addEventListener("click", () => startOutgoingCall("audio"));
      if (callVideoBtnEl) callVideoBtnEl.addEventListener("click", () => startOutgoingCall("video"));
      if (callAcceptBtnEl) callAcceptBtnEl.addEventListener("click", acceptIncomingCall);
      if (callDeclineBtnEl) callDeclineBtnEl.addEventListener("click", declineIncomingCall);
      if (callEndBtnEl) {
        callEndBtnEl.addEventListener("click", () => {
          buzz([10]);
          endCurrentCall(getSettings().lang === "ru" ? "Звонок завершен" : "Call ended", true);
        });
      }
      if (callToggleMicBtnEl) callToggleMicBtnEl.addEventListener("click", toggleMic);
      if (callToggleVideoBtnEl) callToggleVideoBtnEl.addEventListener("click", toggleVideo);
      if (callSwitchCameraBtnEl) callSwitchCameraBtnEl.addEventListener("click", switchCamera);
      if (callSpeakerBtnEl) {
        callSpeakerBtnEl.addEventListener("click", () => {
          if (!callState) return;
          setSpeaker(!callState.speakerEnabled);
          buzz([10]);
        });
      }
      if (callEndedCloseBtnEl) callEndedCloseBtnEl.addEventListener("click", () => setCallScreen(""));
      if (callRetryBtnEl) {
        callRetryBtnEl.addEventListener("click", () => {
          const target = lastRetryTarget;
          if (!target || !target.peerId || !target.mode) return;
          setCallScreen("");
          startOutgoingCall(target.mode, target.peerId);
        });
      }

      window.addEventListener("pagehide", () => {
        if (!callState) return;
        endCurrentCall(getSettings().lang === "ru" ? "Приложение закрыто" : "App closed", true);
      });
    }

    return {
      bindUi,
      setHeaderButtonsEnabled,
      applyRemoteCallAction,
      endCurrentCall,
      hasActiveCall() {
        return Boolean(callState);
      }
    };
  }

  window.createCallController = createCallController;
})();
