const vision = require('@google-cloud/vision');

// Initialize the Vision API client
// It automatically uses GOOGLE_APPLICATION_CREDENTIALS from . env
const client = new vision. ImageAnnotatorClient();

/**
 * Analyze an image using Google Cloud Vision API
 * @param {string} imageUrl - The URL of the image to analyze
 * @returns {Promise<string[]>} - Array of detected labels/tags
 */
const analyzeImage = async (imageUrl) => {
  try {
    console. log('Analyzing image with Google Vision API...');

    const request = {
      image: {
        source: {
          imageUri: imageUrl
        }
      }
    };

    // Perform label detection
    const [result] = await client. labelDetection(request);
    const labels = result.labelAnnotations;

    if (! labels || labels.length === 0) {
      console.log('No labels detected in image');
      return [];
    }

    // Filter by confidence and extract descriptions
    const tags = labels
      .filter(label => label.score >= 0.7) // 70% confidence threshold
      .slice(0, 15) // Top 15 tags
      .map(label => label. description.toLowerCase().trim());

    console.log(`Google Vision detected ${tags.length} tags: ${tags.join(', ')}`);
    return tags;

  } catch (error) {
    console.error('Google Vision API error:', error.message);
    // Don't throw - allow fallback to manual tags
    return [];
  }
};

/**
 * Perform safe search detection (optional - for content moderation)
 * @param {string} imageUrl - The URL of the image to analyze
 * @returns {Promise<Object>} - Safe search results
 */
const detectSafeSearch = async (imageUrl) => {
  try {
    const request = {
      image: {
        source: {
          imageUri: imageUrl
        }
      }
    };

    const [result] = await client.safeSearchDetection(request);
    const safeSearch = result.safeSearchAnnotation;

    return {
      adult: safeSearch.adult,
      spoof: safeSearch.spoof,
      medical: safeSearch.medical,
      violence: safeSearch.violence,
      racy: safeSearch.racy
    };

  } catch (error) {
    console.error('Safe search detection error:', error.message);
    return null;
  }
};

/**
 * Detect text in image (OCR - useful for lost item descriptions)
 * @param {string} imageUrl - The URL of the image to analyze
 * @returns {Promise<string>} - Detected text
 */
const detectText = async (imageUrl) => {
  try {
    const request = {
      image: {
        source: {
          imageUri: imageUrl
        }
      }
    };

    const [result] = await client.textDetection(request);
    const textAnnotations = result.textAnnotations;

    if (! textAnnotations || textAnnotations. length === 0) {
      return '';
    }

    // First result is the full text
    return textAnnotations[0].description. toLowerCase().trim();

  } catch (error) {
    console.error('Text detection error:', error. message);
    return '';
  }
};

module.exports = {
  analyzeImage,
  detectSafeSearch,
  detectText
};