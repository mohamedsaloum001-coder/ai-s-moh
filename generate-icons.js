const sharp = require('sharp');
const fs = require('fs');
const path = require('path');

const inputPath = path.join(__dirname, 'icons', 'ai-logo.png');
const outputDir = path.join(__dirname, 'icons');

// Check if input file exists
if (!fs.existsSync(inputPath)) {
  console.error('ai-logo.png not found in icons folder');
  process.exit(1);
}

async function generateIcons() {
  try {
    // Generate 192x192 icon
    await sharp(inputPath)
      .resize(192, 192, {
        fit: 'contain',
        background: { r: 0, g: 0, b: 0, alpha: 1 } // Black background
      })
      .png()
      .toFile(path.join(outputDir, 'icon-192.png'));

    console.log('Generated icon-192.png');

    // Generate 512x512 icon
    await sharp(inputPath)
      .resize(512, 512, {
        fit: 'contain',
        background: { r: 0, g: 0, b: 0, alpha: 1 } // Black background
      })
      .png()
      .toFile(path.join(outputDir, 'icon-512.png'));

    console.log('Generated icon-512.png');
    console.log('Icon generation complete!');
  } catch (error) {
    console.error('Error generating icons:', error);
  }
}

generateIcons();