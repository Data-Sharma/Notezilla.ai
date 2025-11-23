import { GoogleGenerativeAI } from '@google/generative-ai';

const API_KEY = import.meta.env.VITE_GEMINI_API_KEY;

if (!API_KEY) {
  console.warn('Gemini API key not found. AI features will be disabled.');
}

const genAI = API_KEY ? new GoogleGenerativeAI(API_KEY) : null;
const model = genAI ? genAI.getGenerativeModel({ model: 'gemini-1.5-flash' }) : null;

/**
 * Generate a summary of the note content
 */
export const summarizeNote = async (content) => {
  if (!model || !content?.trim()) return null;

  try {
    const prompt = `Summarize the following note in 2-3 sentences. Be concise and capture the main points:\n\n${content}`;
    const result = await model.generateContent(prompt);
    const response = await result.response;
    return response.text();
  } catch (error) {
    console.error('Error generating summary:', error);
    return null;
  }
};

/**
 * Extract relevant tags from note content
 */
export const extractTags = async (content) => {
  if (!model || !content?.trim()) return [];

  try {
    const prompt = `Extract 3-5 relevant tags/keywords from the following note. Return only a comma-separated list of tags, no explanations:\n\n${content}`;
    const result = await model.generateContent(prompt);
    const response = await result.response;
    const tags = response.text().split(',').map(tag => tag.trim()).filter(Boolean);
    return tags.slice(0, 5); // Limit to 5 tags
  } catch (error) {
    console.error('Error extracting tags:', error);
    return [];
  }
};

/**
 * Extract key points from note content
 */
export const extractKeyPoints = async (content) => {
  if (!model || !content?.trim()) return [];

  try {
    const prompt = `Extract the main key points from the following note. Return each point on a new line with a bullet point format:\n\n${content}`;
    const result = await model.generateContent(prompt);
    const response = await result.response;
    return response.text().split('\n').filter(line => line.trim());
  } catch (error) {
    console.error('Error extracting key points:', error);
    return [];
  }
};

/**
 * Improve/expand note content with AI
 */
export const improveNote = async (content) => {
  if (!model || !content?.trim()) return content;

  try {
    const prompt = `Improve and expand the following note while maintaining its original meaning and style. Make it more detailed and well-structured:\n\n${content}`;
    const result = await model.generateContent(prompt);
    const response = await result.response;
    return response.text();
  } catch (error) {
    console.error('Error improving note:', error);
    return content;
  }
};

