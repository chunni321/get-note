import { createClient } from '@supabase/supabase-js';

const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_KEY
);

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  
  if (req.method === 'OPTIONS') return res.status(200).end();
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  
  const { action, email, password, phone } = req.body;
  
  try {
    if (action === 'register') {
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { phone } }
      });
      if (error) throw error;
      return res.status(200).json({ success: true, user: data.user, session: data.session });
    }
    
    if (action === 'login') {
      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password
      });
      if (error) throw error;
      return res.status(200).json({ success: true, user: data.user, session: data.session });
    }
    
    if (action === 'logout') {
      const { error } = await supabase.auth.signOut();
      if (error) throw error;
      return res.status(200).json({ success: true });
    }
    
    return res.status(400).json({ error: 'Unknown action' });
  } catch (error) {
    console.error('Auth error:', error);
    res.status(500).json({ error: error.message });
  }
}