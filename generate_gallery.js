const fs = require('fs');
const path = require('path');

const IMAGES_DIR = path.join(__dirname, 'assets', 'images');
const GALLERY_JSON = path.join(__dirname, 'assets', 'gallery.json');
const SUPPORTED_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.svg']);

function cleanTitle(filename) {
  const name = path.parse(filename).name;
  return name
    .split(/[-_]/)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(' ');
}

function inferCategory(title) {
  const lower = title.toLowerCase();
  if (lower.includes('frame') || lower.includes('photo')) return 'Photo Frames';
  if (lower.includes('nameplate') || lower.includes('door')) return 'Nameplates';
  if (lower.includes('trophy') || lower.includes('medal') || lower.includes('award')) return 'Medals & Trophies';
  if (lower.includes('book') || lower.includes('album')) return 'Photo Books';
  if (lower.includes('desk') || lower.includes('office')) return 'Desk & Office';
  if (lower.includes('anniversary') || lower.includes('gift')) return 'Anniversary Gifts';
  return 'Custom Gifts';
}

function loadGalleryItems() {
  if (!fs.existsSync(GALLERY_JSON)) return [];
  try {
    return JSON.parse(fs.readFileSync(GALLERY_JSON, 'utf8')) || [];
  } catch (error) {
    console.error(`Unable to read ${GALLERY_JSON}:`, error.message);
    return [];
  }
}

function saveGalleryItems(items) {
  fs.writeFileSync(GALLERY_JSON, JSON.stringify(items, null, 2), 'utf8');
}

function generateGallery() {
  if (!fs.existsSync(IMAGES_DIR)) {
    console.error(`Directory not found: ${IMAGES_DIR}`);
    process.exit(1);
  }

  const existingItems = loadGalleryItems();
  const existingImages = new Set(existingItems.map((item) => item.image).filter(Boolean));
  const imageFiles = fs.readdirSync(IMAGES_DIR).sort();
  let addedCount = 0;

  imageFiles.forEach((filename) => {
    const ext = path.extname(filename).toLowerCase();
    if (!SUPPORTED_EXTENSIONS.has(ext)) return;

    const relPath = path.posix.join('assets', 'images', filename.replace(/\\/g, '/'));
    if (existingImages.has(relPath)) return;

    const title = cleanTitle(filename);
    const category = inferCategory(title);
    const newItem = {
      id: `item-auto-${existingItems.length + 1}`,
      title,
      category,
      image: relPath,
      fallbackImage: relPath,
      subtitle: `Handcrafted ${category}`,
      description: `Personalized 3D printed & engraved ${title.toLowerCase()}.`,
      tag: 'New Asset',
    };

    existingItems.push(newItem);
    existingImages.add(relPath);
    addedCount += 1;
  });

  saveGalleryItems(existingItems);
  console.log(`Successfully updated gallery.json! Added ${addedCount} new images. Total catalog items: ${existingItems.length}`);
}

generateGallery();
