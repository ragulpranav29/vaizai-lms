const openai = require('../config/openai');
const AIChat = require('../models/AIChat');
const KnowledgeBase = require('../models/KnowledgeBase');
const Course = require('../models/Course');
const logger = require('../config/logger');

// @desc    Generate AI completion with history & knowledge base contexts
exports.getAIChatResponse = async (studentId, courseId, messageText) => {
  try {
    // 1. Fetch course details
    const course = await Course.findById(courseId);
    const courseTitle = course ? course.title : 'this course';

    // 2. Fetch Knowledge Base corpus text for this course
    const knowledgeDocs = await KnowledgeBase.find({ course: courseId });
    const referenceCorpus = knowledgeDocs.map(doc => doc.content).join('\n\n');

    // 3. Fetch preceding chat logs for this student-course pair (limit to last 10 messages)
    let chatSession = await AIChat.findOne({ student: studentId, course: courseId });
    if (!chatSession) {
      chatSession = await AIChat.create({
        student: studentId,
        course: courseId,
        messages: []
      });
    }

    const previousMessages = chatSession.messages.slice(-10);

    // 4. Construct System Prompt Injecting knowledge context
    const systemPrompt = `You are a helpful, senior AI Doubt Assistant and Academic Tutor specialized in the course "${courseTitle}".
Your goal is to answer the student's question clearly, educational, and accurate.

${referenceCorpus ? `Here is official knowledge base reference context for this course:\n---\n${referenceCorpus}\n---\n` : ''}

Strict Instructions:
1. Ground your answers in the reference context provided above.
2. If the context does not contain the answer, use your general knowledge but maintain high relevance to the course topic.
3. Be professional, friendly, and structure complex points with formatting (bullet points/code snippets).
`;

    // 5. Build full messages array for OpenAI
    const messagesPayload = [
      { role: 'system', content: systemPrompt }
    ];

    // Append history
    previousMessages.forEach(msg => {
      messagesPayload.push({
        role: msg.role,
        content: msg.content
      });
    });

    // Append new user message
    messagesPayload.push({
      role: 'user',
      content: messageText
    });

    logger.info(`Sending AI Doubt query for course: ${courseTitle} - Student: ${studentId}`);

    // 6. Invoke OpenAI completions endpoint
    const response = await openai.chat.completions.create({
      model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
      messages: messagesPayload,
      temperature: 0.7,
      max_tokens: 800
    });

    const assistantResponse = response.choices[0].message.content;

    // 7. Append session records in MongoDB
    chatSession.messages.push({ role: 'user', content: messageText });
    chatSession.messages.push({ role: 'assistant', content: assistantResponse });
    await chatSession.save();

    return {
      response: assistantResponse,
      history: chatSession.messages
    };
  } catch (error) {
    logger.error('OpenAI Doubt service call failed: %O', error);
    throw error;
  }
};
