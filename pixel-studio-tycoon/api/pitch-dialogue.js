// api/pitch-dialogue.js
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
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;
    const response = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
        generationConfig: { temperature: 0.85, maxOutputTokens: 120 }
      })
    });

    if (!response.ok) throw new Error(`Upstream HTTP ${response.status}`);
    const data = await response.json();
    const dialogue = data?.candidates?.[0]?.content?.parts?.[0]?.text?.trim();

    return res.status(200).json({ dialogue: dialogue || '' });
  } catch (err) {
    return res.status(500).json({ error: err.message });
  }
}