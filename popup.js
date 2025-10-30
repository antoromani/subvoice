document.addEventListener('DOMContentLoaded', async () => {
  const voiceSelect = document.getElementById('voiceSelect');
  const voiceSpeedRange = document.getElementById('voiceSpeedRange');
  const voiceVolumeRange = document.getElementById('voiceVolumeRange');
  const playbackRateRange = document.getElementById('playbackRateRange');
  const videoVolumeRange = document.getElementById('videoVolumeRange');
  const showSubtitles = document.getElementById('showSubtitles');
  const fontSize = document.getElementById('fontSize');
  const textColor = document.getElementById('textColor');
  const bgColor = document.getElementById('bgColor');
  const bgOpacity = document.getElementById('bgOpacity');
  const opacityValue = document.getElementById('opacityValue');
  const youtubeBadge = document.getElementById('youtubeBadge');
  const youtubeOption = document.getElementById('youtubeOption');
  const youtubeCcCheck = document.getElementById('youtubeCcCheck');
  const subtitleControls = document.getElementById('subtitleControls');
  const fileAccessMessage = document.getElementById('fileAccessMessage');
  
  // Display elements
  const voiceSpeedValue = document.getElementById('voiceSpeedValue');
  const voiceVolumeValue = document.getElementById('voiceVolumeValue');
  const playbackRateValue = document.getElementById('playbackRateValue');
  const videoVolumeValue = document.getElementById('videoVolumeValue');
  
  let settings = {};
  let isYouTubePage = false;
  
// Check if current tab is YouTube or local file
async function checkVideoType() {
  try {
    const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });
    if (!tab) return;
    
    try {
      const response = await chrome.tabs.sendMessage(tab.id, { action: "youtubeStatus" });
      if (response && response.isYouTube) {
        youtubeBadge.style.display = 'inline-block';
        youtubeOption.style.display = 'block';
        youtubeCcCheck.checked = response.ccEnabled || false;
        isYouTubePage = true;
        
        // Ocultar los controles de subtítulos para YouTube
        subtitleControls.style.display = 'none';
        fileAccessMessage.style.display = 'none';
        return;
      }
    } catch (e) {
      console.error("Error checking YouTube status:", e);
    }
    
    // Check if it's a local file
    try {
      const videoResponse = await chrome.tabs.sendMessage(tab.id, { action: "getVideoUrl" });
      if (videoResponse && videoResponse.url && videoResponse.url.startsWith('file://')) {
        fileAccessMessage.style.display = 'block'; // Siempre mostrar para videos locales
      } else {
        fileAccessMessage.style.display = 'none';
      }
    } catch (e) {
      console.error("Error checking video URL:", e);
    }
    
    // No es YouTube
    youtubeOption.style.display = 'none';
    youtubeBadge.style.display = 'none';
    subtitleControls.style.display = 'flex';
    isYouTubePage = false;
  } catch (error) {
    console.error("Error in checkVideoType:", error);
  }
}
  
  // Load available voices in system language
  const loadVoices = () => {
    const voices = window.speechSynthesis.getVoices();
    const select = document.getElementById('voiceSelect');
    select.innerHTML = '<option value="">Voz predeterminada</option>';

    voices
      .filter(voice => voice.lang.startsWith(navigator.language.split('-')[0]))
      .forEach(voice => {
        const option = document.createElement('option');
        option.value = voice.name;
        option.textContent = `${voice.name.replace(/\(.*?\)/g, '').trim()} (${voice.lang})`;
        select.appendChild(option);
      });

    chrome.storage.local.get(['selectedVoice'], result => {
      select.value = result.selectedVoice || '';
    });
  };
  
  // Initialize voice selection
  if ('speechSynthesis' in window) {
    // Chrome needs a small delay for getVoices
    setTimeout(() => {
      loadVoices();
      
      // Handle voices loaded later
      speechSynthesis.onvoiceschanged = loadVoices;
    }, 100);
  } else {
    voiceSelect.disabled = true;
    voiceSelect.innerHTML = '<option>Speech synthesis not supported</option>';
  }
  
  // Get current settings
  chrome.storage.local.get(null, (data) => {
    settings = data;
    
    // Set initial values
    voiceSpeedRange.value = settings.voiceSpeed || 1;
    voiceVolumeRange.value = settings.voiceVolume || 1;
    playbackRateRange.value = settings.playbackRate || 1;
    videoVolumeRange.value = settings.videoVolume || 1;
    showSubtitles.checked = settings.showSubtitles !== false;
    youtubeCcCheck.checked = settings.enableYouTubeCC || false;
    
    if (settings.subtitleStyle) {
      fontSize.value = parseInt(settings.subtitleStyle.fontSize) || 20;
      textColor.value = settings.subtitleStyle.color || '#ffffff';
      
      // Handle bgColor and opacity
      let bgColorValue = settings.subtitleStyle.bgColor || '#000000CC';
      bgColor.value = bgColorValue.substring(0, 7); // Take only the HEX part
      
      // Extract opacity from hex color
      const opacityHex = bgColorValue.slice(7) || 'CC';
      const opacityDecimal = parseInt(opacityHex, 16) / 255;
      bgOpacity.value = opacityDecimal.toFixed(1);
      opacityValue.textContent = `${Math.round(opacityDecimal * 100)}%`;
    }
    
    // Update displays
    updateValueDisplays();
  });
  
  // Update value displays
  function updateValueDisplays() {
    voiceSpeedValue.textContent = `Velocidad: ${parseFloat(voiceSpeedRange.value).toFixed(2)}`;
    voiceVolumeValue.textContent = `Volumen: ${parseFloat(voiceVolumeRange.value).toFixed(2)}`;
    playbackRateValue.textContent = `Velocidad: ${parseFloat(playbackRateRange.value).toFixed(2)}`;
    videoVolumeValue.textContent = `Volumen: ${parseFloat(videoVolumeRange.value).toFixed(2)}`;
  }
  
  // Save settings and notify content script
  function saveSettings() {
    // Get opacity as hex value
    const opacityFloat = parseFloat(bgOpacity.value);
    const opacityHex = Math.round(opacityFloat * 255).toString(16).padStart(2, '0').toUpperCase();
    opacityValue.textContent = `${Math.round(opacityFloat * 100)}%`;
    
    // Create new settings object
    const newSettings = {
      voiceSpeed: parseFloat(voiceSpeedRange.value),
      voiceVolume: parseFloat(voiceVolumeRange.value),
      playbackRate: parseFloat(playbackRateRange.value),
      videoVolume: parseFloat(videoVolumeRange.value),
      showSubtitles: showSubtitles.checked,
      selectedVoice: voiceSelect.value,
      enableYouTubeCC: youtubeCcCheck.checked,
      subtitleStyle: {
        fontSize: `${fontSize.value}px`,
        color: textColor.value,
        bgColor: `${bgColor.value}${opacityHex}`
      }
    };
    
    // Update settings
    settings = newSettings;
    
    // Save to storage
    chrome.storage.local.set(newSettings);
    
    // Notify content script
    chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
      if (tabs[0]) {
        chrome.tabs.sendMessage(tabs[0].id, {
          action: 'settingsUpdated',
          settings: newSettings
        });
      }
    });
  }
  
  // Event listeners
  voiceSelect.addEventListener('change', saveSettings);
  voiceSpeedRange.addEventListener('input', () => {
    updateValueDisplays();
    saveSettings();
  });
  voiceVolumeRange.addEventListener('input', () => {
    updateValueDisplays();
    saveSettings();
  });
  playbackRateRange.addEventListener('input', () => {
    updateValueDisplays();
    saveSettings();
  });
  videoVolumeRange.addEventListener('input', () => {
    updateValueDisplays();
    saveSettings();
  });
  showSubtitles.addEventListener('change', saveSettings);
  fontSize.addEventListener('change', saveSettings);
  textColor.addEventListener('change', saveSettings);
  bgColor.addEventListener('change', saveSettings);
  bgOpacity.addEventListener('input', saveSettings);
  
  // YouTube CC reading toggle
  youtubeCcCheck.addEventListener('change', () => {
    saveSettings();
    
    if (isYouTubePage) {
      chrome.tabs.query({ active: true, currentWindow: true }, (tabs) => {
        if (tabs[0]) {
          chrome.tabs.sendMessage(tabs[0].id, { 
            action: youtubeCcCheck.checked ? 'enableYouTubeSubtitles' : 'disableYouTubeSubtitles' 
          });
        }
      });
    }
  });
  
  // Check the type of video in current tab
  checkVideoType();
});