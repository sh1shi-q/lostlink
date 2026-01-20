const Item = require('../models/Item');
const Match = require('../models/Match');

/**
 * Calculate Jaccard similarity between two arrays of tags
 * @param {string[]} tags1 - First array of tags
 * @param {string[]} tags2 - Second array of tags
 * @returns {number} - Similarity score (0.0 to 1.0)
 */
const calculateTagSimilarity = (tags1, tags2) => {
    if (! tags1.length || !tags2.length) return 0;

    const set1 = new Set(tags1. map(t => t.toLowerCase()));
    const set2 = new Set(tags2.map(t => t. toLowerCase()));

    // Count matching tags
    let matches = 0;
    set1.forEach(tag => {
        if (set2.has(tag)) matches++;
    });

    // Calculate Jaccard similarity
    const union = new Set([...set1, ...set2]);
    const similarity = matches / union.size;

    return similarity;
};

/**
 * Calculate overlap similarity (more forgiving than Jaccard)
 * @param {string[]} tags1 
 * @param {string[]} tags2 
 * @returns {number} - Similarity score (0.0 to 1.0)
 */
const calculateOverlapSimilarity = (tags1, tags2) => {
    if (!tags1.length || !tags2.length) return 0;

    const set1 = new Set(tags1.map(t => t.toLowerCase()));
    const set2 = new Set(tags2.map(t => t.toLowerCase()));

    // Count matching tags
    let matches = 0;
    set1.forEach(tag => {
        if (set2.has(tag)) matches++;
    });

    // Overlap coefficient:  matches / min(set1, set2)
    const similarity = matches / Math.min(set1.size, set2.size);

    return similarity;
};

/**
 * Find matching tags between two items
 * @param {string[]} tags1 
 * @param {string[]} tags2 
 * @returns {string[]} - Array of matching tags
 */
const findMatchingTags = (tags1, tags2) => {
    const set1 = new Set(tags1.map(t => t.toLowerCase()));
    const set2 = new Set(tags2.map(t => t.toLowerCase()));

    const matching = [];
    set1.forEach(tag => {
        if (set2.has(tag)) matching.push(tag);
    });

    return matching;
};

/**
 * Find potential matches for a found item with improved scoring
 * @param {Object} foundItem - The found item to match
 * @returns {Promise<Array>} - Array of potential matches
 */
const findMatchesForFoundItem = async (foundItem) => {
    try {
        console.log(`Finding matches for found item: ${foundItem._id}`);

        // Find all active lost items in the same category
        const lostItems = await Item.find({
            type: 'lost',
            status: 'active',
            category: foundItem. category,
            _id: { $ne: foundItem._id } // Exclude the found item itself
        }).populate('user', 'name email phone');

        console.log(`Found ${lostItems.length} lost items in category "${foundItem.category}"`);

        if (lostItems.length === 0) {
            return [];
        }

        const potentialMatches = [];

        // Check each lost item for similarity
        for (const lostItem of lostItems) {
            // Calculate both similarity metrics
            const jaccardSim = calculateTagSimilarity(
                foundItem.imageTags || [],
                lostItem.imageTags || []
            );

            const overlapSim = calculateOverlapSimilarity(
                foundItem.imageTags || [],
                lostItem.imageTags || []
            );

            // Use the higher of the two metrics for better matching
            const similarity = Math.max(jaccardSim, overlapSim);

            // Category match bonus (10%)
            const categoryBonus = 0.1;

            // AI-detected tags get higher weight (10% bonus)
            const aiTagBonus = (foundItem.imageTags && foundItem.imageTags.length > 0) ? 0.1 : 0;

            // Combined similarity score
            const totalScore = Math.min(1, similarity + categoryBonus + aiTagBonus);

            // Lower threshold for AI-detected tags (30%), higher for manual tags (50%)
            const threshold = (foundItem.imageTags && foundItem.imageTags.length > 0) ? 0.3 : 0.5;

            if (totalScore > threshold) {
                const matchingTags = findMatchingTags(
                    foundItem.imageTags || [],
                    lostItem.imageTags || []
                );

                potentialMatches. push({
                    lostItem: lostItem._id,
                    foundItem: foundItem._id,
                    visualSimilarity: totalScore,
                    matchingTags: matchingTags
                });

                console.log(`Found match: ${lostItem._id} (${(totalScore * 100).toFixed(0)}% similar, ${matchingTags.length} matching tags:  ${matchingTags.join(', ')})`);
            }
        }

        if (potentialMatches.length === 0) {
            console.log('No potential matches found above threshold');
        }

        return potentialMatches;

    } catch (error) {
        console.error('Error in findMatchesForFoundItem:', error);
        throw error;
    }
};

/**
 * Create matches in database
 * @param {Array} matches - Array of match objects
 * @returns {Promise<Array>} - Created match documents
 */
const createMatches = async (matches) => {
    try {
        if (matches.length === 0) {
            return [];
        }

        // Check for existing matches to avoid duplicates
        const newMatches = [];

        for (const match of matches) {
            const existingMatch = await Match.findOne({
                lostItem: match.lostItem,
                foundItem: match. foundItem
            });

            if (! existingMatch) {
                newMatches.push(match);
            } else {
                console.log(`ℹMatch already exists: ${match.lostItem} <-> ${match.foundItem}`);
            }
        }

        if (newMatches.length === 0) {
            console.log('All matches already exist in database');
            return [];
        }

        const createdMatches = await Match. insertMany(newMatches);
        console.log(`Created ${createdMatches.length} new matches`);

        return createdMatches;

    } catch (error) {
        console.error('Error creating matches:', error);
        throw error;
    }
};

/**
 * Process found item and create matches
 * @param {Object} foundItem - The found item
 * @returns {Promise<Array>} - Created matches
 */
const processFoundItem = async (foundItem) => {
    try {
        console.log(`Processing found item for matching: ${foundItem.title}`);

        const potentialMatches = await findMatchesForFoundItem(foundItem);

        if (potentialMatches. length === 0) {
            console.log('No potential matches found');
            return [];
        }

        console.log(`Found ${potentialMatches.length} potential matches`);
        const createdMatches = await createMatches(potentialMatches);

        console.log(`Matching complete:  ${createdMatches.length} new matches created`);

        return createdMatches;

    } catch (error) {
        console.error('Error in processFoundItem:', error);
        return [];
    }
};

module.exports = {
    calculateTagSimilarity,
    calculateOverlapSimilarity,
    findMatchingTags,
    findMatchesForFoundItem,
    createMatches,
    processFoundItem
};