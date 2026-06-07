const Submission = require('../models/Submission');
const PlagiarismReport = require('../models/PlagiarismReport');
const User = require('../models/User');
const logger = require('../config/logger');

// Basic list of english stop words to omit during vector parsing
const STOP_WORDS = new Set([
  'a', 'about', 'above', 'after', 'again', 'against', 'all', 'am', 'an', 'and', 'any', 'are', 'arent', 'as', 'at',
  'be', 'because', 'been', 'before', 'being', 'below', 'between', 'both', 'but', 'by', 'cant', 'cannot', 'could',
  'did', 'didnt', 'do', 'does', 'doesnt', 'doing', 'dont', 'down', 'during', 'each', 'few', 'for', 'from', 'further',
  'had', 'hadnt', 'has', 'hasnt', 'have', 'havent', 'having', 'he', 'hed', 'hell', 'hes', 'her', 'here', 'heres',
  'hers', 'herself', 'him', 'himself', 'his', 'how', 'hows', 'i', 'id', 'ill', 'im', 'ive', 'if', 'in', 'into',
  'is', 'isnt', 'it', 'its', 'itself', 'lets', 'me', 'more', 'most', 'mustnt', 'my', 'myself', 'no', 'nor', 'not',
  'of', 'off', 'on', 'once', 'only', 'or', 'other', 'ought', 'our', 'ours', 'ourselves', 'out', 'over', 'own',
  'same', 'shant', 'she', 'shed', 'shell', 'shes', 'should', 'shouldnt', 'so', 'some', 'such', 'than', 'that',
  'thats', 'the', 'their', 'theirs', 'them', 'themselves', 'then', 'there', 'theres', 'these', 'they', 'theyd',
  'theyll', 'theyre', 'theyve', 'this', 'those', 'through', 'to', 'too', 'under', 'until', 'up', 'very', 'was',
  'wasnt', 'we', 'wed', 'well', 'were', 'weve', 'werent', 'what', 'whats', 'when', 'whens', 'where', 'wheres',
  'which', 'while', 'who', 'whos', 'whom', 'why', 'whys', 'with', 'wont', 'would', 'wouldnt', 'you', 'youd',
  'youll', 'youre', 'youve', 'your', 'yours', 'yourself', 'yourselves'
]);

// Tokenizes raw text: splits to lowercase alphanumeric words and filters stop words
const tokenizeAndFilter = (text) => {
  if (!text) return [];
  const words = text.toLowerCase().match(/\b[a-z0-9]+\b/g) || [];
  return words.filter(word => !STOP_WORDS.has(word));
};

// Computes Term Frequency (TF) weights
const computeTF = (tokens) => {
  const tf = {};
  if (tokens.length === 0) return tf;
  
  tokens.forEach(token => {
    tf[token] = (tf[token] || 0) + 1;
  });
  
  // Normalize by dividing by total terms
  for (const token in tf) {
    tf[token] = tf[token] / tokens.length;
  }
  
  return tf;
};

// Computes Inverse Document Frequency (IDF)
const computeIDF = (documentsTokens) => {
  const idf = {};
  const N = documentsTokens.length;
  if (N === 0) return idf;

  documentsTokens.forEach(tokens => {
    const uniqueTokens = new Set(tokens);
    uniqueTokens.forEach(token => {
      idf[token] = (idf[token] || 0) + 1;
    });
  });

  for (const token in idf) {
    // IDF log calculation (using 1 + count to avoid divide-by-zero division)
    idf[token] = Math.log(N / (1 + idf[token])) + 1;
  }

  return idf;
};

// Computes dot product of TF-IDF vectors
const computeCosineSimilarity = (tfA, tfB, idf) => {
  const terms = new Set([...Object.keys(tfA), ...Object.keys(tfB)]);
  
  let dotProduct = 0;
  let magASquared = 0;
  let magBSquared = 0;

  terms.forEach(term => {
    const scoreIDF = idf[term] || 1;
    const valA = (tfA[term] || 0) * scoreIDF;
    const valB = (tfB[term] || 0) * scoreIDF;

    dotProduct += valA * valB;
    magASquared += valA * valA;
    magBSquared += valB * valB;
  });

  const magnitudeA = Math.sqrt(magASquared);
  const magnitudeB = Math.sqrt(magBSquared);

  if (magnitudeA === 0 || magnitudeB === 0) return 0;
  return dotProduct / (magnitudeA * magnitudeB);
};

