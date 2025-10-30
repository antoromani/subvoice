# 🧩 SubVoice: Chrome Extension for Multilingual Subtitles and Playback Control

![Logo Subvoice](icon.png)

**SubVoice** es una extensión para Chrome que permite leer subtítulos en formato **VTT** o **SRT** de videos locales, en línea o de YouTube, usando automáticamente al idioma del sistema. Además, ofrece controles avanzados de **audio**, **velocidad de reproducción** y **voz** para mejorar la accesibilidad y la experiencia del usuario.

## 🚀 Características principales

- 📄 Soporte para subtítulos **.vtt** y **.srt**
- 🌐 Compatible con videos **locales**, **en línea** y de **YouTube**
- 🎚️ Controles de **video** y **voz**
- 🔊 Ajustes de **volumen** y **velocidad**
- 🧠 Interfaz simple

## 📦 Instalación

1. Clona o descarga este repositorio.
2. Ve a `chrome://extensions/` en tu navegador.
3. Activa el **modo desarrollador**.
4. Haz clic en **"Cargar sin comprimir"** y selecciona la carpeta del proyecto.

## 🛠️ Uso

- Abre cualquier video compatible.
- El archivo de subtítulos debe estar en la misma ubicación del video y tener el mismo nombre con o sin el identificador del idioma (-es, -en, -fr, u otro) la extensión lo detectará automáticamente.
- Ajusta los controles de reproducción y voz desde la interfaz flotante como desee.

## 📁 Estructura del proyecto

subvoice/
 ├── manifest.json
 ├── background.js
 ├── content.js
 ├── content.css
 ├── icon.png
 ├── microphone.png
 ├── popup.html
 ├── popup.js
 ├── youtube-parser.js
 └── README.md
 
 
## 🧪 Estado actual

✅ Funcional  
🔄 En desarrollo activo  
📥 Se aceptan contribuciones

## 📄 Licencia

Este proyecto está bajo la licencia MIT.
