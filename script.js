const roomPanel = document.querySelector(".lofi-room-panel");
const weatherEffects = document.querySelector("#weather-effects");
const chimneySmoke = document.querySelector("#chimney-smoke");

document.querySelectorAll("[data-sound-button]").forEach((button) => {
  const audioId = button.getAttribute("aria-controls");
  const audio = audioId ? document.getElementById(audioId) : null;

  if (!audio || typeof audio.play !== "function") {
    console.error(
      `Sound button "${button.textContent.trim()}" has no matching audio element.`,
    );
    button.disabled = true;
    return;
  }

  const label = button.dataset.soundLabel || button.textContent.trim();
  const setSoundState = (isPlaying) => {
    button.setAttribute("aria-pressed", String(isPlaying));
    button.setAttribute(
      "aria-label",
      `${isPlaying ? "Pause" : "Play"} ${label.toLowerCase()} sound`,
    );
    const radioIcon = button.querySelector(".futuristic-radio-icon");
    if (radioIcon) {
      radioIcon.textContent = isPlaying ? "Ⅱ" : "▶";
    } else {
      button.textContent = isPlaying ? `Pause ${label}` : label;
    }
    if (isPlaying) {
      document
        .querySelectorAll(".lofi-weather-panel .lofi-sound-button")
        .forEach((soundButton) => soundButton.classList.remove("is-selected"));
      button.classList.add("is-selected");
    } else {
      button.classList.remove("is-selected");
    }
  };

  button.addEventListener("click", async () => {
    if (button.dataset.weatherPage) {
      const destination = new URL(button.dataset.weatherPage, window.location.href);
      if (button.dataset.weatherPage === "./futuristic.html") {
        destination.searchParams.set("speakGreeting", "1");
      }
      window.location.href = destination.href;
      return;
    }

    if (roomPanel) {
      roomPanel.style.backgroundImage = button.dataset.weatherImage
        ? `url("${button.dataset.weatherImage}")`
        : "";
    }
    if (weatherEffects) {
      const effect = button.dataset.weatherEffect;
      weatherEffects.hidden = !effect;
      weatherEffects.classList.toggle("is-rain", effect === "rain");
      weatherEffects.classList.toggle(
        "is-thunderstorm",
        effect === "thunderstorm",
      );
      weatherEffects.classList.toggle("is-snow", effect === "snow");
      weatherEffects.classList.toggle("is-cloudy", effect === "cloudy");
    }
    if (chimneySmoke) {
      chimneySmoke.hidden = button.dataset.weatherEffect !== "cloudy";
    }

    if (!audio.paused) {
      audio.pause();
      return;
    }

    try {
      document
        .querySelectorAll(".lofi-sound-control audio")
        .forEach((otherAudio) => {
          if (otherAudio !== audio) {
            otherAudio.pause();
          }
        });
      await audio.play();
    } catch (error) {
      console.error(`Could not play the ${label.toLowerCase()} sound.`, error);
    }
  });

  audio.addEventListener("playing", () => setSoundState(true));
  audio.addEventListener("pause", () => setSoundState(false));
});

const assistantCopy = document.querySelector(".futuristic-assistant-copy");
const jarvisChatForm = document.querySelector("#jarvis-chat-form");
const jarvisChatInput = document.querySelector("#jarvis-chat-input");
const jarvisChatLog = document.querySelector("#jarvis-chat-log");
const jarvisRadar = document.querySelector(".futuristic-radar");
const jarvisRadarAudio = document.querySelector("#jarvis-radar-audio");
const closeJarvisButton = document.querySelector("#close-jarvis");
const jarvisPanel = document.querySelector(".futuristic-assistant-panel");
const openJarvisButton = document.querySelector("#open-jarvis");
let jarvisSpeechTimeoutId;

const greetingUrl = new URL(window.location.href);
if (
  document.body.classList.contains("futuristic-page") &&
  greetingUrl.searchParams.get("speakGreeting") === "1"
) {
  greetingUrl.searchParams.delete("speakGreeting");
  window.history.replaceState(null, "", greetingUrl);

  const greetingText = Array.from(
    assistantCopy?.querySelectorAll(":scope > p") ?? [],
    (paragraph) => paragraph.textContent.replace(/\s+/g, " ").trim(),
  ).join(" ");
  if (greetingText && "speechSynthesis" in window) {
    const spokenGreeting = new SpeechSynthesisUtterance(greetingText);
    spokenGreeting.onstart = () => jarvisRadar?.classList.add("is-speaking");
    spokenGreeting.onend = () => jarvisRadar?.classList.remove("is-speaking");
    spokenGreeting.onerror = () => jarvisRadar?.classList.remove("is-speaking");
    window.speechSynthesis.cancel();
    window.speechSynthesis.speak(spokenGreeting);
  }
}