// @desc    Perform TF-IDF + Cosine Similarity checking across all submissions for an assignment
exports.checkPlagiarism = async (targetSubmissionId) => {
  try {
    const targetSubmission = await Submission.findById(targetSubmissionId);
    if (!targetSubmission) {
      throw new Error(`Submission not found: ${targetSubmissionId}`);
    }

    const { assignment: assignmentId, content: targetContent } = targetSubmission;

    // Fetch all OTHER submissions for this assignment to compare against
    const otherSubmissions = await Submission.find({
      assignment: assignmentId,
      _id: { $ne: targetSubmissionId }
    }).populate('student', 'name');

    if (otherSubmissions.length === 0) {
      logger.info(`No other submissions found for comparison. Skipping plagiarism check.`);
      
      // Save report with 0 similarity score
      const report = await PlagiarismReport.findOneAndUpdate(
        { submission: targetSubmissionId },
        { similarityScore: 0, matches: [], checkedAt: new Date() },
        { upsert: true, new: true }
      );
      
      targetSubmission.plagiarismReport = report._id;
      await targetSubmission.save();
      return report;
    }

    // Tokenize target
    const targetTokens = tokenizeAndFilter(targetContent);
    const targetTF = computeTF(targetTokens);

    // Preprocess all other submissions
    const allDocsTokens = [targetTokens];
    const comparisonsData = [];

    otherSubmissions.forEach(sub => {
      const tokens = tokenizeAndFilter(sub.content);
      allDocsTokens.push(tokens);
      comparisonsData.push({
        submissionId: sub._id,
        studentName: sub.student?.name || 'Unknown User',
        tokens,
        tf: computeTF(tokens),
        rawContent: sub.content
      });
    });

    // Compute IDF based on the vocabulary of all documents
    const idfMap = computeIDF(allDocsTokens);

    const matches = [];
    let maxSimilarityScore = 0;

    comparisonsData.forEach(compareDoc => {
      const similarity = computeCosineSimilarity(targetTF, compareDoc.tf, idfMap);
      const similarityPercentage = Math.round(similarity * 100);

      if (similarityPercentage > maxSimilarityScore) {
        maxSimilarityScore = similarityPercentage;
      }

      // Flag matches higher than 15% similarity
      if (similarityPercentage > 15) {
        matches.push({
          matchedText: compareDoc.rawContent.substring(0, 150) + '...',
          comparedSubmissionId: compareDoc.submissionId,
          sourceStudentName: compareDoc.studentName,
          score: similarityPercentage
        });
      }
    });

    // Sort matches by similarity score descending
    matches.sort((a, b) => b.score - a.score);

    // Upsert plagiarism report
    const report = await PlagiarismReport.findOneAndUpdate(
      { submission: targetSubmissionId },
      {
        similarityScore: maxSimilarityScore,
        matches,
        checkedAt: new Date()
      },
      { upsert: true, new: true }
    );

    targetSubmission.plagiarismReport = report._id;
    await targetSubmission.save();

    logger.info(`Plagiarism check completed for submission ${targetSubmissionId}. Max Score: ${maxSimilarityScore}%`);
    return report;
  } catch (error) {
    logger.error('Plagiarism check failed: %O', error);
    throw error;
  }
};

// Export internal functions for unit tests when in test mode
if (process.env.NODE_ENV === 'test') {
  module.exports.tokenizeAndFilter = tokenizeAndFilter;
  module.exports.computeTF = computeTF;
  module.exports.computeIDF = computeIDF;
  module.exports.computeCosineSimilarity = computeCosineSimilarity;
}

