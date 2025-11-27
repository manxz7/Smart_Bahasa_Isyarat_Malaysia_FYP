import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { MessageCircle, Send, X, Loader2 } from "lucide-react";
import { supabase } from "@/integrations/supabase/client";
import { useToast } from "@/hooks/use-toast";

interface Message {
  role: "user" | "assistant";
  content: string;
}

export const AIChat = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState<Message[]>([
    {
      role: "assistant",
      content: "Hai! Saya chatbot AI untuk bantu anda belajar Sign Language Malaysia (BIM). Tanya apa-apa soalan! 👋",
    },
  ]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const { toast } = useToast();

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages]);

  const sendMessage = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage = input.trim();
    setInput("");
    setMessages((prev) => [...prev, { role: "user", content: userMessage }]);
    setIsLoading(true);

    try {
      const { data, error } = await supabase.functions.invoke("ai-chat", {
        body: { message: userMessage },
      });

      if (error) {
        console.error("Supabase function error:", error);
        // Provide fallback response with helpful information
        let fallbackMessage = getFallbackResponse(userMessage);
        setMessages((prev) => [
          ...prev,
          { role: "assistant", content: fallbackMessage },
        ]);

        // Show a less alarming toast
        toast({
          title: "Menggunakan Mod Offline",
          description: "AI chat sedang tidak tersedia. Menggunakan respons asas.",
        });
        return;
      }

      if (data?.message) {
        setMessages((prev) => [
          ...prev,
          { role: "assistant", content: data.message },
        ]);
      } else {
        // Fallback if no message in response
        setMessages((prev) => [
          ...prev,
          { role: "assistant", content: getFallbackResponse(userMessage) },
        ]);
      }
    } catch (error: any) {
      console.error("Error:", error);

      // Provide helpful fallback response
      setMessages((prev) => [
        ...prev,
        {
          role: "assistant",
          content: getFallbackResponse(userMessage),
        },
      ]);

      toast({
        title: "Menggunakan Mod Offline",
        description: "AI chat tidak tersedia. Cuba lagi kemudian.",
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Fallback responses when AI is not available
  const getFallbackResponse = (userMessage: string): string => {
    const lowerMessage = userMessage.toLowerCase();

    if (lowerMessage.includes("apa") && lowerMessage.includes("bim")) {
      return "BIM adalah singkatan untuk Bahasa Isyarat Malaysia, sistem bahasa isyarat yang digunakan oleh komuniti pekak di Malaysia. BIM mempunyai tatabahasa dan struktur sendiri yang berbeza dari Bahasa Malaysia lisan.";
    }

    if (lowerMessage.includes("belajar") || lowerMessage.includes("mula")) {
      return "Untuk mula belajar BIM:\n1. Gunakan translator ini untuk latihan praktikal\n2. Belajar alphabet BIM (fingerspelling) dahulu\n3. Praktis setiap hari dengan konsisten\n4. Tonton video tutorial BIM\n5. Cuba berkomunikasi dengan komuniti pekak\n\nMulakan dengan sign mudah seperti 'terima kasih', 'selamat pagi', dan nombor 1-10.";
    }

    if (lowerMessage.includes("terima kasih") || lowerMessage.includes("thank")) {
      return "Sign untuk 'Terima Kasih' dalam BIM:\n- Letakkan tangan kanan di dada (dekat jantung)\n- Gerakkan tangan ke hadapan dengan lembut\n- Sedikit tundukkan kepala sebagai tanda hormat\n\nIni adalah salah satu sign paling asas dan penting dalam BIM!";
    }

    if (lowerMessage.includes("nombor") || lowerMessage.includes("number")) {
      return "Nombor dalam BIM menggunakan jari tangan:\n- 1-5: Tunjukkan jari yang sepadan (1 jari hingga 5 jari)\n- 6-9: Gunakan kombinasi khas\n- 10: Kepalkan tangan atau tunjuk dua jari\n\nPenting: Sistem nombor BIM berbeza dari ASL (American Sign Language).";
    }

    if (lowerMessage.includes("hello") || lowerMessage.includes("hi") || lowerMessage.includes("hai")) {
      return "Halo! Selamat datang ke AI chatbot BIM. Saya boleh bantu anda dengan:\n- Maklumat asas tentang BIM\n- Tips untuk belajar BIM\n- Penjelasan tentang sign tertentu\n\nApa yang anda ingin tahu tentang Bahasa Isyarat Malaysia?";
    }

    // Generic fallback
    return `Terima kasih atas soalan anda. Sekarang AI chat sedang dalam mod offline.\n\nBerikut beberapa topik yang saya boleh bantu:\n• Pengenalan kepada BIM\n• Cara belajar BIM\n• Sign asas (terima kasih, hello, dll)\n• Nombor dalam BIM\n\nSila tanya soalan lain atau cuba gunakan translator untuk praktikal BIM!`;
  };

  if (!isOpen) {
    return (
      <Button
        onClick={() => setIsOpen(true)}
        className="fixed bottom-6 right-6 h-14 w-14 rounded-full shadow-lg"
        size="icon"
      >
        <MessageCircle className="h-6 w-6" />
      </Button>
    );
  }

  return (
    <Card className="fixed bottom-6 right-6 w-96 h-[500px] flex flex-col shadow-2xl">
      <div className="flex items-center justify-between p-4 border-b bg-primary text-primary-foreground rounded-t-lg">
        <div className="flex items-center gap-2">
          <MessageCircle className="h-5 w-5" />
          <h3 className="font-semibold">AI Chatbot BIM</h3>
        </div>
        <Button
          variant="ghost"
          size="icon"
          onClick={() => setIsOpen(false)}
          className="hover:bg-primary-foreground/20"
        >
          <X className="h-4 w-4" />
        </Button>
      </div>

      <ScrollArea className="flex-1 p-4" ref={scrollRef}>
        <div className="space-y-4">
          {messages.map((msg, idx) => (
            <div
              key={idx}
              className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
            >
              <div
                className={`max-w-[80%] rounded-lg px-4 py-2 ${
                  msg.role === "user"
                    ? "bg-primary text-primary-foreground"
                    : "bg-muted"
                }`}
              >
                <p className="text-sm whitespace-pre-wrap">{msg.content}</p>
              </div>
            </div>
          ))}
          {isLoading && (
            <div className="flex justify-start">
              <div className="bg-muted rounded-lg px-4 py-2">
                <Loader2 className="h-4 w-4 animate-spin" />
              </div>
            </div>
          )}
        </div>
      </ScrollArea>

      <div className="p-4 border-t">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          className="flex gap-2"
        >
          <Input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="Taip soalan anda..."
            disabled={isLoading}
            className="flex-1"
          />
          <Button type="submit" size="icon" disabled={isLoading || !input.trim()}>
            <Send className="h-4 w-4" />
          </Button>
        </form>
      </div>
    </Card>
  );
};