closeJarvisButton?.addEventListener("click", () => {
  window.clearTimeout(jarvisSpeechTimeoutId);
  if ("speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
  jarvisRadarAudio?.pause();
  jarvisRadar?.classList.remove("is-speaking");
  jarvisPanel?.setAttribute("hidden", "");
  if (openJarvisButton) openJarvisButton.hidden = false;
});

openJarvisButton?.addEventListener("click", () => {
  jarvisPanel?.removeAttribute("hidden");
  openJarvisButton.hidden = true;
});

const playJarvisRadarSound = () => {
  if (!jarvisRadarAudio) return;
  jarvisRadar?.classList.add("is-speaking");
  jarvisRadarAudio.currentTime = 0;
  jarvisRadarAudio.play().catch((error) => {
    jarvisRadar?.classList.remove("is-speaking");
    console.error("Could not play the Zephyr radar sound.", error);
  });
};

if (jarvisRadarAudio) {
  jarvisRadarAudio.addEventListener("ended", () => {
    jarvisRadar?.classList.remove("is-speaking");
  });
}

jarvisRadar?.addEventListener("click", playJarvisRadarSound);

if (jarvisChatForm && jarvisChatInput && jarvisChatLog) {
  const addChatMessage = (speaker, message) => {
    const row = document.createElement("p");
    const name = document.createElement("strong");
    name.textContent = `${speaker}:`;
    row.append(name, ` ${message}`);
    jarvisChatLog.append(row);
    jarvisChatLog.scrollTop = jarvisChatLog.scrollHeight;
  };

  const getJarvisResponse = (message) => {
    const lowerMessage = message.toLowerCase();
    if (lowerMessage.includes("timer") || lowerMessage.includes("focus")) {
      return "A 25-minute focus mission is ready. Start it, silence distractions, and work on one task.";
    }
    if (lowerMessage.includes("break")) {
      return "Take a short break. Step away for five minutes, stretch, hydrate, and return refreshed.";
    }
    if (lowerMessage.includes("plan") || lowerMessage.includes("study")) {
      return "Start with the smallest task. Choose one goal, set 25 minutes, complete it, then repeat.";
    }
    if (lowerMessage.includes("hello") || lowerMessage.includes("hi")) {
      return "Hello. I am Zephyr, standing by to help you focus.";
    }
    return "I can help you plan a study session, start a timer, or take a focused break.";
  };

  jarvisChatForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const message = jarvisChatInput.value.trim();
    if (!message) return;

    addChatMessage("You", message);
    jarvisChatInput.value = "";
    playJarvisRadarSound();

    const response = getJarvisResponse(message);
    jarvisSpeechTimeoutId = window.setTimeout(() => {
      if ("speechSynthesis" in window) {
        const spokenResponse = new SpeechSynthesisUtterance(response);
        spokenResponse.onend = () => jarvisRadar?.classList.remove("is-speaking");
        spokenResponse.onerror = () => jarvisRadar?.classList.remove("is-speaking");
        window.speechSynthesis.cancel();
        window.speechSynthesis.speak(spokenResponse);
      } else {
        window.setTimeout(
          () => jarvisRadar?.classList.remove("is-speaking"),
          3200,
        );
      }
    }, 350);
  });
}

const missionTaskButtons = Array.from(
  document.querySelectorAll(".futuristic-daily-task"),
);

