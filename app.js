// AI Video Studio — Core Application Shell (Step 1)
// Designed to be extended cleanly in Steps 2–6.

const STORAGE_KEYS = {
  API_KEY: "ai_video_studio_gemini_key",
};

export const StudioState = {
  videoFile: null,
  videoUrl: null,
  duration: 0,
  width: 0,
  height: 0,
  isScrubbing: false,
  // Placeholders populated in upcoming steps:
  keepSegments: [], // Step 2: Auto Silence Removal
  captions: [],     // Step 3 & 4: Roman Urdu Captions & Editor
  suggestedClips: [], // Step 5: AI Short Clip Generator
};

// DOM References
const elements = {
  videoInput: document.getElementById("videoInput"),
  emptyState: document.getElementById("emptyState"),
  playerContainer: document.getElementById("playerContainer"),
  video: document.getElementById("studioVideo"),
  playPauseBtn: document.getElementById("playPauseBtn"),
  skipBackBtn: document.getElementById("skipBackBtn"),
  skipForwardBtn: document.getElementById("skipForwardBtn"),
  muteToggleBtn: document.getElementById("muteToggleBtn"),
  scrubber: document.getElementById("timelineScrubber"),
  currentTimeLabel: document.getElementById("currentTimeLabel"),
  durationLabel: document.getElementById("durationLabel"),
  metaFileName: document.getElementById("metaFileName"),
  metaResolution: document.getElementById("metaResolution"),
  metaSize: document.getElementById("metaSize"),
  navTabs: document.querySelectorAll(".nav-tab"),
  panelViews: document.querySelectorAll(".panel-view"),
  openSettingsBtn: document.getElementById("openSettingsBtn"),
  closeSettingsBtn: document.getElementById("closeSettingsBtn"),
  settingsModal: document.getElementById("settingsModal"),
  apiKeyInput: document.getElementById("apiKeyInput"),
  saveApiKeyBtn: document.getElementById("saveApiKeyBtn"),
  clearApiKeyBtn: document.getElementById("clearApiKeyBtn"),
  settingsStatus: document.getElementById("settingsStatus"),
};

function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return "00:00";
  const mins = Math.floor(seconds / 60);
  const secs = Math.floor(seconds % 60);
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

function formatFileSize(bytes) {
  if (!bytes) return "0 MB";
  const mb = bytes / (1024 * 1024);
  return mb >= 1024 ? `${(mb / 1024).toFixed(2)} GB` : `${mb.toFixed(1)} MB`;
}

// 1. Video Import & Metadata Loading
function handleVideoImport(event) {
  const file = event.target.files?.[0];
  if (!file) return;

  if (StudioState.videoUrl) {
    URL.revokeObjectURL(StudioState.videoUrl);
  }

  StudioState.videoFile = file;
  StudioState.videoUrl = URL.createObjectURL(file);

  elements.video.src = StudioState.videoUrl;
  elements.video.load();

  elements.emptyState.classList.add("hidden");
  elements.playerContainer.classList.remove("hidden");
  elements.playPauseBtn.textContent = "Play";
  elements.metaFileName.textContent = file.name;
  elements.metaSize.textContent = formatFileSize(file.size);
}

function handleMetadataLoaded() {
  const { duration, videoWidth, videoHeight } = elements.video;
  StudioState.duration = duration || 0;
  StudioState.width = videoWidth || 0;
  StudioState.height = videoHeight || 0;

  elements.scrubber.max = String(StudioState.duration || 100);
  elements.scrubber.value = "0";
  elements.durationLabel.textContent = formatTime(StudioState.duration);
  elements.currentTimeLabel.textContent = "00:00";
  elements.metaResolution.textContent =
    videoWidth && videoHeight ? `${videoWidth} × ${videoHeight}` : "Unknown resolution";
}

// 2. Playback & Timeline Controls
async function togglePlayPause() {
  if (!StudioState.videoUrl) return;
  try {
    if (elements.video.paused) {
      await elements.video.play();
      elements.playPauseBtn.textContent = "Pause";
    } else {
      elements.video.pause();
      elements.playPauseBtn.textContent = "Play";
    }
  } catch (err) {
    console.error("Playback blocked or failed:", err);
  }
}

