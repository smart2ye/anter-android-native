import { useCallback, useState } from "react";
import { ActivityIndicator, Image, Pressable, RefreshControl, ScrollView, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { apiRequest } from "@/src/lib/api";
import { API_ORIGIN } from "@/src/lib/config";
import { theme } from "@/src/theme";
import { AppText as Text } from "@/src/components/AppText";

type Conversation={listing:{publicId:string;title:string};user:{username:string;name:string;avatar?:string};latestMessage:{id:number;content:string;createdAt:string};unreadCount:number};
function mediaUrl(value?:string){return !value?"":value.startsWith("http")?value:API_ORIGIN+value;}
export default function HarajConversationsScreen(){
 const [items,setItems]=useState<Conversation[]>([]);const [loading,setLoading]=useState(true);const [error,setError]=useState("");
 const load=useCallback(async()=>{setLoading(true);try{const r=await apiRequest<{conversations:Conversation[]}>("/haraj/conversations");setItems(r.conversations||[]);setError("");}catch(e){setError(e instanceof Error?e.message:"تعذر تحميل محادثات الحراج.");}finally{setLoading(false);}},[]);
 useFocusEffect(useCallback(()=>{void load();},[load]));
 return <ScrollView style={{flex:1,backgroundColor:theme.colors.background}} contentContainerStyle={{padding:18,paddingTop:50,paddingBottom:35}} refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={theme.colors.primary}/>}>
  <Pressable onPress={()=>router.back()} style={{alignSelf:"flex-end",paddingVertical:8}}><Text style={{color:theme.colors.primary,fontWeight:"800"}}>رجوع ←</Text></Pressable>
  <Text style={{color:theme.colors.text,fontSize:25,fontWeight:"900",textAlign:"right",marginBottom:14}}>محادثات الحراج</Text>
  {!!error?<Text style={{color:theme.colors.danger,textAlign:"right"}}>{error}</Text>:null}
  {loading&&!items.length?<ActivityIndicator color={theme.colors.primary}/>:null}
  {items.map((item,i)=><Pressable key={item.listing.publicId+"-"+item.user.username+"-"+i} onPress={()=>router.push({pathname:"/haraj-chat/[publicId]/[username]",params:{publicId:item.listing.publicId,username:item.user.username}})} style={{flexDirection:"row-reverse",alignItems:"center",gap:11,backgroundColor:theme.colors.surface,borderWidth:1,borderColor:theme.colors.border,borderRadius:15,padding:13,marginBottom:9}}>
    {item.user.avatar?<Image source={{uri:mediaUrl(item.user.avatar)}} style={{width:48,height:48,borderRadius:24}}/>:<View style={{width:48,height:48,borderRadius:24,backgroundColor:theme.colors.primarySoft,alignItems:"center",justifyContent:"center"}}><Text style={{color:theme.colors.primary,fontWeight:"900"}}>{item.user.name.slice(0,1)}</Text></View>}
    <View style={{flex:1}}>
      <Text style={{color:theme.colors.text,textAlign:"right",fontWeight:"900"}}>{item.user.name} · @{item.user.username}</Text>
      <Text numberOfLines={1} style={{color:theme.colors.primary,textAlign:"right",fontSize:11,marginTop:3}}>{item.listing.title}</Text>
      <Text numberOfLines={1} style={{color:theme.colors.muted,textAlign:"right",fontSize:12,marginTop:4}}>{item.latestMessage.content}</Text>
    </View>
    {item.unreadCount>0?<View style={{backgroundColor:theme.colors.primary,borderRadius:12,minWidth:24,padding:5,alignItems:"center"}}><Text style={{color:theme.colors.background,fontWeight:"900",fontSize:11}}>{item.unreadCount}</Text></View>:null}
  </Pressable>)}
  {!loading&&!items.length?<Text style={{color:theme.colors.muted,textAlign:"center",marginTop:40}}>لا توجد محادثات حراج بعد.</Text>:null}
 </ScrollView>;
}