if (missionTaskButtons.length === 3) {
  const missionPool = [
    "Take a cold shower",
    "Read a long article slowly",
    "Use flashcards to memorize and recall information",
    "Listen to random podcasts",
    "Play a counting game",
    "Describe an object and write",
    "Complete crossword puzzles or sudoku",
    "Read theories that force you to think hard",
  ];
  const shuffled = [...missionPool].sort(() => Math.random() - 0.5);
  const missions = shuffled.slice(0, 3);
  const missionKeyboardAudio = document.querySelector(
    "#mission-keyboard-audio",
  );
  let finishedTypingTasks = 0;

  let typewriterContext;
  const playTypewriterKey = () => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    try {
      typewriterContext ||= new (
        window.AudioContext || window.webkitAudioContext
      )();
      if (typewriterContext.state === "suspended") {
        typewriterContext.resume();
      }
      const oscillator = typewriterContext.createOscillator();
      const gain = typewriterContext.createGain();
      oscillator.type = "triangle";
      oscillator.frequency.value = 720 + Math.random() * 260;
      gain.gain.setValueAtTime(0.018, typewriterContext.currentTime);
      gain.gain.exponentialRampToValueAtTime(
        0.001,
        typewriterContext.currentTime + 0.018,
      );
      oscillator.connect(gain);
      gain.connect(typewriterContext.destination);
      oscillator.start();
      oscillator.stop(typewriterContext.currentTime + 0.018);

      const noiseLength = Math.floor(typewriterContext.sampleRate * 0.012);
      const noiseBuffer = typewriterContext.createBuffer(
        1,
        noiseLength,
        typewriterContext.sampleRate,
      );
      const noiseData = noiseBuffer.getChannelData(0);
      for (let index = 0; index < noiseLength; index += 1) {
        noiseData[index] = (Math.random() * 2 - 1) * (1 - index / noiseLength);
      }
      const noise = typewriterContext.createBufferSource();
      const noiseGain = typewriterContext.createGain();
      noise.buffer = noiseBuffer;
      noiseGain.gain.setValueAtTime(0.009, typewriterContext.currentTime);
      noiseGain.gain.exponentialRampToValueAtTime(
        0.001,
        typewriterContext.currentTime + 0.012,
      );
      noise.connect(noiseGain);
      noiseGain.connect(typewriterContext.destination);
      noise.start();
    } catch (error) {
      console.error("Could not play the typewriter sound.", error);
    }
  };

  const typeTask = (button, text, delay) => {
    const textElement = button.querySelector("[data-task-text]");
    if (!textElement) return;

    textElement.textContent = "";
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      textElement.textContent = text;
      return;
    }
    window.setTimeout(() => {
      if (missionKeyboardAudio) {
        missionKeyboardAudio.currentTime = 0;
        missionKeyboardAudio.play().catch(() => {
          playTypewriterKey();
        });
      }
      let characterIndex = 0;
      const typing = window.setInterval(() => {
        textElement.textContent += text.charAt(characterIndex);
        if (!missionKeyboardAudio || missionKeyboardAudio.paused) {
          if (characterIndex % 2 === 0) playTypewriterKey();
        }
        characterIndex += 1;
        if (characterIndex >= text.length) {
          window.clearInterval(typing);
          textElement.classList.remove("is-typewriting");
          finishedTypingTasks += 1;
          if (finishedTypingTasks === missionTaskButtons.length) {
            missionKeyboardAudio?.pause();
          }
        }
      }, 38);
      textElement.classList.add("is-typewriting");
    }, delay);
  };

  missionTaskButtons.forEach((button, index) => {
    button.setAttribute("aria-pressed", "false");
    const status = button.querySelector(".futuristic-task-status");
    if (status) status.textContent = "○";
    typeTask(button, missions[index], 180 + index * 420);

    button.addEventListener("click", () => {
      const isCompleted = button.getAttribute("aria-pressed") !== "true";
      button.setAttribute("aria-pressed", String(isCompleted));
      if (status) status.textContent = isCompleted ? "✓" : "○";
    });
  });
}

const futuristicTimerDisplay = document.querySelector(
  ".futuristic-mission-panel #timer",
);
const futuristicStartButton = document.querySelector(
  ".futuristic-mission-panel #startButton",
);
const futuristicResetButton = document.querySelector(
  ".futuristic-mission-panel #resetButton",
);

if (futuristicTimerDisplay && futuristicStartButton && futuristicResetButton) {
  const focusDurationSeconds = 60 * 60;
  let secondsRemaining = focusDurationSeconds;
  let intervalId;
  let deadline;

  const renderFuturisticTime = () => {
    const minutes = Math.floor(secondsRemaining / 60);
    const seconds = secondsRemaining % 60;
    futuristicTimerDisplay.textContent =
      `${String(minutes).padStart(2, "0")}:${String(seconds).padStart(2, "0")}`;
  };

  const stopFuturisticTimer = () => {
    window.clearInterval(intervalId);
    intervalId = undefined;
    deadline = undefined;
  };

  const tickFuturisticTimer = () => {
    secondsRemaining = Math.max(
      0,
      Math.ceil((deadline - Date.now()) / 1000),
    );
    renderFuturisticTime();

    if (secondsRemaining === 0) {
      stopFuturisticTimer();
      futuristicStartButton.textContent = "Start again";
    }
  };

  futuristicStartButton.addEventListener("click", () => {
    if (intervalId !== undefined) {
      stopFuturisticTimer();
      renderFuturisticTime();
      futuristicStartButton.textContent = "Resume";
      return;
    }

    if (secondsRemaining === 0) {
      secondsRemaining = focusDurationSeconds;
    }

    deadline = Date.now() + secondsRemaining * 1000;
    intervalId = window.setInterval(tickFuturisticTimer, 250);
    futuristicStartButton.textContent = "Pause";
    tickFuturisticTimer();
  });

  futuristicResetButton.addEventListener("click", () => {
    stopFuturisticTimer();
    secondsRemaining = focusDurationSeconds;
    renderFuturisticTime();
    futuristicStartButton.textContent = "Start focusing";
  });

  renderFuturisticTime();
}

