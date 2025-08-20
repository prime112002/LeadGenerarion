import { useState, useRef, useEffect } from "react";
import MessageBubble from "./MessageBubble";
import { sendChat } from "../api";

export default function ChatWindow() {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const listRef = useRef();

  useEffect(() => {
    listRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const submit = async () => {
    if (!input.trim()) return;
    const userMsg = { sender: "user", text: input };
    setMessages((prev) => [...prev, userMsg]);
    const textToSend = input;
    setInput("");
    try {
      const res = await sendChat(textToSend);
      const botText =
        (res.data && (res.data.message || JSON.stringify(res.data))) ||
        "No response";
      setMessages((prev) => [...prev, { sender: "bot", text: botText }]);
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { sender: "bot", text: "Error contacting server" },
      ]);
    }
  };

  return (
    <div className="w-full max-w-2xl h-[80vh] bg-white shadow-lg rounded-xl flex flex-col">
      <div className="p-4 flex-1 overflow-y-auto">
        {messages.map((m, i) => (
          <MessageBubble key={i} sender={m.sender} text={m.text} />
        ))}
        <div ref={listRef} />
      </div>
      <div className="p-4 border-t flex">
        <input
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder="Type command, e.g., add 5 phones at $200"
          className="flex-1 border rounded-lg px-3 py-2"
        />
        <button
          onClick={submit}
          className="ml-3 px-4 py-2 bg-blue-600 text-white rounded-lg"
        >
          Send
        </button>
      </div>
    </div>
  );
}
