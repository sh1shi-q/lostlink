const Item = require('../models/Item');
const { uploadImage, deleteImage } = require('../services/cloudinary');
const { analyzeImage } = require('../services/googleVision');
const { processFoundItem } = require('../services/matching');

// @desc    Create new item (lost or found)
// @route   POST /api/items
// @access  Private
exports.createItem = async (req, res) => {
  try {
    const { title, description, category, type, location, tags } = req.body;
    
    // Validate required fields
    if (!title || !description || ! category || !type || !location) {
      return res.status(400).json({
        success: false,
        message: 'Please provide all required fields'
      });
    }

    // Validate image
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'Please upload an image'
      });
    }

    // Upload image to Cloudinary
    console.log('📤 Uploading image to Cloudinary...');
    const imageData = await uploadImage(req.file. buffer, 'lostlink-items');
    console.log('✅ Image uploaded to Cloudinary');

    // Analyze image with Google Vision API
    console.log('🤖 Analyzing image.. .');
    let imageTags = [];
    
    try {
      // Try Google Vision first
      const aiTags = await analyzeImage(imageData.url);
      if (aiTags && aiTags.length > 0) {
        imageTags = aiTags;
        console.log(`✅ Using AI-detected tags: ${imageTags.join(', ')}`);
      }
    } catch (error) {
      console.error('⚠️  Google Vision analysis failed:', error.message);
    }

    // Fallback to manual tags if AI didn't work
    if (imageTags.length === 0 && tags) {
      imageTags = tags.split(',').map(tag => tag.toLowerCase().trim());
      console.log(`📝 Using manual tags: ${imageTags.join(', ')}`);
    }

    // If still no tags, generate from title and description
    if (imageTags.length === 0) {
      const titleWords = title.toLowerCase().split(/\s+/).slice(0, 3);
      const descWords = description.toLowerCase().split(/\s+/).slice(0, 2);
      imageTags = [... titleWords, ...descWords]. filter(tag => tag.length > 2);
      console.log(`🔍 Generated tags from title/description: ${imageTags.join(', ')}`);
    }

    // Create item
    const item = await Item.create({
      title,
      description,
      category,
      type,
      location,
      imageUrl: imageData.url,
      imagePublicId: imageData.publicId,
      imageTags,
      user: req.user._id
    });

    // Populate user info
    await item.populate('user', 'name email phone');

    // If this is a found item, trigger matching
    if (type === 'found') {
      console.log('🔍 This is a found item, searching for matches...');
      // Run matching in background (don't wait)
      processFoundItem(item).catch(err => {
        console.error('Matching error:', err);
      });
    }

    res.status(201).json({
      success: true,
      message: 'Item posted successfully',
      item
    });

  } catch (error) {
    console.error('Create item error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while creating item',
      error: error.message
    });
  }
};

// @desc    Get all items (with filters)
// @route   GET /api/items
// @access  Public
exports.getItems = async (req, res) => {
  try {
    const { type, category, status, search } = req.query;

    // Build query
    const query = {};

    if (type) query.type = type;
    if (category) query.category = category;
    if (status) query.status = status;

    // Search in title and description
    if (search) {
      query.$or = [
        { title:  { $regex: search, $options: 'i' } },
        { description: { $regex:  search, $options: 'i' } }
      ];
    }

    const items = await Item.find(query)
      .populate('user', 'name email phone')
      .sort('-createdAt');

    res.json({
      success: true,
      count: items.length,
      items
    });

  } catch (error) {
    console.error('Get items error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching items',
      error:  error.message
    });
  }
};

// @desc    Get single item by ID
// @route   GET /api/items/:id
// @access  Public
exports.getItem = async (req, res) => {
  try {
    const item = await Item.findById(req.params.id)
      .populate('user', 'name email phone');

    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Item not found'
      });
    }

    res.json({
      success: true,
      item
    });

  } catch (error) {
    console.error('Get item error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching item',
      error: error.message
    });
  }
};

// @desc    Get current user's items
// @route   GET /api/items/my/items
// @access  Private
exports.getMyItems = async (req, res) => {
  try {
    const items = await Item.find({ user: req.user._id })
      .sort('-createdAt');

    res.json({
      success: true,
      count: items.length,
      items
    });

  } catch (error) {
    console.error('Get my items error:', error);
    res.status(500).json({
      success: false,
      message:  'Server error while fetching your items',
      error: error. message
    });
  }
};

// @desc    Update item
// @route   PUT /api/items/:id
// @access  Private
exports.updateItem = async (req, res) => {
  try {
    let item = await Item.findById(req.params.id);

    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Item not found'
      });
    }

    // Check ownership
    if (item.user. toString() !== req.user._id.toString() && req.user. role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this item'
      });
    }

    // Update fields
    const { title, description, location, status } = req.body;
    
    if (title) item.title = title;
    if (description) item.description = description;
    if (location) item.location = location;
    if (status) item.status = status;

    await item.save();
    await item.populate('user', 'name email phone');

    res.json({
      success: true,
      message: 'Item updated successfully',
      item
    });

  } catch (error) {
    console.error('Update item error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while updating item',
      error: error. message
    });
  }
};

// @desc    Delete item
// @route   DELETE /api/items/:id
// @access  Private
exports.deleteItem = async (req, res) => {
  try {
    const item = await Item.findById(req.params.id);

    if (!item) {
      return res.status(404).json({
        success: false,
        message: 'Item not found'
      });
    }

    // Check ownership
    if (item. user.toString() !== req.user._id.toString() && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete this item'
      });
    }

    // Delete image from Cloudinary
    if (item.imagePublicId) {
      try {
        await deleteImage(item.imagePublicId);
        console.log('Image deleted from Cloudinary');
      } catch (error) {
        console.error('Failed to delete image from Cloudinary:', error);
      }
    }

    await item.deleteOne();

    res.json({
      success: true,
      message: 'Item deleted successfully'
    });

  } catch (error) {
    console.error('Delete item error:', error);
    res.status(500).json({
      success: false,
      message:  'Server error while deleting item',
      error: error.message
    });
  }
};