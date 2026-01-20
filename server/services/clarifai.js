// const { ClarifaiStub, grpc } = require("clarifai-nodejs-grpc");

// // Set up Clarifai client
// const stub = ClarifaiStub.grpc();
// const metadata = new grpc.Metadata();
// metadata.set("authorization", "Key " + process.env.CLARIFAI_API_KEY);

// // const USER_ID = process.env.CLARIFAI_USER_ID;
// // const APP_ID = process.env.CLARIFAI_APP_ID;
// // const MODEL_ID = 'aaa03c23b3724a16a56b629203edc62c';  // General image recognition model

// const USER_ID = 'clarifai';  // Use Clarifai's public models
// const APP_ID = 'main';       // Clarifai's main app with pre-trained models
// const MODEL_ID = 'aaa03c23b3724a16a56b629203edc62c';  // General image recognition
// /**
//  * Analyze image and extract tags using Clarifai
//  * @param {string} imageUrl - URL of the image to analyze
//  * @returns {Promise<string[]>} - Array of tags
//  */
// const analyzeImage = async (imageUrl) => {
//   try {
//     console.log('Analyzing image with Clarifai...');
    
//     const response = await new Promise((resolve, reject) => {
//       stub.PostModelOutputs(
//         {
//           user_app_id: {
//             user_id: USER_ID,
//             app_id:  APP_ID
//           },
//           model_id: MODEL_ID,
//           inputs: [
//             {
//               data: {
//                 image: {
//                   url: imageUrl
//                 }
//               }
//             }
//           ]
//         },
//         metadata,
//         (err, response) => {
//           if (err) {
//             console.error('gRPC error:', err);
//             reject(err);
//           } else {
//             resolve(response);
//           }
//         }
//       );
//     });

//     // Check for errors in response
//     if (response.status. code !== 10000) {
//       throw new Error(`Clarifai API error: ${response.status.description}`);
//     }

//     // Extract concepts (tags) with high confidence
//     const concepts = response. outputs[0].data.concepts;
//     const tags = concepts
//       .filter(concept => concept.value > 0.85)  // Only keep tags with >85% confidence
//       .slice(0, 10)  // Take top 10 tags
//       .map(concept => concept.name. toLowerCase());

//     console.log(`Clarifai analyzed image:  ${tags.length} tags found`);
//     console.log(`Tags: ${tags. join(', ')}`);
    
//     return tags;

//   } catch (error) {
//     console.error('Clarifai analyzeImage error:', error);
//     throw new Error('Failed to analyze image');
//   }
// };

// module.exports = {
//   analyzeImage
// };



// Clarifai temporarily disabled - using manual tags instead
const analyzeImage = async (imageUrl) => {
  console.log('ℹ️  AI analysis skipped - using manual tags');
  return [];
};

module.exports = {
  analyzeImage
};