const timerDisplay = document.querySelector("#timer");
const startButton = document.querySelector("#startButton");
const resetButton = document.querySelector("#resetButton");
const timerStatus = document.querySelector("#timer-status");
const timerModeButtons = Array.from(
  document.querySelectorAll("[data-timer-mode][data-duration]"),
);

if (
  timerDisplay &&
  startButton &&
  resetButton &&
  timerStatus &&
  timerModeButtons.length > 0
) {
  const modes = timerModeButtons.map((button) => ({
    button,
    name: button.dataset.timerMode,
    label: button.textContent.trim(),
    durationSeconds: Number(button.dataset.duration) * 60,
  }));
  let activeMode = modes[0];
  let secondsRemaining = activeMode.durationSeconds;
  const totalSessions = 4;
  let currentSession = 1;
  let intervalId;
  let deadline;

  const sessionStatus = (message) =>
    `Session ${currentSession} of ${totalSessions}. ${message}`;

  const renderTime = () => {
    const minutes = Math.floor(secondsRemaining / 60);
    const seconds = secondsRemaining % 60;
    timerDisplay.textContent = `${String(minutes).padStart(2, "0")}:${String(
      seconds,
    ).padStart(2, "0")}`;
  };

  const stopTimer = () => {
    window.clearInterval(intervalId);
    intervalId = undefined;
    deadline = undefined;
  };

  const tick = () => {
    secondsRemaining = Math.max(0, Math.ceil((deadline - Date.now()) / 1000));
    renderTime();

    if (secondsRemaining === 0) {
      stopTimer();
      startButton.textContent = "Play again";
      if (activeMode.name === "pomodoro") {
        const completedSession = currentSession;
        currentSession =
          currentSession === totalSessions ? 1 : currentSession + 1;
        timerStatus.textContent =
          completedSession === totalSessions
            ? `Session ${completedSession} of ${totalSessions} complete. New cycle: Session ${currentSession} of ${totalSessions}.`
            : `Session ${completedSession} complete. Session ${currentSession} of ${totalSessions} next.`;
      } else {
        timerStatus.textContent = `${activeMode.label} complete. Session ${currentSession} of ${totalSessions} next.`;
      }
    }
  };

  timerModeButtons.forEach((button) => {
    button.addEventListener("click", () => {
      activeMode = modes.find((mode) => mode.button === button);
      stopTimer();
      secondsRemaining = activeMode.durationSeconds;
      timerDisplay.closest(".lofi-pomodoro-timer").querySelector("h2").textContent =
        activeMode.label;
      timerModeButtons.forEach((modeButton) => {
        modeButton.setAttribute(
          "aria-pressed",
          String(modeButton === button),
        );
      });
      startButton.textContent = "Play";
      timerStatus.textContent = sessionStatus(`${activeMode.label} selected.`);
      renderTime();
    });
  });

  startButton.addEventListener("click", () => {
    if (intervalId !== undefined) {
      secondsRemaining = Math.max(
        0,
        Math.ceil((deadline - Date.now()) / 1000),
      );
      stopTimer();
      renderTime();
      startButton.textContent = "Play";
      timerStatus.textContent = "Session paused.";
      return;
    }

    if (secondsRemaining === 0) {
      secondsRemaining = activeMode.durationSeconds;
    }

    deadline = Date.now() + secondsRemaining * 1000;
    intervalId = window.setInterval(tick, 250);
    startButton.textContent = "Pause";
    timerStatus.textContent = sessionStatus(
      `${activeMode.label} in progress.`,
    );
    tick();
  });

  resetButton.addEventListener("click", () => {
    stopTimer();
    secondsRemaining = activeMode.durationSeconds;
    renderTime();
    startButton.textContent = "Play";
    timerStatus.textContent = sessionStatus(`${activeMode.label} reset.`);
  });

  renderTime();
}

