document.addEventListener('DOMContentLoaded', function() {
  const captureBtn = document.getElementById('captureBtn');
  const status = document.getElementById('status');
  const btnText = document.getElementById('btnText');
  const progressBar = document.getElementById('progress');
  const progressFill = document.getElementById('progressFill');

  captureBtn.addEventListener('click', async function() {
    try {
      // Disable button during capture
      captureBtn.disabled = true;
      btnText.textContent = 'Capturing...';
      status.textContent = 'Initializing screenshot capture...';
      status.className = 'status info';
      progressBar.style.display = 'block';
      progressFill.style.width = '0%';

      // Get the active tab
      const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

      // Ensure content script is loaded by injecting it
      try {
        await chrome.scripting.executeScript({
          target: { tabId: tab.id },
          files: ['content.js']
        });
      } catch (err) {
        // Content script may already be loaded, that's okay
        console.log('Content script injection:', err.message);
      }

      // Wait a brief moment for the script to initialize
      await new Promise(resolve => setTimeout(resolve, 100));

      // Send message to content script to start capture
      const response = await chrome.tabs.sendMessage(tab.id, { action: 'captureFullPage' });

      if (response.success) {
        status.textContent = 'Screenshot captured successfully!';
        status.className = 'status success';
        progressFill.style.width = '100%';

        // Reset button after delay
        setTimeout(() => {
          captureBtn.disabled = false;
          btnText.textContent = 'Capture Screenshot';
          status.textContent = '';
          progressBar.style.display = 'none';
        }, 2000);
      } else {
        throw new Error(response.error || 'Failed to capture screenshot');
      }
    } catch (error) {
      console.error('Screenshot error:', error);
      status.textContent = `Error: ${error.message}`;
      status.className = 'status error';
      captureBtn.disabled = false;
      btnText.textContent = 'Capture Screenshot';
      progressBar.style.display = 'none';
    }
  });

  // Listen for progress updates
  chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
    if (message.action === 'updateProgress') {
      progressFill.style.width = message.progress + '%';
      status.textContent = message.message || 'Capturing...';
    }
  });
});
