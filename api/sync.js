import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) return res.status(401).json({ error: 'Unauthorized' });
  
  try {
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    if (authError || !user) return res.status(401).json({ error: 'Invalid token' });
    
    const { action, localData } = req.body;
    
    if (action === 'upload') {
      const results = {};
      
      // 上传日记
      if (localData.diaries && localData.diaries.length > 0) {
        const records = localData.diaries.map(item => ({
          id: item.id,
          user_id: user.id,
          content: item.q1 || '',
          mood: item.q2 || '',
          tags: item.q3 || '',
          polished: '',
          created_at: item.date || new Date().toISOString(),
          synced_at: new Date().toISOString()
        }));
        const { error } = await supabase.from('diaries').upsert(records, { onConflict: 'id' });
        results.diaries = error ? { error: error.message } : { success: true, count: records.length };
      }
      
      // 上传每日一得
      if (localData.insights && localData.insights.length > 0) {
        const records = localData.insights.map(item => ({
          id: item.id,
          user_id: user.id,
          content: item.content || '',
          source: item.apply || '',
          tags: '',
          created_at: item.date || new Date().toISOString(),
          synced_at: new Date().toISOString()
        }));
        const { error } = await supabase.from('insights').upsert(records, { onConflict: 'id' });
        results.insights = error ? { error: error.message } : { success: true, count: records.length };
      }
      
      // 上传AI记录
      if (localData.aiRecords && localData.aiRecords.length > 0) {
        const records = localData.aiRecords.map(item => ({
          id: item.id,
          user_id: user.id,
          original: item.prompt || '',
          polished: item.result || '',
          model: item.tool || '',
          created_at: item.date || new Date().toISOString(),
          synced_at: new Date().toISOString()
        }));
        const { error } = await supabase.from('ai_records').upsert(records, { onConflict: 'id' });
        results.aiRecords = error ? { error: error.message } : { success: true, count: records.length };
      }
      
      // 上传金句
      if (localData.quotes && localData.quotes.length > 0) {
        const records = localData.quotes.map(item => ({
          id: item.id,
          user_id: user.id,
          content: item.content || '',
          author: item.source || '',
          source: '',
          tags: '',
          created_at: item.date || new Date().toISOString(),
          synced_at: new Date().toISOString()
        }));
        const { error } = await supabase.from('quotes').upsert(records, { onConflict: 'id' });
        results.quotes = error ? { error: error.message } : { success: true, count: records.length };
      }
      
      // 上传笔记
      if (localData.timeline && localData.timeline.length > 0) {
        const records = localData.timeline.map(item => ({
          id: item.id,
          user_id: user.id,
          content: item.content || '',
          type: 'note',
          tags: '',
          created_at: item.date || new Date().toISOString(),
          synced_at: new Date().toISOString()
        }));
        const { error } = await supabase.from('timeline').upsert(records, { onConflict: 'id' });
        results.timeline = error ? { error: error.message } : { success: true, count: records.length };
      }
      
      return res.status(200).json({ success: true, results });
    }
    
    if (action === 'download') {
      const allData = {};
      
      // 下载日记
      const { data: diaries } = await supabase.from('diaries').select('*').eq('user_id', user.id).order('created_at', { ascending: false });
      allData.diaries = (diaries || []).map(d => ({
        id: d.id,
        q1: d.content,
        q2: d.mood,
        q3: d.tags,
        date: d.created_at
      }));
      
      // 下载每日一得
      const { data: insights } = await supabase.from('insights').select('*').eq('user_id', user.id).order('created_at', { ascending: false });
      allData.insights = (insights || []).map(i => ({
        id: i.id,
        content: i.content,
        apply: i.source,
        date: i.created_at
      }));
      
      // 下载AI记录
      const { data: aiRecords } = await supabase.from('ai_records').select('*').eq('user_id', user.id).order('created_at', { ascending: false });
      allData.aiRecords = (aiRecords || []).map(a => ({
        id: a.id,
        prompt: a.original,
        result: a.polished,
        tool: a.model,
        date: a.created_at
      }));
      
      // 下载金句
      const { data: quotes } = await supabase.from('quotes').select('*').eq('user_id', user.id).order('created_at', { ascending: false });
      allData.quotes = (quotes || []).map(q => ({
        id: q.id,
        content: q.content,
        source: q.author,
        date: q.created_at
      }));
      
      // 下载笔记
      const { data: timeline } = await supabase.from('timeline').select('*').eq('user_id', user.id).order('created_at', { ascending: false });
      allData.timeline = (timeline || []).map(t => ({
        id: t.id,
        content: t.content,
        date: t.created_at
      }));
      
      return res.status(200).json({ success: true, data: allData });
    }
    
    return res.status(400).json({ error: 'Unknown action' });
  } catch (error) {
    console.error('Sync error:', error);
    res.status(500).json({ error: error.message });
  }
}