const greetingPeriod = document.querySelector("#time-greeting-period");
const recipientInput = document.querySelector("#recipient-name");
const recipientDisplay = document.querySelector("#recipient-display");
const recipientEntry = document.querySelector("#recipient-entry");

if (greetingPeriod && recipientInput && recipientDisplay && recipientEntry) {
  recipientInput.value = "";

  const updateGreeting = () => {
    const hour = new Date().getHours();
    greetingPeriod.textContent =
      hour >= 5 && hour < 12
        ? "Good morning"
        : hour >= 12 && hour < 21
          ? "Good evening"
          : "Good night";
    recipientDisplay.textContent = recipientInput.value.trim() || "friend";
  };

  recipientInput.addEventListener("input", updateGreeting);
  recipientInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter" && recipientInput.value.trim()) {
      event.preventDefault();
      updateGreeting();
      recipientEntry.hidden = true;
    }
  });
  recipientInput.addEventListener("change", () => {
    if (recipientInput.value.trim()) {
      updateGreeting();
      recipientEntry.hidden = true;
    }
  });
  window.setInterval(updateGreeting, 60_000);
  updateGreeting();
}

const quietModeButton = document.querySelector("#quiet-mode");
const quietScreen = document.querySelector("#quiet-screen");
const quietModeAudio = document.querySelector("#quiet-mode-audio");
const spotifyFrame = document.querySelector("#lofi-embed iframe");
const spotifySource = spotifyFrame?.src;
const lofiPlayer = spotifyFrame?.closest(".lofi-player");

if (quietModeButton && roomPanel && quietScreen) {
  quietModeButton.addEventListener("click", () => {
    const isQuiet = quietModeButton.getAttribute("aria-pressed") !== "true";
    quietModeButton.setAttribute("aria-pressed", String(isQuiet));
    quietModeButton.textContent = isQuiet ? "Wake up" : "Quiet mode";
    roomPanel.classList.toggle("is-quiet", isQuiet);
    quietScreen.hidden = !isQuiet;

    if (isQuiet) {
      document
        .querySelectorAll(".lofi-sound-control audio")
        .forEach((audio) => audio.pause());
      if (quietModeAudio) {
        quietModeAudio.currentTime = 0;
        quietModeAudio
          .play()
          .catch((error) =>
            console.error("Could not play the quiet-mode night sound.", error),
          );
      }
      if (spotifyFrame) {
        spotifyFrame.src = "about:blank";
      }
    } else if (spotifyFrame && spotifySource && !lofiPlayer?.hidden) {
      spotifyFrame.src = spotifySource;
    }

    if (!isQuiet && quietModeAudio) {
      quietModeAudio.pause();
      quietModeAudio.currentTime = 0;
    }
  });
}

const systemMessage = document.querySelector("#system-message");

