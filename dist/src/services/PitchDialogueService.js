// src/services/PitchDialogueService.js
export async function resolvePitchDialogue(card, context, enableDynamicAI = true) {
  if (!enableDynamicAI) return card.dialogue;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 3500);

  try {
    const res = await fetch('/api/pitch-dialogue', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify({
        pitchTopic: card.title,
        department: card.department,
        gameTitle: context.gameTitle,
        theme: context.theme,
        genre: context.genre,
        platformName: context.platformName,
        currentYear: context.currentYear
      })
    });

    if (!res.ok) return card.dialogue;
    const data = await res.json();
    return data.dialogue || card.dialogue;
  } catch {
    // Chạy offline hoặc quá 3.5 giây -> tự động dùng thoại tĩnh gốc
    return card.dialogue;
  } finally {
    clearTimeout(timer);
  }
}