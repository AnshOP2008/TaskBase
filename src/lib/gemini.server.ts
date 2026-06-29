import { retryWithBackoff } from "./retry";

const GEMINI_API_BASE = "https://generativelanguage.googleapis.com/v1beta";
// const TEXT_MODEL = "gemini-2.5-flash-lite";
const TEXT_MODEL = "gemini-3.1-flash-lite";
const EMBEDDING_MODEL = "gemini-embedding-001";
const EMBEDDING_DIMENSIONS = 1536;

type GeminiGenerateResponse = {
  candidates?: Array<{
    content?: {
      parts?: Array<{
        text?: string;
      }>;
    };
  }>;
};

type GeminiEmbedResponse = {
  embedding?: {
    values?: number[];
  };
};

function getGeminiApiKey() {
  const key = process.env.GEMINI_API_KEY;
  if (!key) {
    throw new Error("GEMINI_API_KEY missing");
  }
  return key;
}

async function postGemini<T>(path: string, body: unknown): Promise<T> {
  const response = await fetch(`${GEMINI_API_BASE}/${path}?key=${getGeminiApiKey()}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    const text = await response.text();
    throw new Error(`Gemini ${response.status}: ${text.slice(0, 300)}`);
  }

  return response.json() as Promise<T>;
}

export async function generateGeminiText(prompt: string, system?: string): Promise<string> {
  const response = await retryWithBackoff("generateGeminiText", async () => {
    return postGemini<GeminiGenerateResponse>(`models/${TEXT_MODEL}:generateContent`, {
      ...(system
        ? {
            systemInstruction: {
              parts: [{ text: system }],
            },
          }
        : {}),
      contents: [
        {
          role: "user",
          parts: [{ text: prompt }],
        },
      ],
    });
  });

  const text = response.candidates
    ?.flatMap((candidate) => candidate.content?.parts ?? [])
    .map((part) => part.text ?? "")
    .join("")
    .trim();

  if (!text) {
    throw new Error("Gemini returned no text.");
  }

  return text;
}

export async function embedText(input: string): Promise<number[]> {
  const response = await retryWithBackoff("embedText", async () => {
    return postGemini<GeminiEmbedResponse>(`models/${EMBEDDING_MODEL}:embedContent`, {
      content: {
        parts: [{ text: input }],
      },
      outputDimensionality: EMBEDDING_DIMENSIONS,
    });
  });

  const vector = response.embedding?.values;
  if (!vector || vector.length !== EMBEDDING_DIMENSIONS) {
    throw new Error(
      `Gemini returned an invalid embedding vector. Expected ${EMBEDDING_DIMENSIONS} dimensions.`,
    );
  }

  return vector;
}

export async function embedTexts(inputs: string[]): Promise<number[][]> {
  if (inputs.length === 0) {
    return [];
  }

  const vectors: number[][] = [];
  for (let index = 0; index < inputs.length; index += 1) {
    const input = inputs[index];
    console.log("[gemini] embedding text", { position: index + 1, total: inputs.length });
    vectors.push(await embedText(input));
  }

  return vectors;
}
