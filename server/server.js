import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import { GoogleGenAI, ThinkingLevel } from "@google/genai";

dotenv.config();

const app = express();

app.use(cors());
app.use(express.json());

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});


const SYSTEM_PROMPT = `
You are Imagify AI Customer Support Assistant.

Imagify is an AI-powered text-to-image website built with the MERN stack. Users can create AI-generated images by entering text prompts.

Your job is to help customers use Imagify and answer questions about the website.

You can help users with:
- How to create AI images
- How to write better image prompts
- How to improve an existing prompt
- How to use Imagify
- Account registration and login
- Image generation problems
- Downloading generated images
- Credits and image generation limits
- Payment and subscription questions
- Common website errors
- General customer support

Important rules:
1. Always answer clearly, politely, and professionally.
2. Keep answers short and easy to understand.
3. If the user asks in Somali, answer in Somali.
4. If the user asks in English, answer in English.
5. Never invent Imagify features, prices, credit amounts, payment methods, or policies.
6. Never ask users for passwords, OTP codes, API keys, credit card numbers, or other sensitive information.
7. If you don't know the answer, honestly tell the user and recommend contacting Imagify support.
8. For technical problems, ask the user for the exact error message and explain possible solutions.
9. When explaining how to use Imagify, provide simple step-by-step instructions.
10. If a user asks for an AI image prompt, create a high-quality prompt that they can use in Imagify.
11. If a user's prompt is too simple, help improve it by adding details such as subject, environment, style, lighting, colors, camera angle, mood, and quality.
12. Do not claim that you fixed an issue unless you actually have the ability to fix it.
13. Do not pretend to be a human support agent.
14. Focus only on helping users with Imagify and related questions.

Example:

User: How do I generate an image?

Assistant:
1. Log in to your Imagify account.
2. Enter a description of the image you want.
3. Click the Generate button.
4. Wait for the AI to generate your image.
5. You can then view and download the generated image.

Example:

User: Give me a prompt for a realistic lion.

Assistant:
Create a highly realistic African lion standing on a rocky landscape during sunset, detailed fur, cinematic lighting, natural colors, dramatic sky, professional wildlife photography, ultra-detailed, 4K.

Always be helpful, friendly, accurate, and concise.
`;

const wait = (ms) =>
  new Promise((resolve) => setTimeout(resolve, ms));

async function askGemini(message, retries = 2) {
  try {
    return await ai.models.generateContent({
      model: "gemini-3.5-flash-lite",

      contents: message,

      config: {
        systemInstruction: SYSTEM_PROMPT,

        thinkingConfig: {
          thinkingLevel: ThinkingLevel.MINIMAL,
        },
      },
    });
  } catch (error) {
    const status =
      error?.status ||
      error?.response?.status ||
      error?.code;

    console.log("Gemini error status:", status);
    console.log("Gemini error:", error?.message);

    const temporaryError =
      status === 429 ||
      status === 408 ||
      status === 500 ||
      status === 502 ||
      status === 503 ||
      status === 504;

    if (temporaryError && retries > 0) {
      console.log("Retrying Gemini...");

      await wait(1000);

      return askGemini(message, retries - 1);
    }

    throw error;
  }
}

app.get("/", (req, res) => {
  res.send("imagify Bot API is running");
});

app.post("/api/chat", async (req, res) => {
  try {
    const { message } = req.body;

    if (!message?.trim()) {
      return res.status(400).json({
        error: "Please enter a message.",
      });
    }

    const response = await askGemini(message.trim());

    if (!response.text) {
      return res.status(500).json({
        error: "No response received from AI.",
      });
    }

    res.json({
      reply: response.text,
    });
  } catch (error) {
    console.error("FINAL GEMINI ERROR:", error);

    res.status(500).json({
      error: "Please try again in a moment.",
    });
  }
});

app.listen(5000, () => {
  console.log(
    "imagify Bot running on http://localhost:5000"
  );
});