function skipBy(offsetSeconds) {
  if (!StudioState.videoUrl) return;
  const target = Math.min(
    Math.max(0, elements.video.currentTime + offsetSeconds),
    StudioState.duration || 0
  );
  elements.video.currentTime = target;
  elements.scrubber.value = String(target);
  elements.currentTimeLabel.textContent = formatTime(target);
}

function toggleMute() {
  elements.video.muted = !elements.video.muted;
  elements.muteToggleBtn.textContent = elements.video.muted ? "Unmute" : "Mute";
}

function syncTimeline() {
  if (StudioState.isScrubbing) return;
  const current = elements.video.currentTime || 0;
  elements.scrubber.value = String(current);
  elements.currentTimeLabel.textContent = formatTime(current);
}

// 3. Bottom Tab Navigation
function switchToolTab(targetPanelId) {
  elements.navTabs.forEach((tab) => {
    tab.classList.toggle("active", tab.dataset.target === targetPanelId);
  });
  elements.panelViews.forEach((panel) => {
    panel.classList.toggle("active", panel.id === targetPanelId);
  });
}

// 4. Local Settings Storage (for Free Google AI Studio Key)
function openSettings() {
  const savedKey = localStorage.getItem(STORAGE_KEYS.API_KEY) || "";
  elements.apiKeyInput.value = savedKey;
  elements.settingsStatus.textContent = savedKey ? "API key is saved on this device." : "";
  elements.settingsModal.classList.remove("hidden");
}

function closeSettings() {
  elements.settingsModal.classList.add("hidden");
}

function saveApiKey() {
  const key = elements.apiKeyInput.value.trim();
  if (!key) {
    elements.settingsStatus.textContent = "Please paste a valid key or tap Clear.";
    return;
  }
  localStorage.setItem(STORAGE_KEYS.API_KEY, key);
  elements.settingsStatus.textContent = "Saved locally on your device.";
}

function clearApiKey() {
  localStorage.removeItem(STORAGE_KEYS.API_KEY);
  elements.apiKeyInput.value = "";
  elements.settingsStatus.textContent = "Key removed from this device.";
}

// Wire Event Listeners
function init() {
  elements.videoInput.addEventListener("change", handleVideoImport);
  elements.video.addEventListener("loadedmetadata", handleMetadataLoaded);
  elements.video.addEventListener("timeupdate", syncTimeline);
  elements.video.addEventListener("ended", () => {
    elements.playPauseBtn.textContent = "Play";
  });

  elements.playPauseBtn.addEventListener("click", togglePlayPause);
  elements.skipBackBtn.addEventListener("click", () => skipBy(-5));
  elements.skipForwardBtn.addEventListener("click", () => skipBy(5));
  elements.muteToggleBtn.addEventListener("click", toggleMute);

  elements.scrubber.addEventListener("pointerdown", () => {
    StudioState.isScrubbing = true;
  });
  elements.scrubber.addEventListener("input", () => {
    const val = Number(elements.scrubber.value);
    elements.currentTimeLabel.textContent = formatTime(val);
  });
  elements.scrubber.addEventListener("change", () => {
    elements.video.currentTime = Number(elements.scrubber.value);
    StudioState.isScrubbing = false;
  });

  elements.navTabs.forEach((tab) => {
    tab.addEventListener("click", () => switchToolTab(tab.dataset.target));
  });

  elements.openSettingsBtn.addEventListener("click", openSettings);
  elements.closeSettingsBtn.addEventListener("click", closeSettings);
  elements.saveApiKeyBtn.addEventListener("click", saveApiKey);
  elements.clearApiKeyBtn.addEventListener("click", clearApiKey);
}

// Expose shared hooks for upcoming modules (Steps 2–6)
window.AIVideoStudio = {
  state: StudioState,
  elements,
  formatTime,
  getApiKey: () => localStorage.getItem(STORAGE_KEYS.API_KEY) || "",
};

init();
