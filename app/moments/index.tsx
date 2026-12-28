import { useCallback, useState } from "react";
import { ActivityIndicator, Image, Pressable, RefreshControl, ScrollView, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { apiRequest } from "@/src/lib/api";
import { API_ORIGIN } from "@/src/lib/config";
import { theme } from "@/src/theme";
import { AppText as Text } from "@/src/components/AppText";
import { PostCard, PostCardData } from "@/src/components/PostCard";

type Moment={id:number;title:string;description:string;coverMedia?:string;postCount:number;posts:PostCardData[]};
function mediaUrl(value?:string){return !value?"":value.startsWith("http")?value:API_ORIGIN+value;}
export default function MomentsScreen(){
 const [items,setItems]=useState<Moment[]>([]);const [loading,setLoading]=useState(true);const [error,setError]=useState("");
 const load=useCallback(async()=>{setLoading(true);setError("");try{const r=await apiRequest<{moments:Moment[]}>("/moments");setItems(r.moments||[]);}catch(e){setError(e instanceof Error?e.message:"تعذر تحميل اللحظات.");}finally{setLoading(false);}},[]);
 useFocusEffect(useCallback(()=>{void load();},[load]));
 return <ScrollView style={{flex:1,backgroundColor:theme.colors.background}} contentContainerStyle={{padding:18,paddingTop:50,paddingBottom:35}} refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={theme.colors.primary}/>}>
  <Text style={{color:theme.colors.text,fontSize:27,fontWeight:"900",textAlign:"right"}}>لحظات أنتر</Text>
  <Text style={{color:theme.colors.muted,textAlign:"right",marginTop:5,marginBottom:18}}>قصص ومحتوى يجمع مجتمع أنتر.</Text>
  {!!error?<Text style={{color:theme.colors.danger,textAlign:"right"}}>{error}</Text>:null}
  {loading&&!items.length?<ActivityIndicator color={theme.colors.primary}/>:null}
  {items.map(item=><Pressable key={item.id} onPress={()=>router.push({pathname:"/moments/[id]",params:{id:String(item.id)}})} style={{backgroundColor:theme.colors.surface,borderWidth:1,borderColor:theme.colors.border,borderRadius:17,padding:12,marginBottom:12}}>
    {item.coverMedia?<Image source={{uri:mediaUrl(item.coverMedia)}} style={{width:"100%",height:165,borderRadius:12}} resizeMode="cover"/>:null}
    <Text style={{color:theme.colors.text,textAlign:"right",fontWeight:"900",fontSize:18,marginTop:10}}>{item.title}</Text>
    {!!item.description?<Text style={{color:theme.colors.muted,textAlign:"right",lineHeight:22,marginTop:5}}>{item.description}</Text>:null}
    <Text style={{color:theme.colors.primary,textAlign:"right",fontWeight:"800",marginTop:8}}>{item.postCount} منشور · استكشف اللحظة ←</Text>
    {item.posts?.slice(0,2).map(post=><View key={post.id} style={{marginTop:10}}><Text numberOfLines={2} style={{color:theme.colors.text,textAlign:"right"}}>{post.content}</Text></View>)}
  </Pressable>)}
  {!loading&&!items.length?<Text style={{color:theme.colors.muted,textAlign:"center",marginTop:40}}>لا توجد لحظات منشورة حالياً.</Text>:null}
 </ScrollView>;
}
