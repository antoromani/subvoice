// YouTube Subtitle Parser Module
class YouTubeSubtitleParser {
  constructor() {
    this.subtitles = [];
    this.currentSubtitleLanguage = null;
    this.isEnabled = false;
    this.playerElement = null;
    this.observer = null;
    this.subtitleTracks = [];
    this.isYouTubePage = false;
    this.isInitialized = false;
    this.lastSpokenText = null;      // Último texto que se ha leído
    this.completeSubtitleText = null; // Texto completo del subtítulo actual
    this.initialLineSpoken = false;   // Si ya se leyó la primera línea del subtítulo
    this.currentSubtitleStartTime = 0; // Tiempo de inicio del subtítulo actual
  }

  // Check if current page is YouTube video page
  isYouTube() {
    return window.location.hostname.includes('youtube.com') && 
           window.location.pathname.includes('/watch');
  }

  // Initialize the parser on YouTube pages
  init() {
    if (!this.isYouTube() || this.isInitialized) return false;
    
    this.isYouTubePage = true;
    this.isInitialized = true;
    
    console.log('YouTube Subtitle Parser initialized');
    
    // Start monitoring for player and caption changes
    this.observePlayer();
    this.checkForPlayer();
    
    return true;
  }

  // Check for YouTube player element
  checkForPlayer() {
    const checkInterval = setInterval(() => {
      this.playerElement = document.querySelector('.html5-video-player');
      if (this.playerElement) {
        clearInterval(checkInterval);
        console.log('YouTube player found');
        this.detectSubtitleTracks();
        this.setupCaptionObserver();
      }
    }, 1000);
  }

