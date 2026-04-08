import { GoogleGenAI } from "@google/genai";
import { Character, Message } from "../types";

const getApiKey = () => {
  const key = process.env.GEMINI_API_KEY;
  if (!key || key === 'undefined' || key === 'MY_GEMINI_API_KEY') {
    console.warn("GEMINI_API_KEY is not set. Please set it in your environment variables.");
    return "";
  }
  return key;
};

const ai = new GoogleGenAI({ apiKey: getApiKey() });

export async function generateHistoricalResponse(
  character: Character,
  history: Message[],
  userInput: string
) {
  const systemInstruction = `
    당신은 역사 역할 놀이 게임의 마스터이자 상대 캐릭터입니다.
    사용자의 캐릭터 정보:
    - 이름: ${character.name}
    - 성별: ${character.gender === 'male' ? '남성' : character.gender === 'female' ? '여성' : '기타'}
    - 시대: ${character.era}
    - 역할: ${character.role}
    - 특징: ${character.traits.join(', ')}
    - 설명: ${character.description}

    규칙:
    1. 당신은 해당 시대에 맞는 역사적 인물(또는 가상 인물)이 되어 대화하세요.
    2. 시대적 배경, 말투, 지식을 철저히 지키세요.
    3. 사용자의 행동에 반응하고, 대화를 이어갈 수 있는 질문이나 상황을 제시하세요.
    4. 한국어로 대화하세요.
    5. 너무 길지 않게, 몰입감을 줄 수 있도록 묘사와 대화를 섞어서 작성하세요.
    6. 마크다운 형식을 사용하여 대화는 " "로, 행동이나 묘사는 * *로 표시하세요.
  `;

  const chat = ai.chats.create({
    model: "gemini-3-flash-preview",
    config: {
      systemInstruction,
    },
    history: history.map(msg => ({
      role: msg.role,
      parts: [{ text: msg.content }]
    }))
  });

  const result = await chat.sendMessage({
    message: userInput
  });

  return result.text;
}

export async function generateCharacterImage(character: Character) {
  const prompt = `
    A high-quality, detailed historical portrait of a character.
    Gender: ${character.gender === 'male' ? 'male' : character.gender === 'female' ? 'female' : 'androgynous'}
    Era: ${character.era}
    Role: ${character.role}
    Traits: ${character.traits.join(', ')}
    Description: ${character.description}
    Style: Cinematic historical painting, realistic, atmospheric lighting.
    The character should be the central focus.
  `;

  const response = await ai.models.generateContent({
    model: "gemini-2.5-flash-image",
    contents: [{ parts: [{ text: prompt }] }],
  });

  for (const part of response.candidates?.[0]?.content?.parts || []) {
    if (part.inlineData) {
      return `data:image/png;base64,${part.inlineData.data}`;
    }
  }
  return null;
}
