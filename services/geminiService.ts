import { GoogleGenAI } from "@google/genai";
import type { StudyPlanResponse, Source } from '../types';

const API_KEY = process.env.API_KEY;

if (!API_KEY) {
    // This is critical for the app's core functionality.
    throw new Error("API_KEY environment variable not set. The application cannot function.");
}

const ai = new GoogleGenAI({ apiKey: API_KEY });

export const generateStudyPlan = async (goal: string): Promise<StudyPlanResponse> => {
  const prompt = `
    As an AI-powered study assistant, analyze the following student's learning goal. Use your search capabilities to find the most relevant, high-quality, and up-to-date online learning resources for this goal. Base your "resources" recommendations on your search findings.

    **Learning Goal:** "${goal}"

    After conducting your search, create a comprehensive, personalized study plan. Generate a response in a pure JSON format, without any markdown formatting (e.g., no \`\`\`json). The JSON object must contain three top-level keys: "studyPlan", "resources", and "wellnessTips".

    1.  **studyPlan**: An array of objects. Each object represents a study session or break and must have the following properties:
        *   "day" (number): The day number in the plan (e.g., 1, 2).
        *   "topic" (string): The main topic for the session or break type (e.g., "Introduction to React Hooks", "Lunch Break").
        *   "duration" (string): The estimated time for the task (e.g., "2 hours", "45 minutes").
        *   "isBreak" (boolean): 'true' if this is a break, 'false' otherwise.
        *   "details" (string): Specific sub-topics, exercises, or activities.

    2.  **resources**: An array of 3-5 objects based on your web search. Each object represents a high-quality learning resource and must have these properties:
        *   "title" (string): The title of the resource.
        *   "type" (string): The resource type. Must be one of: 'Video', 'Article', 'Interactive Tutorial', 'Documentation', 'Book'.
        *   "url" (string): A direct URL to the resource.
        *   "description" (string): A brief, compelling reason why this resource is useful.

    3.  **wellnessTips**: An array of 3 unique, actionable wellness tips for students (e.g., advice on breaks, mindfulness, physical health). Each tip should be a string.
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        tools: [{googleSearch: {}}],
        temperature: 0.7,
      },
    });

    const jsonText = response.text.trim();
    const cleanedJson = jsonText.replace(/^```json\s*|```\s*$/g, '');
    const planData = JSON.parse(cleanedJson) as Omit<StudyPlanResponse, 'sources'>;

    const groundingChunks = response.candidates?.[0]?.groundingMetadata?.groundingChunks;
    const sources: Source[] = [];
    if (groundingChunks) {
        for (const chunk of groundingChunks) {
            if (chunk.web && chunk.web.uri) {
                sources.push({
                    title: chunk.web.title || new URL(chunk.web.uri).hostname,
                    uri: chunk.web.uri,
                });
            }
        }
    }
    
    // Remove duplicate sources based on URI
    const uniqueSources = Array.from(new Map(sources.map(item => [item['uri'], item])).values());

    return {
        ...planData,
        sources: uniqueSources.length > 0 ? uniqueSources : undefined,
    };

  } catch (error) {
    console.error("Gemini API call failed:", error);
    throw new Error("Failed to generate study plan from Gemini API.");
  }
};

export const generateTestQuestions = async (topic: string): Promise<{ question: string; answer: string }[]> => {
    const prompt = `
      Generate 5 multiple-choice questions with answers based on the following topic: "${topic}".
      Provide the response as a JSON array of objects, where each object has a "question" and an "answer" property.
      The answer should be concise.
      For example: [{"question": "What is the main purpose of React?", "answer": "Building user interfaces"}, {"question": "What is JSX?", "answer": "A syntax extension for JavaScript"}]
    `;
  
    try {
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: {
          temperature: 0.5,
        },
      });
  
      const jsonText = response.text.trim();
      const cleanedJson = jsonText.replace(/^```json\s*|```\s*$/g, '');
      const questions = JSON.parse(cleanedJson) as { question: string; answer: string }[];
      return questions;
    } catch (error) {
      console.error("Gemini API call failed for generating questions:", error);
      throw new Error("Failed to generate test questions from Gemini API.");
    }
  };

export const generateTopicContent = async (topic: string): Promise<{ content: string; keyPoints: string[] }> => {
    const prompt = `
      Generate comprehensive learning content for the topic: "${topic}".
      
      Provide the response as a JSON object with the following structure:
      {
        "content": "A detailed explanation of the topic (3-4 paragraphs, educational and informative)",
        "keyPoints": ["Key point 1", "Key point 2", "Key point 3", "Key point 4", "Key point 5"]
      }
      
      Make the content educational, well-structured, and suitable for studying. Include practical examples where relevant.
    `;
  
    try {
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: {
          temperature: 0.7,
        },
      });
  
      const jsonText = response.text.trim();
      const cleanedJson = jsonText.replace(/^```json\s*|```\s*$/g, '');
      const result = JSON.parse(cleanedJson) as { content: string; keyPoints: string[] };
      return result;
    } catch (error) {
      console.error("Gemini API call failed for generating topic content:", error);
      throw new Error("Failed to generate topic content from Gemini API.");
    }
  };

export const generateFlashcards = async (topic: string): Promise<{ front: string; back: string }[]> => {
    const prompt = `
      Generate 8 flashcards for the topic: "${topic}".
      
      Provide the response as a JSON array of objects, where each object has a "front" and "back" property.
      The "front" should be a question, term, or concept.
      The "back" should be the answer, definition, or explanation.
      
      Example format: [{"front": "What is React?", "back": "A JavaScript library for building user interfaces"}, {"front": "JSX", "back": "A syntax extension for JavaScript that allows you to write HTML-like code in React"}]
      
      Make the flashcards educational and varied in difficulty.
    `;
  
    try {
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: {
          temperature: 0.6,
        },
      });
  
      const jsonText = response.text.trim();
      const cleanedJson = jsonText.replace(/^```json\s*|```\s*$/g, '');
      const flashcards = JSON.parse(cleanedJson) as { front: string; back: string }[];
      return flashcards;
    } catch (error) {
      console.error("Gemini API call failed for generating flashcards:", error);
      throw new Error("Failed to generate flashcards from Gemini API.");
    }
  };

export const generateMindMap = async (concept: string): Promise<{ title: string; nodes: { id: string; label: string; level: number; children?: any[] }[] }> => {
    const prompt = `
      Generate a comprehensive mind map for the concept: "${concept}".
      
      Create a hierarchical structure with the main concept at the center (level 0) and related topics branching out.
      Include 3-5 main branches (level 1), each with 2-4 sub-topics (level 2), and some sub-topics can have additional details (level 3).
      
      Provide the response as a JSON object with the following structure:
      {
        "title": "Main concept title",
        "nodes": [
          {
            "id": "unique_id",
            "label": "Node label (keep concise, max 20 chars)",
            "level": 0,
            "children": []
          }
        ]
      }
      
      Guidelines:
      - Level 0: Main concept (1 node)
      - Level 1: Major categories/topics (3-5 nodes)
      - Level 2: Subtopics/details (2-4 per level 1 node)
      - Level 3: Specific details (1-3 per level 2 node, optional)
      - Keep labels concise and clear
      - Make it educationally valuable and well-structured
      
      Return only the JSON object, no markdown formatting.
    `;
  
    try {
      const response = await ai.models.generateContent({
        model: "gemini-2.5-flash",
        contents: prompt,
        config: {
          temperature: 0.7,
        },
      });
  
      const jsonText = response.text.trim();
      const cleanedJson = jsonText.replace(/^```json\s*|```\s*$/g, '');
      const result = JSON.parse(cleanedJson);
      
      // Flatten the hierarchical structure for easier rendering
      const flattenNodes = (nodes: any[], parentLevel = 0): any[] => {
        let flattened: any[] = [];
        
        nodes.forEach((node, index) => {
          const flatNode = {
            id: node.id || `node_${parentLevel}_${index}`,
            label: node.label,
            level: parentLevel,
            children: node.children || []
          };
          
          flattened.push(flatNode);
          
          if (node.children && node.children.length > 0) {
            flattened = flattened.concat(flattenNodes(node.children, parentLevel + 1));
          }
        });
        
        return flattened;
      };
      
      const flattenedNodes = flattenNodes(result.nodes || []);
      
      return {
        title: result.title || concept,
        nodes: flattenedNodes
      };
    } catch (error) {
      console.error("Gemini API call failed for generating mind map:", error);
      throw new Error("Failed to generate mind map from Gemini API.");
    }
  };
