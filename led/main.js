    // ============================================
    // CONFIGURATION
    // ============================================
    let scrollSpeed = 1;
    let glowIntensity = 0;

    const CONFIG = {
      cols: 320,
      rows: 48,
      ledSize: 3,
      ledGap: 0.5,
      fontSize: 40,
      fontFamily:
        '"Microsoft YaHei", "PingFang SC", "Noto Sans SC", "Hiragino Sans", Arial, sans-serif',
      litColor: [255, 140, 0],
      darkColor: [20, 18, 12],
      frameRate: 60,
    };

    // ============================================
    // LED Screen Class
    // ============================================
    class LEDScreen {
      constructor(config) {
        this.config = config;
        this.cols = config.cols;
        this.rows = config.rows;

        this.canvas = document.getElementById('ledCanvas');
        this.ctx = this.canvas.getContext('2d');

        this.textCanvas = document.getElementById('textCanvas');
        this.textCtx = this.textCanvas.getContext('2d', { willReadFrequently: true });

        this.messages = [];
        this.currentMessageIndex = 0;
        this.scrollOffset = 0;
        this.currentBitmap = null;
        this.currentBitmapWidth = 0;
        this.animationId = null;
        this.lastTime = 0;

        // Pre-calculate LED positions
        this.ledPositions = [];
        this.initCanvas();
        this.setText('Welcome to Bear Resort! \\\\ 欢迎光临小熊樂園！');
      }

      initCanvas() {
        const totalLedSize = this.config.ledSize + this.config.ledGap;
        this.canvas.width = this.cols * totalLedSize + this.config.ledGap;
        this.canvas.height = this.rows * totalLedSize + this.config.ledGap;

        this.textCanvas.height = this.rows;

        // Pre-calculate all LED center positions
        for (let row = 0; row < this.rows; row++) {
          for (let col = 0; col < this.cols; col++) {
            const x = col * totalLedSize + this.config.ledGap + this.config.ledSize / 2;
            const y = row * totalLedSize + this.config.ledGap + this.config.ledSize / 2;
            this.ledPositions.push({ x, y, row, col });
          }
        }
      }

      textToBitmap(text) {
        const fontSize = this.config.fontSize;
        const fontFamily = this.config.fontFamily;

        this.textCtx.font = `bold ${fontSize}px ${fontFamily}`;
        const metrics = this.textCtx.measureText(text);
        const textWidth = Math.ceil(metrics.width) + 40;

        this.textCanvas.width = textWidth;
        this.textCanvas.height = this.rows;

        this.textCtx.fillStyle = '#000000';
        this.textCtx.fillRect(0, 0, textWidth, this.rows);

        this.textCtx.font = `bold ${fontSize}px ${fontFamily}`;
        this.textCtx.fillStyle = '#ffffff';
        this.textCtx.textBaseline = 'middle';
        this.textCtx.textAlign = 'left';
        this.textCtx.fillText(text, 10, this.rows / 2);

        const imageData = this.textCtx.getImageData(0, 0, textWidth, this.rows);
        const data = imageData.data;

        const bitmap = new Uint8Array(textWidth * this.rows);
        for (let i = 0; i < data.length; i += 4) {
          const brightness = (data[i] + data[i + 1] + data[i + 2]) / 3;
          bitmap[i / 4] = brightness > 60 ? 1 : 0;
        }

        return { bitmap, width: textWidth, height: this.rows };
      }

      parseText(text) {
        const lines = text.split(/\\\\/);
        this.messages = lines.map((line) => this.parseLine(line));
        this.currentMessageIndex = 0;
        this.loadCurrentMessage();
      }

      parseLine(line) {
        const segments = [];
        const hspaceRegex = /\\hspace\{(\d+)\}/g;
        let lastIndex = 0;
        let match;

        while ((match = hspaceRegex.exec(line)) !== null) {
          if (match.index > lastIndex) {
            const textBefore = line.substring(lastIndex, match.index);
            if (textBefore) {
              segments.push({ type: 'text', content: textBefore });
            }
          }
          segments.push({ type: 'hspace', pixels: parseInt(match[1]) });
          lastIndex = match.index + match[0].length;
        }

        if (lastIndex < line.length) {
          segments.push({ type: 'text', content: line.substring(lastIndex) });
        }

        if (segments.length === 0) {
          segments.push({ type: 'text', content: ' ' });
        }

        return segments;
      }

      segmentsToBitmap(segments) {
        const bitmaps = [];
        let totalWidth = 0;

        for (const segment of segments) {
          if (segment.type === 'text' && segment.content.trim()) {
            const result = this.textToBitmap(segment.content);
            bitmaps.push({ ...result, type: 'bitmap' });
            totalWidth += result.width;
          } else if (segment.type === 'hspace') {
            bitmaps.push({ type: 'space', width: segment.pixels });
            totalWidth += segment.pixels;
          } else if (segment.type === 'text') {
            bitmaps.push({ type: 'space', width: 30 });
            totalWidth += 30;
          }
        }

        const combined = new Uint8Array(totalWidth * this.rows);
        let offsetX = 0;

        for (const item of bitmaps) {
          if (item.type === 'bitmap') {
            for (let y = 0; y < this.rows; y++) {
              for (let x = 0; x < item.width; x++) {
                combined[y * totalWidth + offsetX + x] = item.bitmap[y * item.width + x];
              }
            }
            offsetX += item.width;
          } else if (item.type === 'space') {
            offsetX += item.width;
          }
        }

        return { bitmap: combined, width: totalWidth, height: this.rows };
      }

      loadCurrentMessage() {
        if (this.messages.length === 0) return;

        const currentSegments = this.messages[this.currentMessageIndex];
        const result = this.segmentsToBitmap(currentSegments);
        this.currentBitmap = result.bitmap;
        this.currentBitmapWidth = result.width;
        this.scrollOffset = 0;
      }

      setText(text) {
        this.parseText(text);
        this.startAnimation();
      }

      render(timestamp) {
        if (!this.lastTime) this.lastTime = timestamp;
        const deltaTime = (timestamp - this.lastTime) / 1000;
        this.lastTime = timestamp;

        this.scrollOffset += scrollSpeed * deltaTime * 60;

        if (this.scrollOffset > this.cols + this.currentBitmapWidth) {
          this.currentMessageIndex = (this.currentMessageIndex + 1) % this.messages.length;
          this.loadCurrentMessage();
        }

        // Clear canvas
        this.ctx.fillStyle = '#050505';
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);

        const ledSize = this.config.ledSize;
        const ledRadius = ledSize / 2;
        const [litR, litG, litB] = this.config.litColor;
        const [darkR, darkG, darkB] = this.config.darkColor;

        // Batch draw LEDs
        for (const led of this.ledPositions) {
          const bitmapX = Math.floor(led.col - this.cols + this.scrollOffset);
          let isLit = false;

          if (bitmapX >= 0 && bitmapX < this.currentBitmapWidth && this.currentBitmap) {
            isLit = this.currentBitmap[led.row * this.currentBitmapWidth + bitmapX] === 1;
          }

          if (isLit) {
            // Glow effect
            if (glowIntensity > 0) {
              const glowRadius = ledSize * (1 + glowIntensity * 0.15);
              const gradient = this.ctx.createRadialGradient(
                led.x,
                led.y,
                0,
                led.x,
                led.y,
                glowRadius
              );
              gradient.addColorStop(
                0,
                `rgba(${litR}, ${litG}, ${litB}, ${0.4 + glowIntensity * 0.02})`
              );
              gradient.addColorStop(
                0.5,
                `rgba(${litR}, ${litG}, ${litB}, ${0.1 + glowIntensity * 0.01})`
              );
              gradient.addColorStop(1, 'rgba(255, 140, 0, 0)');
              this.ctx.fillStyle = gradient;
              this.ctx.beginPath();
              this.ctx.arc(led.x, led.y, glowRadius, 0, Math.PI * 2);
              this.ctx.fill();
            }

            // Lit LED
            this.ctx.fillStyle = `rgb(${litR}, ${litG}, ${litB})`;
          } else {
            // Dark LED
            this.ctx.fillStyle = `rgb(${darkR}, ${darkG}, ${darkB})`;
          }

          this.ctx.beginPath();
          this.ctx.arc(led.x, led.y, ledRadius, 0, Math.PI * 2);
          this.ctx.fill();
        }

        this.animationId = requestAnimationFrame((t) => this.render(t));
      }

      startAnimation() {
        if (this.animationId) {
          cancelAnimationFrame(this.animationId);
        }
        this.lastTime = 0;
        this.animationId = requestAnimationFrame((t) => this.render(t));
      }

      stopAnimation() {
        if (this.animationId) {
          cancelAnimationFrame(this.animationId);
          this.animationId = null;
        }
      }
    }

    // ============================================
    // Initialize
    // ============================================
    const ledScreen = new LEDScreen(CONFIG);

    // DOM Elements
    const editBtn = document.getElementById('editBtn');
    const modalOverlay = document.getElementById('modalOverlay');
    const textInput = document.getElementById('textInput');
    const saveBtn = document.getElementById('saveBtn');
    const cancelBtn = document.getElementById('cancelBtn');
    const speedSlider = document.getElementById('speedSlider');
    const speedValue = document.getElementById('speedValue');
    const glowSlider = document.getElementById('glowSlider');
    const glowValue = document.getElementById('glowValue');

    let currentText = 'Welcome to Bear Resort! \\\\ 欢迎光临小熊樂園！';

    // Initialize slider displays
    speedValue.textContent = scrollSpeed;
    glowValue.textContent = glowIntensity;
    speedSlider.value = scrollSpeed;
    glowSlider.value = glowIntensity;

    editBtn.addEventListener('click', () => {
      textInput.value = currentText;
      speedSlider.value = scrollSpeed;
      speedValue.textContent = scrollSpeed;
      glowSlider.value = glowIntensity;
      glowValue.textContent = glowIntensity;
      modalOverlay.classList.add('active');
      textInput.focus();
    });

    saveBtn.addEventListener('click', () => {
      currentText = textInput.value;
      scrollSpeed = parseInt(speedSlider.value);
      glowIntensity = parseInt(glowSlider.value);
      ledScreen.setText(currentText);
      modalOverlay.classList.remove('active');
    });

    cancelBtn.addEventListener('click', () => {
      modalOverlay.classList.remove('active');
    });

    modalOverlay.addEventListener('click', (e) => {
      if (e.target === modalOverlay) {
        modalOverlay.classList.remove('active');
      }
    });

    speedSlider.addEventListener('input', (e) => {
      speedValue.textContent = e.target.value;
    });

    glowSlider.addEventListener('input', (e) => {
      glowValue.textContent = e.target.value;
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modalOverlay.classList.contains('active')) {
        modalOverlay.classList.remove('active');
      }
      if (e.key === 'Enter' && e.ctrlKey && modalOverlay.classList.contains('active')) {
        saveBtn.click();
      }
    });
