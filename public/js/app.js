/* ═══════════════════════════════════════════════════════
   GHL Prompt Builder V2 — Frontend Logic
   ═══════════════════════════════════════════════════════ */

document.addEventListener("DOMContentLoaded", () => {
  const form = document.getElementById("promptForm");
  const textarea = document.getElementById("businessDescription");
  const micBtn = document.getElementById("micBtn");
  const micLabel = micBtn.querySelector(".mic-label");
  const submitBtn = document.getElementById("submitBtn");
  const progressSection = document.getElementById("progressSection");
  const progressSteps = document.getElementById("progressSteps");
  const progressBar = document.getElementById("progressBar");
  const progressMessage = document.getElementById("progressMessage");
  const resultSection = document.getElementById("resultSection");
  const promptOutput = document.getElementById("promptOutput");
  const charCount = document.getElementById("charCount");
  const charWarning = document.getElementById("charWarning");
  const copyBtn = document.getElementById("copyBtn");
  const downloadBtn = document.getElementById("downloadBtn");
  const newPromptBtn = document.getElementById("newPromptBtn");
  const customStyleWrapper = document.getElementById("customStyleWrapper");
  const customStyleInput = document.getElementById("customStyle");

  // ─── Checklist Elements ────────────────────────────────
  const checkName = document.getElementById("check-name");
  const checkContact = document.getElementById("check-contact");
  const checkServices = document.getElementById("check-services");
  const checkFaq = document.getElementById("check-faq");

  // ─── Speech Recognition ────────────────────────────────
  let recognition = null;
  let isRecording = false;

  if ("webkitSpeechRecognition" in window || "SpeechRecognition" in window) {
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";

    let finalTranscript = "";

    recognition.onresult = (event) => {
      let interim = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += transcript + " ";
        } else {
          interim += transcript;
        }
      }
      // Append final transcript to textarea
      if (finalTranscript) {
        const existingText = textarea.value;
        const needsSpace = existingText && !existingText.endsWith(" ") && !existingText.endsWith("\n");
        textarea.value = existingText + (needsSpace ? " " : "") + finalTranscript;
        finalTranscript = "";
        updateChecklist();
      }
    };

    recognition.onerror = (event) => {
      console.error("Speech recognition error:", event.error);
      stopRecording();
    };

    recognition.onend = () => {
      if (isRecording) {
        // Auto-restart if still in recording mode
        try { recognition.start(); } catch (e) { stopRecording(); }
      }
    };
  } else {
    // No speech recognition support — hide mic button
    micBtn.style.display = "none";
  }

  micBtn.addEventListener("click", () => {
    if (!recognition) return;
    if (isRecording) {
      stopRecording();
    } else {
      startRecording();
    }
  });

  function startRecording() {
    isRecording = true;
    micBtn.classList.add("recording");
    micLabel.textContent = "Listening...";
    try {
      recognition.start();
    } catch (e) {
      // Already started
    }
  }

  function stopRecording() {
    isRecording = false;
    micBtn.classList.remove("recording");
    micLabel.textContent = "Use Mic";
    try {
      recognition.stop();
    } catch (e) {
      // Already stopped
    }
  }

  // ─── Real-time Checklist Detection ─────────────────────
  textarea.addEventListener("input", updateChecklist);

  function updateChecklist() {
    const text = textarea.value.toLowerCase();

    // Business name & niche — look for keywords indicating a business name
    const hasName = text.length > 20 && /(?:we are|i am|my business|called|named|company|business name)/i.test(textarea.value);
    toggleCheck(checkName, hasName);

    // Contact details — phone, email, website, socials
    const hasContact =
      /(\d[\d\s\-().+]{7,})/.test(text) || // phone pattern
      /@/.test(text) || // email pattern
      /(?:facebook|instagram|linkedin|twitter|www\.|\.com|\.co|\.nz|\.au)/i.test(text);
    toggleCheck(checkContact, hasContact);

    // Services — look for service-related keywords
    const hasServices = /(?:services?|offer|provide|speciali[sz]e|pricing|\$|per hour|per visit|consultation)/i.test(text);
    toggleCheck(checkServices, hasServices);

    // FAQ — look for FAQ-related content
    const hasFaq = /(?:faq|frequently asked|question|q:|q\d|do you|can you|how long|how much|what is)/i.test(text);
    toggleCheck(checkFaq, hasFaq);
  }

  function toggleCheck(el, isChecked) {
    if (isChecked) {
      el.classList.add("checked");
      el.querySelector(".check-icon").textContent = "✓";
    } else {
      el.classList.remove("checked");
      el.querySelector(".check-icon").textContent = "○";
    }
  }

  // ─── Custom Style Toggle ──────────────────────────────
  const styleRadios = form.querySelectorAll('input[name="style"]');
  styleRadios.forEach((radio) => {
    radio.addEventListener("change", () => {
      if (radio.value === "Custom") {
        customStyleWrapper.classList.remove("hidden");
        customStyleInput.focus();
      } else {
        customStyleWrapper.classList.add("hidden");
      }
    });
  });

  // ─── Collect Form Data ─────────────────────────────────
  function collectFormData() {
    const selectedStyle = form.querySelector('input[name="style"]:checked').value;
    return {
      businessDescription: textarea.value.trim(),
      style: selectedStyle,
      customStyle: selectedStyle === "Custom" ? customStyleInput.value.trim() : "",
      contactFormEmbed: form.contactFormEmbed.value.trim(),
      calendarEmbed: form.calendarEmbed.value.trim(),
      chatWidgetEmbed: form.chatWidgetEmbed.value.trim(),
    };
  }

  // ─── Progress Steps Setup ──────────────────────────────
  const STEP_LABELS = [
    "Analyzing business description",
    "Generating design system",
    "Writing Home page copy",
    "Writing Services page copy",
    "Writing About page copy",
    "Writing Contact page copy",
    "Writing Booking page copy",
    "Assembling final prompt",
  ];

  function initProgressSteps() {
    progressSteps.innerHTML = "";
    STEP_LABELS.forEach((label, i) => {
      const step = document.createElement("div");
      step.className = "progress-step";
      step.id = `step-${i + 1}`;
      step.innerHTML = `
        <div class="step-icon pending"></div>
        <span>${label}</span>
      `;
      progressSteps.appendChild(step);
    });
  }

  function updateStep(stepNum, status, message) {
    const stepEl = document.getElementById(`step-${stepNum}`);
    if (!stepEl) return;

    stepEl.classList.remove("active", "done");

    if (status === "active") {
      stepEl.classList.add("active");
      stepEl.querySelector(".step-icon").className = "step-icon";
      stepEl.querySelector(".step-icon").textContent = "";
    } else if (status === "done") {
      stepEl.classList.add("done");
      stepEl.querySelector(".step-icon").className = "step-icon";
      stepEl.querySelector(".step-icon").textContent = "✓";
    }

    if (message) {
      stepEl.querySelector("span").textContent = message;
    }

    const total = STEP_LABELS.length;
    const pct = status === "done" ? (stepNum / total) * 100 : ((stepNum - 0.5) / total) * 100;
    progressBar.style.width = `${Math.min(pct, 100)}%`;
    progressMessage.textContent = message || STEP_LABELS[stepNum - 1];
  }

  // ─── Form Submit ───────────────────────────────────────
  form.addEventListener("submit", async (e) => {
    e.preventDefault();

    if (!textarea.value.trim()) {
      textarea.focus();
      return;
    }

    // Stop mic if recording
    if (isRecording) stopRecording();

    const data = collectFormData();

    // Switch UI to progress mode
    submitBtn.disabled = true;
    submitBtn.querySelector(".btn-text").textContent = "Generating...";
    form.classList.add("hidden");
    progressSection.classList.remove("hidden");
    resultSection.classList.add("hidden");
    initProgressSteps();

    try {
      const response = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop();

        for (const line of lines) {
          if (line.startsWith("data: ")) {
            try {
              const event = JSON.parse(line.slice(6));
              handleSSEEvent(event);
            } catch {
              // Skip malformed events
            }
          }
        }
      }

      // Process remaining buffer
      if (buffer.startsWith("data: ")) {
        try {
          const event = JSON.parse(buffer.slice(6));
          handleSSEEvent(event);
        } catch {
          // Ignore
        }
      }
    } catch (err) {
      console.error("Fetch error:", err);
      showError("Connection error: " + err.message);
    }
  });

  // ─── SSE Event Handler ─────────────────────────────────
  function handleSSEEvent(event) {
    switch (event.type) {
      case "progress":
        if (event.done) {
          updateStep(event.step, "done", event.message);
        } else {
          updateStep(event.step, "active", event.message);
        }
        break;

      case "complete":
        showResult(event);
        break;

      case "error":
        showError(event.message);
        break;
    }
  }

  // ─── Show Result ───────────────────────────────────────
  function showResult(event) {
    progressSection.classList.add("hidden");
    resultSection.classList.remove("hidden");

    promptOutput.textContent = event.prompt;

    const count = event.charCount;
    const max = event.maxChars;
    charCount.textContent = count.toLocaleString();

    if (count > max) {
      charCount.classList.add("over");
      charWarning.classList.remove("hidden");
    } else {
      charCount.classList.remove("over");
      charWarning.classList.add("hidden");
    }

    resultSection.dataset.prompt = event.prompt;
    resultSection.dataset.filename = event.savedAs || "ghl-prompt.txt";

    resultSection.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  // ─── Show Error ────────────────────────────────────────
  function showError(message) {
    progressMessage.textContent = `❌ Error: ${message}`;
    progressMessage.style.color = "#ef4444";

    setTimeout(() => {
      resetForm();
    }, 5000);
  }

  // ─── Copy to Clipboard ────────────────────────────────
  copyBtn.addEventListener("click", async () => {
    const text = resultSection.dataset.prompt;
    try {
      await navigator.clipboard.writeText(text);
      copyBtn.classList.add("copied");
      copyBtn.innerHTML = "<span>✓</span> Copied!";
      setTimeout(() => {
        copyBtn.classList.remove("copied");
        copyBtn.innerHTML = "<span>📋</span> Copy to Clipboard";
      }, 2000);
    } catch {
      const ta = document.createElement("textarea");
      ta.value = text;
      document.body.appendChild(ta);
      ta.select();
      document.execCommand("copy");
      document.body.removeChild(ta);
      copyBtn.innerHTML = "<span>✓</span> Copied!";
      setTimeout(() => {
        copyBtn.innerHTML = "<span>📋</span> Copy to Clipboard";
      }, 2000);
    }
  });

  // ─── Download as .txt ─────────────────────────────────
  downloadBtn.addEventListener("click", () => {
    const text = resultSection.dataset.prompt;
    const filename = resultSection.dataset.filename || "ghl-prompt.txt";
    const blob = new Blob([text], { type: "text/plain" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  });

  // ─── New Prompt Button ─────────────────────────────────
  newPromptBtn.addEventListener("click", () => {
    resetForm();
  });

  // ─── Reset Form ────────────────────────────────────────
  function resetForm() {
    submitBtn.disabled = false;
    submitBtn.querySelector(".btn-text").textContent = "Generate GHL Prompt";
    form.classList.remove("hidden");
    progressSection.classList.add("hidden");
    resultSection.classList.add("hidden");
    progressMessage.style.color = "";
    form.scrollIntoView({ behavior: "smooth", block: "start" });
  }
});
