const multer = require('multer');

// Configure multer for memory storage
const storage = multer.memoryStorage();

// File filter - only allow images
const fileFilter = (req, file, cb) => {
  if (file.mimetype.startsWith('image/')) {
    cb(null, true);
  } else {
    cb(new Error('Only image files are allowed!'), false);
  }
};

// Configure upload
const upload = multer({
  storage: storage,
  limits:  {
    fileSize: 5 * 1024 * 1024 // 5MB limit
  },
  fileFilter:  fileFilter
});

// Export the upload instance
module.exports = upload;