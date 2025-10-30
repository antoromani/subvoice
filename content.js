let video = null;
let subtitles = [];
let currentSub = null;
let subtitleElement = null;
let settings = {};
const speech = new SpeechSynthesisUtterance();
let isYouTube = false;
let youtubeParser = null;

// Initialize YouTube parser if available
if (window.youtubeSubtitleParser) {
  youtubeParser = window.youtubeSubtitleParser;
  isYouTube = youtubeParser.init();
  
  // Set callback for subtitle changes
  if (isYouTube) {
    youtubeParser.onSubtitleChange = (text) => {
      if (text && settings.enableYouTubeCC !== false) {
        speakSubtitle(text);
      }
    };
  }
}

// Listen for messages from the popup
chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "getVideoUrl") {
    const videoElement = getVideoElement();
    if (videoElement) {
      sendResponse({ url: videoElement.src || videoElement.currentSrc });
    } else {
      sendResponse({ url: null });
    }
    return true; // Indicates an async response
  }
  
  if (request.action === "youtubeStatus") {
    sendResponse({ 
      isYouTube,
      ccEnabled: isYouTube && settings.enableYouTubeCC
    });
    return true;
  }
  
  if (request.action === "enableYouTubeSubtitles") {
    if (isYouTube && youtubeParser) {
      settings.enableYouTubeCC = true;
      youtubeParser.enable();
      sendResponse({ success: true });
    } else {
      sendResponse({ success: false });
    }
    return true;
  }
  
  if (request.action === "disableYouTubeSubtitles") {
    if (isYouTube && youtubeParser) {
      settings.enableYouTubeCC = false;
      youtubeParser.disable();
      sendResponse({ success: true });
    } else {
      sendResponse({ success: false });
    }
    return true;
  }
});

// Helper to get the appropriate video element
function getVideoElement() {
  if (isYouTube && youtubeParser) {
    return youtubeParser.getVideoElement();
  }
  return document.querySelector('video');
}

// Function to handle subtitle requests
async function fetchWithCORS(url) {
  try {
    if (url.startsWith('file://')) {
      return await new Promise((resolve, reject) => {
        chrome.runtime.sendMessage(
          { action: 'fetchFile', url },
          response => response.success ? resolve(response.text) : reject(response.error)
        );
      });
    } else {
      const response = await fetch(url);
      return response.ok ? await response.text() : null;
    }
  } catch (error) {
    console.error('Error fetching file:', error);
    return null;
  }
}

// Parse VTT files
function parseVTT(text) {
  const cues = [];
  const regex = /(\d{2}:\d{2}:\d{2}\.\d{3}) --> (\d{2}:\d{2}:\d{2}\.\d{3})\n((?:.*\n?)*?)(?=\n\d|$)/g;
  let match;
  
  while ((match = regex.exec(text)) !== null) {
    cues.push({
      start: convertTime(match[1]),
      end: convertTime(match[2]),
      text: match[3].trim().replace(/\n/g, ' ')
    });
  }
  return cues.filter(c => c.text);
}

// Parse SRT files
function parseSRT(text) {
  return text.split(/\n\s*\n/).map(block => {
    const lines = block.split('\n');
    const times = lines[1]?.match(/(\d{2}:\d{2}:\d{2},\d{3}) --> (\d{2}:\d{2}:\d{2},\d{3})/);
    return times ? {
      start: convertSRTTime(times[1]),
      end: convertSRTTime(times[2]),
      text: lines.slice(2).join(' ').trim()
    } : null;
  }).filter(Boolean);
}

// Convert time to seconds
function convertTime(time) {
  const [hms, ms] = time.split('.');
  const [h, m, s] = hms.split(':');
  return (+h * 3600) + (+m * 60) + (+s) + (+ms / 1000);
}

// Convert SRT time to seconds
function convertSRTTime(time) {
  const [hms, ms] = time.split(',');
  const [h, m, s] = hms.split(':');
  return (+h * 3600) + (+m * 60) + (+s) + (+ms / 1000);
}

// Load subtitles from video URL
async function loadSubtitles() {
  if (!video || isYouTube) return;

  const videoSrc = video.currentSrc || video.src;
  const baseName = videoSrc.replace(/\.[^/.]+$/, ''); // Remove file extension
  const systemLang = navigator.language.split('-')[0]; // Get system language (e.g., "es" or "en")

  // List of possible subtitle names
  const subtitleVariants = [
    `${baseName}-${systemLang}.vtt`, // Subtitle with language suffix (e.g., video-es.vtt)
    `${baseName}-${systemLang}.srt`, // Subtitle with language suffix (e.g., video-es.srt)
    `${baseName}.vtt`, // Subtitle without language suffix
    `${baseName}.srt`  // Subtitle without language suffix
  ];

  let loaded = false;
  for (const url of subtitleVariants) {
    try {
      const text = await fetchWithCORS(url);
      if (text) {
        subtitles = url.endsWith('.srt') ? parseSRT(text) : parseVTT(text); // Parse subtitle
        if (subtitles.length > 0) {
          loaded = true;
          console.log('Subtitles loaded successfully');
          break; // Stop searching if a subtitle is found
        }
      }
    } catch (error) {
      console.error('Error loading subtitles:', error);
      continue; // If there's an error, go to next subtitle
    }
  }

  if (!loaded) {
    subtitles = [];
    console.warn('No subtitles found.'); // Only show warning if no subtitle is found
  }
}

