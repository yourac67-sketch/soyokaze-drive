(() => {
      "use strict";

      const chords = [
        "D", "A", "Bm", "G", "D", "A", "G", "Asus4",
        "D", "A", "Bm", "Em", "D", "A", "G", "Asus4",
        "Em", "F#m", "G", "A", "D", "A", "Bm", "G",
        "D", "A", "Em", "A",
        "D", "A", "Bm", "Em", "D", "A", "Em", "Asus4",
        "Em", "F#m", "G", "A", "D", "A", "Bm", "G",
        "D", "A", "Em", "A",
        "Bm", "G", "D", "A", "Bm", "Em", "Em", "Asus4",
        "D", "A", "Bm", "G", "D", "A", "Em", "A",
        "Em", "A", "D", "A", "Em", "A", "Asus4", "Asus4"
      ];

      const $ = (id) => document.getElementById(id);
      const grid = $("chordGrid");
      const audio = $("audio");
      const fileInput = $("audioFile");
      const playButton = $("playBtn");
      const stopButton = $("stopBtn");
      const autoScroll = $("autoScroll");
      const status = $("status");
      const currentTime = $("currentTime");
      const duration = $("duration");
      const bpmInput = $("bpmInput");
      const barLength = $("barLength");
      const seekBar = $("seekBar");

      const DEFAULT_BPM = 112.5;
      let activeMeasure = -1;
      let isReady = false;
      let localObjectUrl = null;
      let frameRequest = 0;
      const cards = [];

      function setStatus(message, state) {
        status.textContent = message;
        status.dataset.state = state || "info";
      }

      function formatTime(value) {
        if (!Number.isFinite(value) || value < 0) return "--:--";
        const totalSeconds = Math.floor(value);
        const minutes = Math.floor(totalSeconds / 60);
        const seconds = totalSeconds % 60;
        return String(minutes).padStart(2, "0") + ":" + String(seconds).padStart(2, "0");
      }

      function getBpm() {
        const value = Number.parseFloat(bpmInput.value);
        if (!Number.isFinite(value) || value < 40 || value > 240) return DEFAULT_BPM;
        return value;
      }

      function getBarSeconds() { return 240 / getBpm(); }
      function updateBarLength() { barLength.textContent = getBarSeconds().toFixed(2); }

      function getMeasureAtTime() {
        const rawIndex = Math.floor(audio.currentTime / getBarSeconds());
        return Math.max(0, Math.min(chords.length - 1, rawIndex));
      }

      function setActiveMeasure(index, shouldScroll) {
        if (index < 0 || index >= cards.length) return;
        const changed = index !== activeMeasure;
        if (changed) {
          if (activeMeasure >= 0 && cards[activeMeasure]) {
            cards[activeMeasure].classList.remove("active");
            cards[activeMeasure].setAttribute("aria-current", "false");
          }
          activeMeasure = index;
          cards[index].classList.add("active");
          cards[index].setAttribute("aria-current", "true");
        }
        if (shouldScroll && changed && autoScroll.checked) {
          cards[index].scrollIntoView({ behavior: "auto", block: "center" });
        }
      }

      function updatePlaybackPosition() {
        currentTime.textContent = formatTime(audio.currentTime);
        if (Number.isFinite(audio.duration) && audio.duration > 0) {
          duration.textContent = formatTime(audio.duration);
          seekBar.disabled = false;
          seekBar.value = String(Math.round((audio.currentTime / audio.duration) * 1000));
          setActiveMeasure(getMeasureAtTime(), true);
        } else {
          duration.textContent = "--:--";
          seekBar.disabled = true;
        }
      }

      function syncPlayButton() {
        playButton.textContent = audio.paused ? "▶ 再生" : "Ⅱ 一時停止";
        playButton.setAttribute("aria-label", audio.paused ? "再生" : "一時停止");
      }

      function stopFrameLoop() {
        if (frameRequest) { cancelAnimationFrame(frameRequest); frameRequest = 0; }
      }

      function frameLoop() {
        updatePlaybackPosition();
        if (!audio.paused && !audio.ended) frameRequest = requestAnimationFrame(frameLoop);
        else frameRequest = 0;
      }

      function startFrameLoop() {
        stopFrameLoop();
        frameRequest = requestAnimationFrame(frameLoop);
      }

      function buildChordCards() {
        const fragment = document.createDocumentFragment();
        chords.forEach((chord, index) => {
          const button = document.createElement("button");
          const number = document.createElement("span");
          const name = document.createElement("span");
          button.type = "button";
          button.className = "measure";
          button.setAttribute("aria-label", "小節 " + (index + 1) + "、コード " + chord);
          button.setAttribute("aria-current", "false");
          number.className = "num";
          number.textContent = "小節 " + (index + 1);
          name.className = "chord";
          name.textContent = chord;
          button.append(number, name);
          button.addEventListener("click", () => {
            setActiveMeasure(index, true);
            if (!isReady || !Number.isFinite(audio.duration) || audio.duration <= 0) {
              setStatus("音源を読み込んでから小節ジャンプを使ってね。", "info");
              return;
            }
            const targetTime = index * getBarSeconds();
            audio.currentTime = Math.min(targetTime, Math.max(0, audio.duration - 0.01));
            updatePlaybackPosition();
          });
          cards.push(button);
          fragment.appendChild(button);
        });
        grid.appendChild(fragment);
      }

      function loadLocalFile(selectedFile) {
        if (!selectedFile) return;
        audio.pause();
        stopFrameLoop();
        if (localObjectUrl) {
          URL.revokeObjectURL(localObjectUrl);
          localObjectUrl = null;
        }
        localObjectUrl = URL.createObjectURL(selectedFile);
        audio.src = localObjectUrl;
        audio.load();
        isReady = false;
        playButton.disabled = true;
        stopButton.disabled = true;
        seekBar.disabled = true;
        setStatus("読み込み中：" + selectedFile.name, "info");
      }

      fileInput.addEventListener("change", () => {
        const selectedFile = fileInput.files && fileInput.files[0];
        if (selectedFile) loadLocalFile(selectedFile);
      });

      audio.addEventListener("loadedmetadata", () => {
        isReady = true;
        playButton.disabled = false;
        stopButton.disabled = false;
        audio.currentTime = 0;
        setActiveMeasure(0, false);
        updatePlaybackPosition();
        setStatus("音源を読み込んだよ。再生してコード進行を確認しよう！", "info");
      });

      audio.addEventListener("canplay", () => {
        if (isReady) setStatus("再生できる状態だよ。", "info");
      });

      audio.addEventListener("error", () => {
        isReady = false;
        playButton.disabled = true;
        stopButton.disabled = true;
        seekBar.disabled = true;
        const errorCode = audio.error ? audio.error.code : 0;
        let detail = "音源を読み込めなかったよ。";
        if (errorCode === 3) detail += " 音声データをデコードできないみたい。";
        if (errorCode === 4) detail += " この形式に対応していないか、ファイルが見つからないみたい。";
        setStatus(detail + " 下の音源選択から別のファイルを試してね。", "error");
      });

      bpmInput.addEventListener("input", () => {
        updateBarLength();
        if (isReady) updatePlaybackPosition();
      });

      bpmInput.addEventListener("change", () => {
        let value = Number.parseFloat(bpmInput.value);
        if (!Number.isFinite(value)) value = DEFAULT_BPM;
        value = Math.max(40, Math.min(240, value));
        bpmInput.value = String(value);
        updateBarLength();
        if (isReady) updatePlaybackPosition();
      });

      seekBar.addEventListener("input", () => {
        if (!isReady || !Number.isFinite(audio.duration) || audio.duration <= 0) return;
        audio.currentTime = (Number(seekBar.value) / 1000) * audio.duration;
        updatePlaybackPosition();
      });

      playButton.addEventListener("click", async () => {
        if (!isReady) {
          setStatus("音源を読み込み中だよ。読み込みが終わってから再生してね。", "info");
          return;
        }
        if (audio.paused) {
          if (audio.ended) audio.currentTime = 0;
          try { await audio.play(); }
          catch (error) { setStatus("再生できなかったよ。音源を選び直すか、ブラウザの音量設定を確認してね。", "error"); }
        } else {
          audio.pause();
        }
      });

      stopButton.addEventListener("click", () => {
        if (!isReady) return;
        audio.pause();
        audio.currentTime = 0;
        setActiveMeasure(0, true);
        updatePlaybackPosition();
        setStatus("停止したよ。", "info");
      });

      audio.addEventListener("play", () => { syncPlayButton(); startFrameLoop(); });
      audio.addEventListener("pause", () => { syncPlayButton(); stopFrameLoop(); updatePlaybackPosition(); });
      audio.addEventListener("ended", () => {
        stopFrameLoop();
        syncPlayButton();
        setActiveMeasure(chords.length - 1, true);
        updatePlaybackPosition();
        setStatus("再生が終わったよ。もう一度再生できるよ。", "info");
      });
      audio.addEventListener("timeupdate", updatePlaybackPosition);
      audio.addEventListener("durationchange", updatePlaybackPosition);
      audio.addEventListener("seeking", updatePlaybackPosition);
      audio.addEventListener("seeked", updatePlaybackPosition);

      window.addEventListener("pagehide", () => {
        stopFrameLoop();
        if (localObjectUrl) URL.revokeObjectURL(localObjectUrl);
      });

      buildChordCards();
      updateBarLength();
      syncPlayButton();
      audio.load();
    })();
