// Listen for messages from content script
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (message.action === 'captureTab') {
    // Capture the visible tab
    chrome.tabs.captureVisibleTab(null, { format: 'png' }, (dataUrl) => {
      if (chrome.runtime.lastError) {
        console.error('Capture error:', chrome.runtime.lastError);
        sendResponse({ error: chrome.runtime.lastError.message });
      } else {
        sendResponse({ dataUrl: dataUrl });
      }
    });
    return true; // Keep the message channel open for async response
  }

  if (message.action === 'updateProgress') {
    // Forward progress updates to popup
    chrome.runtime.sendMessage(message);
  }
});

// Handle extension installation
chrome.runtime.onInstalled.addListener(() => {
  console.log('Full Page Screenshot extension installed');
});
