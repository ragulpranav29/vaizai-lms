process.env.NODE_ENV = 'test';
const {
  tokenizeAndFilter,
  computeTF,
  computeIDF,
  computeCosineSimilarity
} = require('../services/plagiarism.service');

describe('Plagiarism Service Unit Tests', () => {
  describe('tokenizeAndFilter', () => {
    it('should split text into lowercase words and remove stop words', () => {
      const text = 'The quick brown fox jumps over the lazy dog. This is an LMS.';
      const tokens = tokenizeAndFilter(text);
      
      // Stop words like 'the', 'over', 'this', 'is', 'an' should be filtered out.
      expect(tokens).toContain('quick');
      expect(tokens).toContain('brown');
      expect(tokens).toContain('fox');
      expect(tokens).toContain('jumps');
      expect(tokens).toContain('lazy');
      expect(tokens).toContain('dog');
      expect(tokens).toContain('lms');
      
      expect(tokens).not.toContain('the');
      expect(tokens).not.toContain('over');
      expect(tokens).not.toContain('this');
      expect(tokens).not.toContain('is');
      expect(tokens).not.toContain('an');
    });

    it('should handle empty or null input gracefully', () => {
      expect(tokenizeAndFilter('')).toEqual([]);
      expect(tokenizeAndFilter(null)).toEqual([]);
      expect(tokenizeAndFilter(undefined)).toEqual([]);
    });
  });

  describe('computeTF', () => {
    it('should correctly compute normalized term frequency', () => {
      const tokens = ['react', 'node', 'react', 'javascript'];
      const tf = computeTF(tokens);
      
      // Total tokens = 4
      // 'react' count = 2 -> 2/4 = 0.5
      // 'node' count = 1 -> 1/4 = 0.25
      // 'javascript' count = 1 -> 1/4 = 0.25
      expect(tf['react']).toBe(0.5);
      expect(tf['node']).toBe(0.25);
      expect(tf['javascript']).toBe(0.25);
    });

    it('should return empty object for empty tokens list', () => {
      expect(computeTF([])).toEqual({});
    });
  });

  describe('computeIDF', () => {
    it('should compute IDF values for vocabulary terms across documents', () => {
      const doc1 = ['react', 'node', 'express'];
      const doc2 = ['react', 'redux', 'client'];
      const docs = [doc1, doc2];
      
      const idf = computeIDF(docs);
      
      // Total docs N = 2
      // 'react' appears in 2 docs -> idf = ln(2 / (1 + 2)) + 1 = ln(2/3) + 1 ≈ -0.405 + 1 = 0.595
      // 'node' appears in 1 doc -> idf = ln(2 / (1 + 1)) + 1 = ln(1) + 1 = 1
      expect(idf['node']).toBe(1);
      expect(idf['react']).toBeCloseTo(Math.log(2 / 3) + 1, 5);
    });
  });

  describe('computeCosineSimilarity', () => {
    it('should calculate accurate cosine similarity score between vectors', () => {
      const tfA = { react: 0.5, node: 0.5 };
      const tfB = { react: 0.5, node: 0.5 };
      const idf = { react: 1, node: 1 };
      
      // Since vectors are identical, similarity should be 1.0 (perfect match)
      const sim = computeCosineSimilarity(tfA, tfB, idf);
      expect(sim).toBeCloseTo(1.0, 5);
    });

    it('should return 0 when there are no matching terms', () => {
      const tfA = { react: 1.0 };
      const tfB = { python: 1.0 };
      const idf = { react: 1, python: 1 };
      
      const sim = computeCosineSimilarity(tfA, tfB, idf);
      expect(sim).toBe(0);
    });

    it('should return correct similarity for partial matches', () => {
      const tfA = { react: 1.0, node: 0.0 };
      const tfB = { react: 0.5, node: 0.5 };
      const idf = { react: 1, node: 1 };
      
      // Vector A = [1.0, 0.0]
      // Vector B = [0.5, 0.5]
      // Dot product = 1.0 * 0.5 + 0.0 * 0.5 = 0.5
      // Mag A = sqrt(1.0^2 + 0.0^2) = 1.0
      // Mag B = sqrt(0.5^2 + 0.5^2) = sqrt(0.5) ≈ 0.707
      // Sim = 0.5 / (1.0 * 0.707) ≈ 0.707
      const sim = computeCosineSimilarity(tfA, tfB, idf);
      expect(sim).toBeCloseTo(0.7071, 4);
    });
  });
});
