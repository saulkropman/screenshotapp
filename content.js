// Listen for messages from popup
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'captureFullPage') {
    captureFullPageScreenshot()
      .then(() => {
        sendResponse({ success: true });
      })
      .catch(error => {
        console.error('Capture error:', error);
        sendResponse({ success: false, error: error.message });
      });
    return true; // Keep the message channel open for async response
  }
});

async function captureFullPageScreenshot() {
  try {
    // Store original scroll position
    const originalScrollX = window.scrollX;
    const originalScrollY = window.scrollY;

    // Scroll to top first to ensure we start from the beginning
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
    await new Promise(resolve => setTimeout(resolve, 200));

    // Get page dimensions
    const pageWidth = Math.max(
      document.body.scrollWidth,
      document.documentElement.scrollWidth,
      document.body.offsetWidth,
      document.documentElement.offsetWidth,
      document.body.clientWidth,
      document.documentElement.clientWidth
    );

    const pageHeight = Math.max(
      document.body.scrollHeight,
      document.documentElement.scrollHeight,
      document.body.offsetHeight,
      document.documentElement.offsetHeight,
      document.body.clientHeight,
      document.documentElement.clientHeight
    );

    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;

    // Calculate how many screenshots we need
    const cols = Math.ceil(pageWidth / viewportWidth);
    const rows = Math.ceil(pageHeight / viewportHeight);
    const totalScreenshots = cols * rows;

    console.log(`Page size: ${pageWidth}x${pageHeight}`);
    console.log(`Viewport: ${viewportWidth}x${viewportHeight}`);
    console.log(`Grid: ${cols}x${rows} (${totalScreenshots} screenshots)`);

    updateProgress(0, 'Preparing to capture...');

    // Capture screenshots
    const screenshots = [];
    let captureCount = 0;

    for (let row = 0; row < rows; row++) {
      for (let col = 0; col < cols; col++) {
        const x = col * viewportWidth;
        const y = row * viewportHeight;

        console.log(`Scrolling to position (${x}, ${y}) for screenshot ${captureCount + 1}/${totalScreenshots}`);

        // Scroll to position using instant behavior
        window.scrollTo({
          top: y,
          left: x,
          behavior: 'instant'
        });

        // Wait longer for scroll to complete and content to render
        await new Promise(resolve => setTimeout(resolve, 300));

        // Verify scroll position
        const actualX = window.scrollX;
        const actualY = window.scrollY;
        console.log(`Actual scroll position: (${actualX}, ${actualY})`);

        // Capture screenshot via background script
        const screenshot = await captureVisibleTab();

        screenshots.push({
          data: screenshot,
          x: actualX,
          y: actualY,
          col: col,
          row: row
        });

        captureCount++;
        const progress = Math.round((captureCount / totalScreenshots) * 80); // 80% for capturing
        updateProgress(progress, `Capturing ${captureCount}/${totalScreenshots}`);
      }
    }

    console.log(`Captured ${screenshots.length} screenshots, now stitching...`);

    // Restore original scroll position
    window.scrollTo({ top: originalScrollY, left: originalScrollX, behavior: 'instant' });

    updateProgress(85, 'Stitching images...');

    // Stitch screenshots together
    const finalImage = await stitchScreenshots(screenshots, pageWidth, pageHeight, viewportWidth, viewportHeight);

    updateProgress(95, 'Preparing download...');

    // Download the image
    downloadImage(finalImage);

    updateProgress(100, 'Complete!');

    return true;
  } catch (error) {
    console.error('Error in captureFullPageScreenshot:', error);
    throw error;
  }
}

async function captureVisibleTab() {
  return new Promise((resolve, reject) => {
    chrome.runtime.sendMessage({ action: 'captureTab' }, response => {
      if (response && response.dataUrl) {
        resolve(response.dataUrl);
      } else {
        reject(new Error('Failed to capture tab'));
      }
    });
  });
}

async function stitchScreenshots(screenshots, pageWidth, pageHeight, viewportWidth, viewportHeight) {
  // Create a canvas for the full page
  const canvas = document.createElement('canvas');
  canvas.width = pageWidth;
  canvas.height = pageHeight;
  const ctx = canvas.getContext('2d');

  // Fill with white background
  ctx.fillStyle = 'white';
  ctx.fillRect(0, 0, pageWidth, pageHeight);

  console.log(`Stitching ${screenshots.length} screenshots into ${pageWidth}x${pageHeight} canvas`);

  // Load and draw all screenshots
  for (let i = 0; i < screenshots.length; i++) {
    const screenshot = screenshots[i];
    const img = await loadImage(screenshot.data);

    console.log(`Drawing screenshot ${i + 1}: position (${screenshot.x}, ${screenshot.y}), size ${img.width}x${img.height}`);

    const sx = 0; // source x
    const sy = 0; // source y
    const sw = Math.min(img.width, pageWidth - screenshot.x); // source width
    const sh = Math.min(img.height, pageHeight - screenshot.y); // source height
    const dx = screenshot.x; // destination x
    const dy = screenshot.y; // destination y

    ctx.drawImage(img, sx, sy, sw, sh, dx, dy, sw, sh);
  }

  console.log('Stitching complete, converting to PNG');

  // Convert canvas to data URL
  return canvas.toDataURL('image/png');
}

function loadImage(dataUrl) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = dataUrl;
  });
}

function downloadImage(dataUrl) {
  const link = document.createElement('a');
  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  link.download = `screenshot-${timestamp}.png`;
  link.href = dataUrl;
  link.click();
}

function updateProgress(progress, message) {
  chrome.runtime.sendMessage({
    action: 'updateProgress',
    progress: progress,
    message: message
  });
}