if (systemMessage) {
  const errorText = document.querySelector("#system-message-error");
  const descriptionText = document.querySelector(
    "#system-message-description",
  );
  const promptText = document.querySelector("#system-message-prompt");
  const continueButton = document.querySelector("#continue-message");
  const dismissButton = document.querySelector("#dismiss-message");
  const messageTitle = document.querySelector("#system-message-title");
  const errorCopy = document.querySelector("#system-error-copy");
  const helpCopy = document.querySelector("#room-help-copy");
  const howItWorksLink = document.querySelector("#how-it-works");
  const goodbyeMessage = document.querySelector("#system-message-goodbye");
  let goodbyeTimeoutId;
  let retroAudioContext;
  const messages = [
    {
      error: "ERROR 004: PERFECTION NOT FOUND",
      description: "You do not have to do it all. One small step is enough.",
      prompt: "Continue with what you have?",
    },
    {
      error: "ERROR 418: TEA BREAK REQUIRED",
      description: "A pause can be part of making progress.",
      prompt: "Ready to continue when you are?",
    },
    {
      error: "ERROR 503: ENERGY TEMPORARILY LOW",
      description: "Rest is allowed. Your to-do list can wait a moment.",
      prompt: "Try one small step when you're ready?",
    },
    {
      error: "ERROR 404: MOTIVATION NOT FOUND",
      description: "You can begin before you feel completely ready.",
      prompt: "Shall we try gently?",
    },
    {
      error: "ERROR 200: PROGRESS DETECTED",
      description: "Small steps still count. Keep your own pace.",
      prompt: "Keep going?",
    },
    {
      error: "ERROR 301: PERFECTION REDIRECTED",
      description: "Done is allowed to be good enough.",
      prompt: "Continue without the extra pressure?",
    },
    {
      error: "ERROR 408: MOMENTUM TIMED OUT",
      description: "Pause for a moment, then begin again.",
      prompt: "Ready to try one small step?",
    },
    {
      error: "ERROR 429: TOO MANY THOUGHTS AT ONCE",
      description: "Choose just one thing for now.",
      prompt: "What can wait until later?",
    },
    {
      error: "ERROR 202: BREAK IN PROGRESS",
      description: "Rest is part of the plan.",
      prompt: "Take a breath before your next step?",
    },
    {
      error: "ERROR 206: SMALL PROGRESS DETECTED",
      description: "Little by little is still forward.",
      prompt: "Keep it easy?",
    },
    {
      error: "ERROR 451: REST PERMISSION GRANTED",
      description: "You don't have to earn a pause.",
      prompt: "Would a short break help?",
    },
    {
      error: "ERROR 302: DISTRACTION REDIRECTED",
      description: "Bring your attention back gently.",
      prompt: "Focus for just five minutes?",
    },
  ];
  let currentMessageIndex = -1;

  const playRetroSound = async (soundType) => {
    const AudioContextConstructor =
      window.AudioContext || window.webkitAudioContext;
    if (!AudioContextConstructor) {
      console.error("Web Audio is not supported; interface sound was skipped.");
      return;
    }

    try {
      if (!retroAudioContext) {
        retroAudioContext = new AudioContextConstructor();
      }
      await retroAudioContext.resume();

      const notes =
        soundType === "goodbye"
          ? [
              { frequency: 880, delay: 0, duration: 0.1 },
              { frequency: 659.25, delay: 0.11, duration: 0.13 },
              { frequency: 523.25, delay: 0.25, duration: 0.18 },
            ]
          : [
              { frequency: 659.25, delay: 0, duration: 0.09 },
              { frequency: 987.77, delay: 0.1, duration: 0.12 },
            ];
      const startTime = retroAudioContext.currentTime;

      notes.forEach(({ frequency, delay, duration }) => {
        const oscillator = retroAudioContext.createOscillator();
        const volume = retroAudioContext.createGain();
        const noteStart = startTime + delay;
        const noteEnd = noteStart + duration;

        oscillator.type = "square";
        oscillator.frequency.setValueAtTime(frequency, noteStart);
        volume.gain.setValueAtTime(0.0001, noteStart);
        volume.gain.exponentialRampToValueAtTime(0.035, noteStart + 0.01);
        volume.gain.exponentialRampToValueAtTime(0.0001, noteEnd);
        oscillator.connect(volume);
        volume.connect(retroAudioContext.destination);
        oscillator.start(noteStart);
        oscillator.stop(noteEnd + 0.01);
      });
    } catch (error) {
      console.error("Could not play the retro interface sound.", error);
    }
  };

  const showRandomMessage = () => {
    systemMessage.hidden = false;
    goodbyeMessage.hidden = true;
    messageTitle.textContent = "System message";
    errorCopy.hidden = false;
    helpCopy.hidden = true;
    let messageIndex = Math.floor(Math.random() * messages.length);
    if (messages.length > 1 && messageIndex === currentMessageIndex) {
      messageIndex =
        (messageIndex +
          1 +
          Math.floor(Math.random() * (messages.length - 1))) %
        messages.length;
    }

    currentMessageIndex = messageIndex;
    const message = messages[messageIndex];
    errorText.textContent = message.error;
    descriptionText.textContent = message.description;
    promptText.textContent = message.prompt;
  };

  const closeMessage = () => {
    void playRetroSound("goodbye");
    systemMessage.hidden = true;
    goodbyeMessage.hidden = false;
    window.clearTimeout(goodbyeTimeoutId);
    goodbyeTimeoutId = window.setTimeout(() => {
      goodbyeMessage.hidden = true;
    }, 2200);
  };

  howItWorksLink.addEventListener("click", (event) => {
    event.preventDefault();
    window.clearTimeout(goodbyeTimeoutId);
    goodbyeMessage.hidden = true;
    systemMessage.hidden = false;
    messageTitle.textContent = "How it works";
    errorCopy.hidden = true;
    helpCopy.hidden = false;
  });

  continueButton.addEventListener("click", () => {
    void playRetroSound("continue");
    showRandomMessage();
  });
  dismissButton.addEventListener("click", closeMessage);
  showRandomMessage();
}
