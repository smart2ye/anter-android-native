import { useCallback, useState } from "react";
import { ActivityIndicator, Image, Pressable, RefreshControl, ScrollView, Share, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { apiRequest } from "@/src/lib/api";
import { API_BASE_URL } from "@/src/lib/config";
import { session } from "@/src/lib/session";
import { theme } from "@/src/theme";
import { AppText as Text } from "@/src/components/AppText";

type Summary={user_info:{name:string;username:string;joined_date?:string;is_verified:boolean};year:number;stats:{total_posts:number;likes_received:number;comments_received:number;total_interactions:number;followers:number;following:number};top_post?:{id:number;content:string;likes:number;comments:number}|null;top_interactors:{username:string;name:string;interactions:number}[]};
export default function YearReviewScreen(){
 const [summary,setSummary]=useState<Summary|null>(null);const [loading,setLoading]=useState(true);const [error,setError]=useState("");const [auth,setAuth]=useState<Record<string,string>>({});
 const load=useCallback(async()=>{setLoading(true);setError("");try{const [r,token]=await Promise.all([apiRequest<{year:number;summary:Summary}>("/year-in-review"),session.getToken()]);setSummary(r.summary);setAuth(token?{Authorization:"Bearer "+token}:{});}catch(e){setError(e instanceof Error?e.message:"تعذر تحميل حصادك السنوي.");}finally{setLoading(false);}},[]);
 useFocusEffect(useCallback(()=>{void load();},[load]));
 async function share(){if(!summary)return;const s=summary.stats;const message="حصادي على أنتر لعام "+summary.year+"\nالمنشورات: "+s.total_posts+"\nالإعجابات: "+s.likes_received+"\nالتعليقات: "+s.comments_received+"\nالتفاعلات: "+s.total_interactions+"\nتابعني على ANTER";try{await Share.share({message});}catch{}}
 return <ScrollView style={{flex:1,backgroundColor:theme.colors.background}} contentContainerStyle={{padding:18,paddingTop:50,paddingBottom:35}} refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={theme.colors.primary}/>}>
  <Text style={{color:theme.colors.text,fontSize:27,fontWeight:"900",textAlign:"right"}}>حصادي السنوي</Text>
  <Text style={{color:theme.colors.muted,textAlign:"right",marginTop:5,marginBottom:18}}>عام من الحكايات والتفاعل في أنتر.</Text>
  {loading&&!summary?<ActivityIndicator color={theme.colors.primary}/>:null}
  {!!error?<Text style={{color:theme.colors.danger,textAlign:"right"}}>{error}</Text>:null}
  {summary?<>
    <View style={{backgroundColor:theme.colors.navy,borderRadius:20,padding:20,marginBottom:16}}>
      <Text style={{color:"#78F7FD",textAlign:"right",fontWeight:"900",letterSpacing:2}}>ANTER · YEAR IN REVIEW</Text>
      <Text style={{color:"#FFFFFF",textAlign:"right",fontSize:27,fontWeight:"900",marginTop:12}}>{summary.user_info.name}</Text>
      <Text style={{color:"#C9D7F2",textAlign:"right"}}>{"@"+summary.user_info.username+" · "+summary.year}</Text>
      <View style={{flexDirection:"row-reverse",flexWrap:"wrap",gap:9,marginTop:18}}>
        {[[summary.stats.total_posts,"منشور"],[summary.stats.likes_received,"إعجاب"],[summary.stats.comments_received,"تعليق"],[summary.stats.total_interactions,"تفاعل"]].map(([n,label],i)=><View key={i} style={{width:"47%",backgroundColor:"#FFFFFF18",borderRadius:13,padding:12}}><Text style={{color:"#FFFFFF",fontSize:23,fontWeight:"900",textAlign:"right"}}>{n}</Text><Text style={{color:"#C9D7F2",textAlign:"right"}}>{label}</Text></View>)}
      </View>
    </View>
    <View style={{backgroundColor:theme.colors.surface,borderWidth:1,borderColor:theme.colors.border,borderRadius:16,padding:15,marginBottom:14}}>
      <Text style={{color:theme.colors.text,textAlign:"right",fontSize:17,fontWeight:"900"}}>مجتمعك</Text>
      <Text style={{color:theme.colors.muted,textAlign:"right",marginTop:8}}>المتابعون: {summary.stats.followers} · تتابع: {summary.stats.following}</Text>
      <Text style={{color:theme.colors.muted,textAlign:"right",marginTop:5}}>انضممت إلى أنتر: {summary.user_info.joined_date||"—"}</Text>
    </View>
    {summary.top_post?<View style={{backgroundColor:theme.colors.surface,borderWidth:1,borderColor:theme.colors.border,borderRadius:16,padding:15,marginBottom:14}}>
      <Text style={{color:theme.colors.text,textAlign:"right",fontWeight:"900"}}>منشورك الأبرز</Text>
      <Text style={{color:theme.colors.muted,textAlign:"right",lineHeight:22,marginTop:8}}>{summary.top_post.content}</Text>
      <Text style={{color:theme.colors.primary,textAlign:"right",marginTop:8}}>♥ {summary.top_post.likes} · تعليقات {summary.top_post.comments}</Text>
    </View>:null}
    {summary.top_interactors.length?<View style={{backgroundColor:theme.colors.surface,borderWidth:1,borderColor:theme.colors.border,borderRadius:16,padding:15,marginBottom:14}}>
      <Text style={{color:theme.colors.text,textAlign:"right",fontWeight:"900",marginBottom:10}}>أكثر من تفاعلوا معك</Text>
      {summary.top_interactors.map(x=><Text key={x.username} style={{color:theme.colors.muted,textAlign:"right",paddingVertical:5}}>{x.name} · @{x.username} · {x.interactions} تفاعل</Text>)}
    </View>:null}
    <Image source={{uri:API_BASE_URL+"/year-in-review/"+summary.year+"/card.png",headers:auth}} resizeMode="contain" style={{width:"100%",height:240,marginVertical:10}}/>
    <Pressable onPress={share} style={{backgroundColor:theme.colors.primary,borderRadius:13,padding:15,alignItems:"center",marginTop:8}}><Text style={{color:theme.colors.background,fontWeight:"900"}}>مشاركة حصادي</Text></Pressable>
  </>:null}
 </ScrollView>;
}
