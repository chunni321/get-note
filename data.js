import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  
  if (req.method === 'OPTIONS') return res.status(200).end();
  
  const token = req.headers.authorization?.replace('Bearer ', '');
  if (!token) return res.status(401).json({ error: 'Unauthorized' });
  
  try {
    const { data: { user }, error: authError } = await supabase.auth.getUser(token);
    if (authError || !user) return res.status(401).json({ error: 'Invalid token' });
    
    const { table, data, id } = req.body;
    
    if (req.method === 'GET') {
      const { data: records, error } = await supabase
        .from(table)
        .select('*')
        .eq('user_id', user.id)
        .order('created_at', { ascending: false });
      
      if (error) throw error;
      return res.status(200).json({ success: true, data: records });
    }
    
    if (req.method === 'POST') {
      const { data: record, error } = await supabase
        .from(table)
        .insert([{ ...data, user_id: user.id }])
        .select()
        .single();
      
      if (error) throw error;
      return res.status(200).json({ success: true, data: record });
    }
    
    if (req.method === 'PUT') {
      const { data: record, error } = await supabase
        .from(table)
        .update(data)
        .eq('id', id)
        .eq('user_id', user.id)
        .select()
        .single();
      
      if (error) throw error;
      return res.status(200).json({ success: true, data: record });
    }
    
    if (req.method === 'DELETE') {
      const { error } = await supabase
        .from(table)
        .delete()
        .eq('id', id)
        .eq('user_id', user.id);
      
      if (error) throw error;
      return res.status(200).json({ success: true });
    }
    
    return res.status(405).json({ error: 'Method not allowed' });
  } catch (error) {
    console.error('Data error:', error);
    res.status(500).json({ error: error.message });
  }
}