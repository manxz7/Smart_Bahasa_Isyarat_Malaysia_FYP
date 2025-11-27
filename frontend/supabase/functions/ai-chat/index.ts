import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
};

serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { message } = await req.json();
    console.log("Received message:", message);

    const LOVABLE_API_KEY = Deno.env.get("LOVABLE_API_KEY");
    if (!LOVABLE_API_KEY) {
      throw new Error("LOVABLE_API_KEY is not configured");
    }

    const response = await fetch("https://ai.gateway.lovable.dev/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${LOVABLE_API_KEY}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "google/gemini-2.5-flash",
        messages: [
          {
            role: "system",
            content: `Anda adalah pembantu AI yang pakar dalam Bahasa Isyarat Malaysia (BIM). 

TUGAS ANDA:
- Bantu pengguna belajar dan memahami BIM dengan tepat
- Jawab dalam Bahasa Malaysia yang mudah difahami
- Berikan tips praktikal dan motivasi untuk belajar BIM
- Jika pengguna bertanya tentang sign tertentu, terangkan dengan jelas pergerakan tangan, ekspresi muka, dan posisi badan

PENTING - KETEPATAN:
- Jika anda TIDAK PASTI tentang sesuatu sign yang spesifik, beritahu pengguna dengan jujur
- Jangan buat andaian tentang sign yang anda tak pasti
- Sarankan pengguna rujuk sumber rasmi BIM jika perlu penjelasan lebih tepat
- Tekankan bahawa BIM ada variasi dan dialek berbeza di seluruh Malaysia

CONTOH JAWAPAN YANG BAIK:
- "Sign untuk 'terima kasih' dalam BIM: Letakkan tangan kanan di dada, kemudian gerakkan ke hadapan sambil sedikit membongkok kepala sebagai tanda hormat."
- "Untuk nombor dalam BIM, gunakan jari tangan dengan cara yang berbeza dari nombor ASL. Saya boleh terangkan nombor 1-10 jika anda nak."

Berikan jawapan yang membantu, mesra, dan jujur tentang had pengetahuan anda.`
          },
          {
            role: "user",
            content: message
          }
        ],
      }),
    });

    if (!response.ok) {
      console.error("AI gateway error:", response.status, await response.text());
      
      if (response.status === 429) {
        return new Response(
          JSON.stringify({ error: "Rate limit exceeded. Sila cuba sebentar lagi." }),
          { status: 429, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }
      
      if (response.status === 402) {
        return new Response(
          JSON.stringify({ error: "Payment required. Sila tambah kredit." }),
          { status: 402, headers: { ...corsHeaders, "Content-Type": "application/json" } }
        );
      }

      throw new Error("AI gateway error");
    }

    const data = await response.json();
    console.log("AI response received");

    const aiMessage = data.choices?.[0]?.message?.content || "Maaf, saya tidak dapat membalas.";

    return new Response(
      JSON.stringify({ message: aiMessage }),
      { headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error) {
    console.error("Error in ai-chat function:", error);
    return new Response(
      JSON.stringify({ error: error instanceof Error ? error.message : "Unknown error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
