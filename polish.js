export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  
  const { text } = req.body;
  if (!text || !text.trim()) return res.status(400).json({ error: 'Text is required' });
  
  try {
    const response = await fetch('https://open.bigmodel.cn/api/paas/v4/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${process.env.ZHIPU_API_KEY}`
      },
      body: JSON.stringify({
        model: 'glm-4-flash',
        messages: [
          {
            role: 'system',
            content: '你是一位专业的文字润色助手。请对用户提供的文本进行润色和优化，使其表达更加流畅、准确、有感染力。保持原文的核心意思不变，只改进表达方式。直接返回润色后的文本，不要添加解释。'
          },
          { role: 'user', content: `请润色以下文本：\n\n${text}` }
        ],
        temperature: 0.7,
        max_tokens: 2048
      })
    });
    
    if (!response.ok) {
      const error = await response.text();
      console.error('API Error:', error);
      return res.status(500).json({ error: 'AI服务暂时不可用' });
    }
    
    const data = await response.json();
    const polished = data.choices?.[0]?.message?.content || text;
    
    res.status(200).json({ original: text, polished, success: true });
  } catch (error) {
    console.error('Error:', error);
    res.status(500).json({ error: '服务暂时不可用' });
  }
}