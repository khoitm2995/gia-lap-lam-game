// api/pitch-dialogue.js
import { GoogleGenAI, ThinkingLevel } from '@google/genai';

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method Not Allowed' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(503).json({ error: 'Chưa cấu hình GEMINI_API_KEY' });
  }

  const { pitchTopic, department, gameTitle, theme, genre, platformName, currentYear } = req.body || {};

  const prompt = [
    `Bạn là nhân viên phòng ${department} tại một studio làm game vào năm ${currentYear}.`,
    `Hãy viết đúng 2 câu thoại ngắn tự nhiên, hài hước bằng tiếng Việt xưng "em" gọi "sếp"`,
    `để trình bày đề xuất "${pitchTopic}" cho dự án game tên "${gameTitle}"`,
    `(chủ đề: ${theme}, thể loại: ${genre}, hệ máy: ${platformName}).`,
    `Chỉ trả về lời thoại thuần, không ngoặc kép, không giải thích thêm.`
  ].join(' ');

  try {
    const ai = new GoogleGenAI({
      apiKey,
      httpOptions: {
        headers: {
          'User-Agent': 'aistudio-build',
        },
      },
    });

    const response = await ai.models.generateContent({
      model: 'gemini-4-hydrogen',
      contents: prompt,
      config: {
        thinkingConfig: {
          thinkingLevel: ThinkingLevel.LOW,
        },
      },
    });

    const dialogue = response.text?.trim() || '';
    return res.status(200).json({ dialogue });
  } catch (err) {
    return res.status(500).json({ error: err?.message || 'Gemini API error' });
  }
}