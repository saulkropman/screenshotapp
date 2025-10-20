# Full Page Screenshot - Chrome Extension

A Chrome extension that captures full-page screenshots of any webpage, including content that extends beyond the visible viewport.

## Features

- Captures entire web pages, not just the visible area
- Automatic scrolling and image stitching
- Clean, modern UI with progress indication
- Downloads screenshots as PNG files
- Works on any website

## Installation

### Install from Source (Developer Mode)

1. Download or clone this repository to your local machine

2. Open Google Chrome and navigate to `chrome://extensions/`

3. Enable "Developer mode" by toggling the switch in the top-right corner

4. Click "Load unpacked" button

5. Select the folder containing the extension files (the folder with manifest.json)

6. The extension should now appear in your extensions list and toolbar

## Usage

1. Navigate to any webpage you want to capture

2. Click the Full Page Screenshot extension icon in your Chrome toolbar

3. In the popup, click the "Capture Screenshot" button

4. Wait while the extension:
   - Scrolls through the entire page
   - Captures multiple screenshots
   - Stitches them together

5. The screenshot will automatically download as a PNG file

## How It Works

The extension works by:

1. Calculating the total dimensions of the webpage
2. Determining how many viewport-sized screenshots are needed
3. Systematically scrolling through the page and capturing each section
4. Stitching all screenshots together on an HTML5 canvas
5. Converting the final image to PNG and triggering a download

## File Structure

```
screenshotapp/
├── manifest.json       # Extension configuration
├── popup.html         # Extension popup UI
├── popup.js           # Popup logic and user interaction
├── content.js         # Page screenshot capture logic
├── background.js      # Service worker for tab capture
├── styles.css         # Popup styling
├── icon16.png         # Extension icon (16x16)
├── icon48.png         # Extension icon (48x48)
├── icon128.png        # Extension icon (128x128)
└── README.md          # This file
```

## Permissions

The extension requires the following permissions:

- `activeTab` - To access the current tab's content
- `scripting` - To inject the screenshot capture script
- `downloads` - To save the screenshot file

## Browser Compatibility

This extension is designed for Google Chrome and Chromium-based browsers (Edge, Brave, etc.) using Manifest V3.

## Troubleshooting

**Extension doesn't capture the full page:**
- Some websites use dynamic loading or infinite scroll, which may not be fully captured
- Try scrolling through the page manually first, then capture

**Download doesn't start:**
- Check that Chrome has permission to download files
- Ensure popup blockers aren't interfering

**Extension icon doesn't appear:**
- Make sure Developer mode is enabled
- Try removing and re-adding the extension
- Check the Chrome extensions page for any errors

## Development

To modify the extension:

1. Make your changes to the source files
2. Go to `chrome://extensions/`
3. Click the refresh icon on the extension card
4. Test your changes

## License

This project is open source and available for personal and commercial use.

## Contributing

Contributions, issues, and feature requests are welcome!