  // Observe DOM mutations to detect player changes
  observePlayer() {
    if (this.observer) return;
    
    this.observer = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        if (mutation.type === 'childList' && mutation.addedNodes.length) {
          this.detectSubtitleTracks();
        }
      }
    });
    
    this.observer.observe(document.body, { 
      childList: true, 
      subtree: true 
    });
  }

  // Detect available subtitle tracks
  detectSubtitleTracks() {
    const menuItems = document.querySelectorAll('.ytp-menuitem');
    let subtitleTracks = [];
    
    menuItems.forEach(item => {
      const text = item.textContent;
      const ariaLabel = item.getAttribute('aria-label');
      
      if (text && ariaLabel && ariaLabel.includes('subtitles')) {
        subtitleTracks.push({
          label: text.trim(),
          element: item
        });
      }
    });
    
    if (subtitleTracks.length) {
      this.subtitleTracks = subtitleTracks;
      console.log('Found subtitle tracks:', this.subtitleTracks);
    }
  }

  // Setup observer for caption changes
  setupCaptionObserver() {
    const captionContainer = document.querySelector('.ytp-caption-window-container');
    if (!captionContainer) return;
    
    const captionObserver = new MutationObserver((mutations) => {
      for (const mutation of mutations) {
        if (mutation.type === 'childList') {
          this.processCaptionChanges();
        }
      }
    });
    
    captionObserver.observe(captionContainer, { 
      childList: true, 
      subtree: true 
    });
  }

  // Process caption changes and extract text
  processCaptionChanges() {
    if (!this.isEnabled) return;
    
    const captionSegments = document.querySelectorAll('.ytp-caption-segment');
    if (!captionSegments.length) {
      // Si no hay subtítulos visibles, reiniciamos el estado
      if (this.completeSubtitleText) {
        this.resetSubtitleState();
      }
      return;
    }
    
    // Obtener el texto completo del subtítulo actual
    let fullText = '';
    captionSegments.forEach(segment => {
      fullText += segment.textContent + ' ';
    });
    fullText = fullText.trim();
    
    // Si no hay texto o es exactamente el mismo que ya procesamos, ignoramos
    if (!fullText || fullText === this.completeSubtitleText) return;
    
    // Determinar si es un subtítulo completamente nuevo o solo una actualización
    const isCompletelyNew = this.isCompletelyNewSubtitle(fullText);
    
    if (isCompletelyNew) {
      // Es un subtítulo completamente nuevo
      this.resetSubtitleState();
      this.completeSubtitleText = fullText;
      this.currentSubtitleStartTime = new Date().getTime();
      
      // Leer la primera línea o el texto completo si es una sola línea
      const lines = fullText.split('\n');
      const textToSpeak = lines[0] || fullText;
      
      this.initialLineSpoken = true;
      this.lastSpokenText = textToSpeak;
      this.onSubtitleChange(textToSpeak);
    } 
    else if (!this.initialLineSpoken) {
      // Si aún no hemos leído la primera línea (caso excepcional)
      const lines = fullText.split('\n');
      const textToSpeak = lines[0] || fullText;
      
      this.initialLineSpoken = true;
      this.completeSubtitleText = fullText;
      this.lastSpokenText = textToSpeak;
      this.onSubtitleChange(textToSpeak);
    }
    else {
      // Es una actualización del subtítulo actual
      // Solo leer la última línea si es diferente a la ya leída
      const lines = fullText.split('\n');
      
      if (lines.length > 1) {
        const lastLine = lines[lines.length - 1];
        
        // Solo leemos la última línea si no la hemos leído ya
        if (lastLine && lastLine !== this.lastSpokenText) {
          this.lastSpokenText = lastLine;
          this.completeSubtitleText = fullText;
          this.onSubtitleChange(lastLine);
        }
      }
    }
  }
  
  // Reiniciar el estado del subtítulo
  resetSubtitleState() {
    this.completeSubtitleText = null;
    this.initialLineSpoken = false;
    this.lastSpokenText = null;
    this.currentSubtitleStartTime = 0;
  }
  
  // Determinar si es un subtítulo completamente nuevo
  isCompletelyNewSubtitle(newText) {
    // Si no hay subtítulo anterior, es nuevo
    if (!this.completeSubtitleText) return true;
    
    // Si han pasado más de 2 segundos desde el último, considerarlo nuevo
    const timeSinceLastSubtitle = new Date().getTime() - this.currentSubtitleStartTime;
    if (timeSinceLastSubtitle > 2000) return true;
    
    // Comparar la primera línea del subtítulo actual con la del nuevo
    const currentFirstLine = this.completeSubtitleText.split('\n')[0];
    const newFirstLine = newText.split('\n')[0];
    
    // Si la primera línea es diferente, es un nuevo subtítulo
    return currentFirstLine !== newFirstLine;
  }

  // Get current subtitle text
  getCurrentSubtitle() {
    const captionSegments = document.querySelectorAll('.ytp-caption-segment');
    let text = '';
    
    captionSegments.forEach(segment => {
      text += segment.textContent + ' ';
    });
    
    return text.trim();
  }

  // Enable subtitle tracking
  enable() {
    this.isEnabled = true;
    this.resetSubtitleState();
    
    // Make sure captions are enabled in YouTube player
    const captionButton = document.querySelector('.ytp-subtitles-button');
    if (captionButton && captionButton.getAttribute('aria-pressed') === 'false') {
      captionButton.click();
    }
    
    // Procesar subtítulo actual si existe
    setTimeout(() => {
      this.processCaptionChanges();
    }, 500);
  }

  // Disable subtitle tracking
  disable() {
    this.isEnabled = false;
    this.resetSubtitleState();
  }

  // Callback when subtitle changes - will be overridden
  onSubtitleChange(text) {
    // This will be overridden by content.js
    console.log('Subtitle changed:', text);
  }

  // Check if subtitles are currently enabled in YouTube player
  areSubtitlesEnabled() {
    const captionButton = document.querySelector('.ytp-subtitles-button');
    return captionButton && captionButton.getAttribute('aria-pressed') === 'true';
  }

  // Get YouTube video element
  getVideoElement() {
    return document.querySelector('video.html5-main-video');
  }
}

// Create global instance
window.youtubeSubtitleParser = new YouTubeSubtitleParser();