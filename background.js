chrome.runtime.onInstalled.addListener(() => {
  chrome.storage.local.set({
    voiceVolume: 1,
    videoVolume: 1,
    voiceSpeed: 1,
    playbackRate: 1,
    showSubtitles: true,
    selectedVoice: null,
    enableYouTubeCC: false,
    subtitleStyle: {
      fontSize: "20px",
      color: "#ffffff",
      bgColor: "#000000CC"
    }
  });
});

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === 'fetchFile') {
    fetch(request.url)
      .then(response => response.text())
      .then(text => sendResponse({ success: true, text }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true; // Indica que la respuesta será asíncrona
  }

  if (request.action === "updateSettings") {
    chrome.storage.local.set(request.settings);
    return true;
  }

  if (request.action === "getSettings") {
    chrome.storage.local.get(null, settings => sendResponse(settings));
    return true;
  }

  if (request.action === "keepAlive") {
    return true;
  }
  
  // YouTube specific requests
  if (request.action === "fetchYouTubeSubtitles") {
    fetch(request.url)
      .then(response => response.text())
      .then(text => sendResponse({ success: true, text }))
      .catch(error => sendResponse({ success: false, error: error.message }));
    return true;
  }
});

setInterval(() => {
  chrome.runtime.sendMessage({ action: "keepAlive" });
}, 30000);