// Check and display active subtitles
function checkSubtitles() {
  // Skip for YouTube, handled by youtubeParser
  if (isYouTube) return;
  
  if (!video || !subtitles.length || video.paused) {
    subtitleElement?.classList.remove('active');
    return;
  }

  const currentTime = video.currentTime;
  const activeSub = subtitles.find(s => currentTime >= s.start && currentTime < s.end);

  if (activeSub?.text !== currentSub?.text) {
    currentSub = activeSub;
    subtitleElement.textContent = activeSub?.text || '';
    subtitleElement.classList.toggle('active', !!activeSub && settings.showSubtitles);
    if (activeSub && settings.showSubtitles !== false) speakSubtitle(activeSub.text);
  }
}

// Read subtitle aloud
function speakSubtitle(text) {
  window.speechSynthesis.cancel();
  speech.text = text;
  speech.rate = settings.voiceSpeed || 1;
  speech.volume = settings.voiceVolume || 1;
  speech.voice = speechSynthesis.getVoices().find(v => v.name === settings.selectedVoice);
  window.speechSynthesis.speak(speech);
}

// Apply settings
function applySettings() {
  const videoElement = getVideoElement();
  if (videoElement) {
    videoElement.volume = settings.videoVolume || 1;
    videoElement.playbackRate = settings.playbackRate || 1;
  }
  
  // Para YouTube, no mostrar nuestra barra de subtítulos
  if (subtitleElement) {
    if (isYouTube) {
      subtitleElement.style.display = 'none';
    } else {
      subtitleElement.style.display = settings.showSubtitles ? 'block' : 'none';
      subtitleElement.style.fontSize = settings.subtitleStyle?.fontSize || '20px';
      subtitleElement.style.color = settings.subtitleStyle?.color || '#ffffff';
      subtitleElement.style.backgroundColor = settings.subtitleStyle?.bgColor || '#000000CC';
    }
  }
  
  // Aplicar configuración de YouTube
  if (isYouTube && youtubeParser) {
    if (settings.enableYouTubeCC) {
      youtubeParser.enable();
    } else {
      youtubeParser.disable();
    }
  }
}

// Initialize video and subtitles
function initVideo() {
  // Get the appropriate video element based on page type
  video = getVideoElement();
  if (!video) return;
  
  if (!subtitleElement) {
    subtitleElement = document.createElement('div');
    subtitleElement.className = 'subtitle-container';
    document.body.appendChild(subtitleElement);
  }

  // For regular videos, add standard event listeners
  if (!isYouTube) {
    video.addEventListener('timeupdate', checkSubtitles);
    video.addEventListener('play', loadSubtitles);
    video.addEventListener('pause', () => {
      window.speechSynthesis.cancel();
      subtitleElement.classList.remove('active');
    });
    
    loadSubtitles();
  }
  // For YouTube, enable the parser if subtitles are available and enabled in settings
  else if (youtubeParser) {
    // Ocultar nuestros subtítulos en YouTube
    if (subtitleElement) {
      subtitleElement.style.display = 'none';
    }
    
    // Check if CC is enabled in our settings
    if (settings.enableYouTubeCC) {
      youtubeParser.enable();
    }
    
    // Add listeners for YouTube video state
    video.addEventListener('pause', () => {
      window.speechSynthesis.cancel();
    });
  }
  
  applySettings();
}

// Listen for settings changes
chrome.runtime.onMessage.addListener((request) => {
  if (request.action === 'settingsUpdated') {
    settings = request.settings;
    applySettings();
  }
});

// Initialization
chrome.storage.local.get(null, (data) => {
  settings = data;
  applySettings();
});

initVideo();

// Monitor for dynamically loaded videos (like when navigating between YouTube videos)
const bodyObserver = new MutationObserver((mutations) => {
  if (isYouTube && youtubeParser && !youtubeParser.isInitialized) {
    youtubeParser.init();
  }
  
  if (!video || (video && !document.contains(video))) {
    initVideo();
  }
});

bodyObserver.observe(document.body, { 
  childList: true, 
  subtree: true 
});