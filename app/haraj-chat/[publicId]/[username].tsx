import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View } from "react-native";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { apiRequest } from "@/src/lib/api";
import { theme } from "@/src/theme";
import { AppText as Text } from "@/src/components/AppText";

type Message={id:number;content:string;senderId:number;receiverId:number;isRead:boolean;createdAt:string};
type Chat={listing:{publicId:string;title:string};otherUser:{username:string;name:string};messages:Message[];};

export default function HarajChatScreen(){
  const p=useLocalSearchParams<{publicId:string;username:string}>();
  const publicId=String(p.publicId||"");const username=String(p.username||"");
  const [chat,setChat]=useState<Chat|null>(null);
  const [draft,setDraft]=useState("");
  const [loading,setLoading]=useState(true);
  const [sending,setSending]=useState(false);
  const [error,setError]=useState("");
  const [myId,setMyId]=useState<number|null>(null);

  const path="/haraj/listings/"+encodeURIComponent(publicId)+"/messages/"+encodeURIComponent(username);
  const load=useCallback(async()=>{
    try{
      const [r,me]=await Promise.all([
        apiRequest<Chat>(path),
        apiRequest<{user:{id:number}}>("/me")
      ]);
      setChat(r);setMyId(me.user.id);setError("");
    }catch(e){setError(e instanceof Error?e.message:"تعذر تحميل المحادثة.");}
    finally{setLoading(false);}
  },[path]);
  useFocusEffect(useCallback(()=>{
    void load();
    const timer=setInterval(()=>{void load();},5000);
    return ()=>clearInterval(timer);
  },[load]));

  async function send(){
    const value=draft.trim();if(!value||sending)return;
    setSending(true);
    try{
      const r=await apiRequest<Chat>(path,{method:"POST",body:JSON.stringify({content:value})});
      setChat(r);setDraft("");
    }catch(e){setError(e instanceof Error?e.message:"تعذر إرسال الرسالة.");}
    finally{setSending(false);}
  }

  return <KeyboardAvoidingView style={{flex:1,backgroundColor:theme.colors.background}} behavior={Platform.OS==="ios"?"padding":undefined}>
    <View style={{paddingTop:48,paddingHorizontal:16,paddingBottom:12,borderBottomWidth:1,borderBottomColor:theme.colors.border,backgroundColor:theme.colors.surface}}>
      <View style={{flexDirection:"row-reverse",alignItems:"center",justifyContent:"space-between"}}>
        <Pressable onPress={()=>router.back()}><Text style={{color:theme.colors.primary,fontWeight:"800"}}>رجوع</Text></Pressable>
        <View style={{flex:1,alignItems:"flex-end",marginRight:14}}>
          <Text style={{color:theme.colors.text,fontSize:18,fontWeight:"900"}}>{chat?.otherUser.name||username}</Text>
          <Text style={{color:theme.colors.muted,fontSize:11}} numberOfLines={1}>{chat?.listing.title||"محادثة بخصوص إعلان"}</Text>
        </View>
      </View>
    </View>
    {!!error?<Text style={{color:theme.colors.danger,textAlign:"right",padding:12}}>{error}</Text>:null}
    {loading&&!chat?<ActivityIndicator color={theme.colors.primary} style={{marginTop:25}}/>:null}
    <ScrollView style={{flex:1}} contentContainerStyle={{padding:14,paddingBottom:20}}>
      {chat?.messages.map(m=>{
        const mine=m.senderId===myId;
        return <View key={m.id} style={{alignSelf:mine?"flex-end":"flex-start",maxWidth:"84%",backgroundColor:mine?theme.colors.primary:theme.colors.surface,borderWidth:mine?0:1,borderColor:theme.colors.border,borderRadius:16,padding:12,marginBottom:9}}>
          <Text style={{color:mine?theme.colors.background:theme.colors.text,textAlign:"right",lineHeight:22}}>{m.content}</Text>
          <Text style={{color:mine?theme.colors.background:"#777",textAlign:"right",fontSize:9,marginTop:5}}>{new Date(m.createdAt).toLocaleTimeString()}</Text>
        </View>;
      })}
      {!loading&&!chat?.messages.length?<Text style={{color:theme.colors.muted,textAlign:"center",marginTop:40}}>ابدأ المحادثة مع البائع.</Text>:null}
    </ScrollView>
    <View style={{flexDirection:"row-reverse",gap:8,padding:12,borderTopWidth:1,borderTopColor:theme.colors.border,backgroundColor:theme.colors.surface}}>
      <TextInput value={draft} onChangeText={setDraft} placeholder="اكتب رسالتك..." placeholderTextColor={theme.colors.muted} textAlign="right" multiline style={{flex:1,maxHeight:100,backgroundColor:theme.colors.background,borderRadius:14,padding:12,color:theme.colors.text}}/>
      <Pressable onPress={send} disabled={!draft.trim()||sending} style={{backgroundColor:theme.colors.primary,borderRadius:12,paddingHorizontal:16,justifyContent:"center",opacity:!draft.trim()||sending?0.5:1}}><Text style={{color:theme.colors.background,fontWeight:"900"}}>{sending?"...":"إرسال"}</Text></Pressable>
    </View>
  </KeyboardAvoidingView>;
}
