import { useCallback, useState } from "react";
import { ActivityIndicator, Pressable, RefreshControl, ScrollView } from "react-native";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { apiRequest } from "@/src/lib/api";
import { theme } from "@/src/theme";
import { AppText as Text } from "@/src/components/AppText";
import { PostCard, PostCardData } from "@/src/components/PostCard";

type Moment={id:number;title:string;description:string;coverMedia?:string;postCount:number};
export default function MomentDetailScreen(){
 const p=useLocalSearchParams<{id:string}>();const id=String(p.id||"");
 const [moment,setMoment]=useState<Moment|null>(null);const [posts,setPosts]=useState<PostCardData[]>([]);const [loading,setLoading]=useState(true);const [error,setError]=useState("");
 const load=useCallback(async()=>{setLoading(true);try{const r=await apiRequest<{moment:Moment;posts:PostCardData[]}>("/moments/"+encodeURIComponent(id));setMoment(r.moment);setPosts(r.posts||[]);setError("");}catch(e){setError(e instanceof Error?e.message:"تعذر تحميل اللحظة.");}finally{setLoading(false);}},[id]);
 useFocusEffect(useCallback(()=>{void load();},[load]));
 async function like(post:PostCardData){
  try{const r=await apiRequest<{liked:boolean;likeCount:number}>("/posts/"+post.id+"/like",{method:"POST",body:JSON.stringify({reaction:"like"})});setPosts(old=>old.map(x=>x.id===post.id?{...x,liked:r.liked,likeCount:r.likeCount}:x));}
  catch(e){setError(e instanceof Error?e.message:"تعذر تسجيل الإعجاب.");}
 }
 return <ScrollView style={{flex:1,backgroundColor:theme.colors.background}} contentContainerStyle={{padding:18,paddingTop:50,paddingBottom:35}} refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={theme.colors.primary}/>}>
  <Pressable onPress={()=>router.back()} style={{alignSelf:"flex-end",padding:8}}><Text style={{color:theme.colors.primary}}>رجوع ←</Text></Pressable>
  {loading&&!moment?<ActivityIndicator color={theme.colors.primary}/>:null}
  {!!error?<Text style={{color:theme.colors.danger,textAlign:"right"}}>{error}</Text>:null}
  {moment?<><Text style={{color:theme.colors.text,fontSize:25,fontWeight:"900",textAlign:"right"}}>{moment.title}</Text><Text style={{color:theme.colors.muted,textAlign:"right",marginTop:8,marginBottom:18}}>{moment.description}</Text>
   {posts.map(post=><PostCard key={post.id} post={post} onAuthorPress={()=>router.push({pathname:"/user/[username]",params:{username:post.author.username}})} onPostPress={()=>router.push({pathname:"/post/[id]",params:{id:String(post.id)}})} onLike={()=>void like(post)} onComments={()=>router.push({pathname:"/post/[id]",params:{id:String(post.id)}})}/>)}
  </>:null}
 </ScrollView>;
}
