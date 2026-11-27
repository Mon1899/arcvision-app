export async function POST(req) {
  try {
    const { imageBase64, mediaType, categories, currency } = await req.json();
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) {
      return Response.json({ error: 'ANTHROPIC_API_KEY is not configured on the server.' }, { status: 500 });
    }

    const catNames = (categories || []).join(', ');
    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01'
      },
      body: JSON.stringify({
        model: 'claude-sonnet-4-6',
        max_tokens: 1000,
        messages: [{
          role: 'user',
          content: [
            { type: 'image', source: { type: 'base64', media_type: mediaType || 'image/jpeg', data: imageBase64 } },
            {
              type: 'text',
              text: `This is a photo of a construction/renovation receipt or invoice. Extract candidate values. Respond with ONLY raw JSON, no markdown fences, no preamble, in exactly this shape: {"amount": number or null, "date": "YYYY-MM-DD" or null, "category_guess": one of [${catNames}] or null, "description_guess": short string or null}. Currency is ${currency}. If a value can't be read confidently, use null for it.`
            }
          ]
        }]
      })
    });

    const data = await response.json();
    const textBlock = (data.content || []).find(b => b.type === 'text');
    if (!textBlock) throw new Error('No text in response');
    const clean = textBlock.text.replace(/```json|```/g, '').trim();
    const parsed = JSON.parse(clean);
    return Response.json(parsed);
  } catch (err) {
    return Response.json({ error: 'ocr_failed' }, { status: 200 });
  }
}
