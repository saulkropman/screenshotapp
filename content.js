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

        // Scroll to position
        window.scrollTo(x, y);

        // Wait for scroll to complete and content to render
        await new Promise(resolve => setTimeout(resolve, 100));

        // Capture screenshot via background script
        const screenshot = await captureVisibleTab();

        screenshots.push({
          data: screenshot,
          x: x,
          y: y,
          col: col,
          row: row
        });

        captureCount++;
        const progress = Math.round((captureCount / totalScreenshots) * 80); // 80% for capturing
        updateProgress(progress, `Capturing... ${captureCount}/${totalScreenshots}`);
      }
    }

    // Restore original scroll position
    window.scrollTo(originalScrollX, originalScrollY);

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

  // Load and draw all screenshots
  for (const screenshot of screenshots) {
    const img = await loadImage(screenshot.data);

    const sx = 0; // source x
    const sy = 0; // source y
    const sw = Math.min(viewportWidth, pageWidth - screenshot.x); // source width
    const sh = Math.min(viewportHeight, pageHeight - screenshot.y); // source height
    const dx = screenshot.x; // destination x
    const dy = screenshot.y; // destination y

    ctx.drawImage(img, sx, sy, sw, sh, dx, dy, sw, sh);
  }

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
