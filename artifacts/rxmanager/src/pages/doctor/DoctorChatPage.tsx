import { useState, useEffect, useRef } from "react";
import { DashboardLayout } from "@/components/layout/DashboardLayout";
import { useListConversations, useListChatMessages, useSendMessage, useDeleteMessage } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { MessageSquare, Send, Trash2, ShieldAlert, ArrowLeft } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { useAuth } from "@/contexts/AuthContext";
import { useSearch } from "wouter";
import { cn } from "@/lib/utils";

function OnlineDot({ status }: { status: string | null | undefined }) {
  if (!status || status === "offline") return <span className="h-2 w-2 rounded-full bg-gray-400" />;
  if (status === "online") return <span className="h-2 w-2 rounded-full bg-green-500" />;
  if (status === "busy") return <span className="h-2 w-2 rounded-full bg-yellow-500" />;
  return <span className="h-2 w-2 rounded-full bg-orange-400" />;
}

export default function DoctorChatPage() {
  const { toast } = useToast();
  const { user } = useAuth();
  const search = useSearch();
  const params = new URLSearchParams(search);
  const initConvId = params.get("conversationId") ? parseInt(params.get("conversationId")!) : null;

  const [selectedConvId, setSelectedConvId] = useState<number | null>(initConvId);
  const [message, setMessage] = useState("");
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { data: conversations, refetch: refetchConvs } = useListConversations({ query: { queryKey: ["conversations"], refetchInterval: 5000 } });
  const { data: messages, refetch: refetchMsgs } = useListChatMessages(
    selectedConvId ?? 0, {},
    { query: { queryKey: ["messages", selectedConvId], enabled: !!selectedConvId, refetchInterval: 3000 } }
  );
  const sendMsg = useSendMessage();
  const deleteMsg = useDeleteMessage();

  const selectedConv = conversations?.find(c => c.id === selectedConvId);

  useEffect(() => {
    if (initConvId && !selectedConvId) setSelectedConvId(initConvId);
  }, [initConvId]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!message.trim() || !selectedConvId) return;
    try {
      await sendMsg.mutateAsync({ conversationId: selectedConvId, data: { message: message.trim() } });
      setMessage("");
      refetchMsgs();
      refetchConvs();
    } catch {
      toast({ title: "Failed to send message", variant: "destructive" });
    }
  };

  const handleDelete = async (msgId: number) => {
    try {
      await deleteMsg.mutateAsync({ id: msgId });
      refetchMsgs();
    } catch {
      toast({ title: "Failed to delete", variant: "destructive" });
    }
  };

  const getDoctorId = () => {
    if (!user) return null;
    return (user as { doctorId?: number }).doctorId ?? null;
  };

  const myDoctorId = getDoctorId();

  return (
    <DashboardLayout role="doctor">
      <div className="max-w-5xl mx-auto h-[calc(100vh-12rem)]">
        <div className="flex h-full border rounded-xl overflow-hidden bg-background">
          {/* Conversations List */}
          <div className={cn("w-72 border-r flex flex-col shrink-0", selectedConvId ? "hidden md:flex" : "flex")}>
            <div className="p-4 border-b">
              <h2 className="font-semibold">Messages</h2>
            </div>
            <div className="flex-1 overflow-y-auto">
              {!conversations?.length ? (
                <div className="py-12 text-center px-4">
                  <MessageSquare className="h-8 w-8 text-muted-foreground mx-auto mb-2 opacity-40" />
                  <p className="text-sm text-muted-foreground">No conversations yet. Connect with colleagues to start chatting.</p>
                </div>
              ) : (
                conversations.map(conv => {
                  const other = conv.otherDoctor as { id?: number; name?: string; photoUrl?: string | null; onlineStatus?: string | null } | null;
                  const lastMsg = conv.lastMessage as { message?: string | null } | null;
                  return (
                    <button key={conv.id} onClick={() => setSelectedConvId(conv.id)}
                      className={cn("w-full text-left p-4 border-b hover:bg-muted/50 transition-colors flex items-start gap-3", selectedConvId === conv.id && "bg-muted")}>
                      <div className="relative shrink-0">
                        <Avatar className="h-10 w-10 bg-primary/10">
                          <AvatarFallback className="text-primary text-sm">{other?.name?.charAt(0) || "D"}</AvatarFallback>
                        </Avatar>
                        <div className="absolute -bottom-0.5 -right-0.5"><OnlineDot status={other?.onlineStatus} /></div>
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-1">
                          <span className="font-medium text-sm truncate">{other?.name || "Doctor"}</span>
                          {(conv.unreadCount ?? 0) > 0 && <Badge className="h-5 w-5 p-0 justify-center text-xs shrink-0">{conv.unreadCount}</Badge>}
                        </div>
                        <p className="text-xs text-muted-foreground truncate mt-0.5">{lastMsg?.message || "No messages yet"}</p>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </div>

          {/* Chat Window */}
          {selectedConvId ? (
            <div className="flex-1 flex flex-col min-w-0">
              {/* Chat Header */}
              <div className="p-4 border-b flex items-center gap-3">
                <Button variant="ghost" size="icon" className="md:hidden" onClick={() => setSelectedConvId(null)}>
                  <ArrowLeft className="h-4 w-4" />
                </Button>
                {(() => {
                  const other = selectedConv?.otherDoctor as { name?: string; onlineStatus?: string | null } | null;
                  return (
                    <>
                      <Avatar className="h-8 w-8 bg-primary/10">
                        <AvatarFallback className="text-primary text-xs">{other?.name?.charAt(0) || "D"}</AvatarFallback>
                      </Avatar>
                      <div>
                        <p className="font-medium text-sm">{other?.name || "Doctor"}</p>
                        <div className="flex items-center gap-1.5">
                          <OnlineDot status={other?.onlineStatus} />
                          <span className="text-xs text-muted-foreground capitalize">{other?.onlineStatus || "offline"}</span>
                        </div>
                      </div>
                    </>
                  );
                })()}
              </div>

              {/* Privacy Notice */}
              <Alert className="rounded-none border-x-0 border-t-0 bg-amber-50 border-amber-200">
                <ShieldAlert className="h-3.5 w-3.5 text-amber-600" />
                <AlertDescription className="text-xs text-amber-700">
                  Do not share patient-identifying information without consent. Follow medical privacy rules.
                </AlertDescription>
              </Alert>

              {/* Messages */}
              <div className="flex-1 overflow-y-auto p-4 space-y-3">
                {messages?.map(msg => {
                  const isMe = msg.senderDoctorId === myDoctorId;
                  if (msg.isDeleted) return null;
                  return (
                    <div key={msg.id} className={cn("flex gap-2 group", isMe && "flex-row-reverse")}>
                      <div className={cn("max-w-xs lg:max-w-sm", isMe && "items-end flex flex-col")}>
                        <div className={cn("rounded-2xl px-4 py-2.5 text-sm", isMe ? "bg-primary text-primary-foreground rounded-tr-sm" : "bg-muted rounded-tl-sm")}>
                          {msg.message}
                        </div>
                        <div className={cn("flex items-center gap-1 mt-1", isMe && "flex-row-reverse")}>
                          <span className="text-xs text-muted-foreground">{new Date(msg.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}</span>
                          {isMe && (
                            <button className="opacity-0 group-hover:opacity-100 transition-opacity" onClick={() => handleDelete(msg.id)}>
                              <Trash2 className="h-3 w-3 text-muted-foreground hover:text-destructive" />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
                <div ref={messagesEndRef} />
              </div>

              {/* Message Input */}
              <form onSubmit={handleSend} className="p-4 border-t flex gap-2">
                <Input
                  placeholder="Type a message..."
                  value={message}
                  onChange={e => setMessage(e.target.value)}
                  className="flex-1"
                  autoComplete="off"
                />
                <Button type="submit" size="icon" disabled={!message.trim() || sendMsg.isPending}>
                  <Send className="h-4 w-4" />
                </Button>
              </form>
            </div>
          ) : (
            <div className="flex-1 flex items-center justify-center text-center p-8">
              <div>
                <MessageSquare className="h-16 w-16 text-muted-foreground mx-auto mb-4 opacity-30" />
                <h3 className="font-semibold text-lg mb-2">Select a conversation</h3>
                <p className="text-muted-foreground text-sm">Choose a conversation from the left to start messaging</p>
              </div>
            </div>
          )}
        </div>
      </div>
    </DashboardLayout>
  );
}
