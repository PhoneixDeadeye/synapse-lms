const fetch = require('node-fetch');

const GEMINI_API_KEY = process.env.GEMINI_API_KEY;
const GEMINI_MODEL = 'gemini-2.0-flash-exp';
const GEMINI_ENDPOINT = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`;

/**
 * Generate a complete course structure using Gemini AI
 */
async function generateCourseWithAI(topic, difficulty = 'beginner') {
  if (!GEMINI_API_KEY) {
    throw new Error('GEMINI_API_KEY not configured');
  }

  const systemPrompt = `You are an instructional designer. Create a course on the topic: ${topic}.

Output strictly valid JSON.

Structure:
{
  "title": "Course Name",
  "description": "Brief summary",
  "modules": [
    {
      "title": "Module Title",
      "description": "Module description",
      "order": 0,
      "stages": [
        {
          "title": "Stage Title",
          "type": "lesson",
          "order": 0,
          "content": "Detailed educational content in Markdown format..."
        },
        {
          "title": "Quiz Title",
          "type": "quiz",
          "order": 1,
          "quiz": [
            {
              "question": "Q1...",
              "options": ["A", "B", "C", "D"],
              "correctAnswer": 0,
              "explanation": "Why this is correct"
            }
          ]
        }
      ]
    }
  ]
}

Requirements:
- Create 3-4 modules
- Each module should have 3-5 stages
- Mix stage types: lessons (70%), quizzes (20%), assignments (10%)
- Quiz stages must have 4-6 questions with exactly 4 options
- correctAnswer must be an index (0-3) not a string
- Lesson content should be detailed Markdown
- Do not include markdown formatting like \`\`\`json in the response`;

  const userPrompt = `Generate a comprehensive ${difficulty} level course about: "${topic}"

Make it practical, engaging, and well-structured for online learning.`;

  try {
    const response = await fetch(`${GEMINI_ENDPOINT}?key=${GEMINI_API_KEY}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{
          parts: [{ text: `${systemPrompt}\n\n${userPrompt}` }]
        }],
        generationConfig: {
          temperature: 0.3,
          topK: 40,
          topP: 0.95,
          maxOutputTokens: 8192,
        }
      })
    });

    if (!response.ok) {
      const errorText = await response.text();
      console.error('Gemini API Error:', errorText);
      throw new Error(`Gemini API error: ${response.status}`);
    }

    const data = await response.json();
    const generatedText = data.candidates?.[0]?.content?.parts?.[0]?.text;

    if (!generatedText) {
      throw new Error('No content generated from AI');
    }

    // Parse JSON response
    let courseData;
    try {
      courseData = JSON.parse(generatedText);
    } catch (parseError) {
      // Try to extract JSON from markdown code blocks
      const jsonMatch = generatedText.match(/```(?:json)?\s*(\{[\s\S]*\})\s*```/);
      if (jsonMatch) {
        courseData = JSON.parse(jsonMatch[1]);
      } else {
        // Try to find JSON object in text
        const jsonStart = generatedText.indexOf('{');
        const jsonEnd = generatedText.lastIndexOf('}');
        if (jsonStart !== -1 && jsonEnd !== -1) {
          const jsonStr = generatedText.substring(jsonStart, jsonEnd + 1);
          courseData = JSON.parse(jsonStr);
        } else {
          throw new Error('Could not parse AI response as JSON');
        }
      }
    }

    // Validate structure
    if (!courseData.title || !courseData.modules || !Array.isArray(courseData.modules)) {
      throw new Error('Invalid course structure generated');
    }

    // Validate and clean up modules
    courseData.modules = courseData.modules.map((module, mIdx) => {
      if (!module.stages || !Array.isArray(module.stages)) {
        throw new Error(`Module ${mIdx + 1} is missing stages`);
      }

      module.order = mIdx;
      module.stages = module.stages.map((stage, sIdx) => {
        stage.order = sIdx;
        
        // Validate quiz stages
        if (stage.type === 'quiz') {
          if (!stage.quiz || !Array.isArray(stage.quiz)) {
            throw new Error(`Quiz stage in module ${mIdx + 1} is missing questions`);
          }
          stage.quiz.forEach((q, qIdx) => {
            if (!q.question || !q.options || !Array.isArray(q.options) || !q.correctAnswer) {
              throw new Error(`Question ${qIdx + 1} in module ${mIdx + 1} has invalid structure`);
            }
          });
        }

        return stage;
      });

      return module;
    });

    return courseData;
  } catch (error) {
    console.error('AI Generation Error:', error);
    throw error;
  }
}

/**
 * Evaluate a student's assignment answer using AI
 */
async function evaluateAnswerWithAI(question, answer) {
  if (!GEMINI_API_KEY) {
    // Fallback evaluation without AI
    return {
      score: 75,
      feedback: 'Your answer has been recorded. Manual review may be required.',
      strengths: ['Answer submitted'],
      improvements: ['Consider adding more details']
    };
  }

  const prompt = `You are an expert educator. Evaluate this student's answer and provide feedback.

Assignment Question:
${question}

Student's Answer:
${answer}

Provide your evaluation in STRICT JSON format:
{
  "score": number (0-100),
  "feedback": "Overall feedback paragraph",
  "strengths": ["Strength 1", "Strength 2"],
  "improvements": ["Improvement 1", "Improvement 2"]
}

Be constructive and encouraging. Return ONLY the JSON object.`;

  try {
    const response = await fetch(`${GEMINI_ENDPOINT}?key=${GEMINI_API_KEY}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{
          parts: [{ text: prompt }]
        }],
        generationConfig: {
          temperature: 0.2,
          maxOutputTokens: 1024,
        }
      })
    });

    if (!response.ok) {
      throw new Error('AI evaluation failed');
    }

    const data = await response.json();
    const evaluationText = data.candidates?.[0]?.content?.parts?.[0]?.text;

    let evaluation;
    try {
      evaluation = JSON.parse(evaluationText);
    } catch {
      // Extract JSON if wrapped in markdown
      const jsonMatch = evaluationText.match(/```(?:json)?\s*(\{[\s\S]*\})\s*```/);
      if (jsonMatch) {
        evaluation = JSON.parse(jsonMatch[1]);
      } else {
        const jsonStart = evaluationText.indexOf('{');
        const jsonEnd = evaluationText.lastIndexOf('}');
        if (jsonStart !== -1 && jsonEnd !== -1) {
          evaluation = JSON.parse(evaluationText.substring(jsonStart, jsonEnd + 1));
        } else {
          throw new Error('Could not parse evaluation');
        }
      }
    }

    return evaluation;
  } catch (error) {
    console.error('AI Evaluation Error:', error);
    // Fallback evaluation
    return {
      score: 75,
      feedback: 'Your answer has been recorded. AI evaluation encountered an error.',
      strengths: ['Answer submitted'],
      improvements: ['Please review the question requirements']
    };
  }
}

module.exports = {
  generateCourseWithAI,
  evaluateAnswerWithAI
};
