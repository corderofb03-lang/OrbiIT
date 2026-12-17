const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || "";
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY || "";

export const database = {
  provider: supabaseUrl && supabaseAnonKey ? "supabase" : "localStorage",
  connected: Boolean(supabaseUrl && supabaseAnonKey),
  supabaseUrl,
  // La clave pública/anónima puede usar el proyecto en el navegador.
  // Nunca colocar service_role o claves privadas en este archivo o en Vite.
  supabaseAnonKey,
};
