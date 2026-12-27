import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, Image, Pressable, ScrollView, Text, View } from "react-native";
import { router, useLocalSearchParams } from "expo-router";
import { apiRequest, AnterUser } from "@/src/lib/api";
import { API_ORIGIN } from "@/src/lib/config";
import { theme } from "@/src/theme";

type Profile=AnterUser&{isFollowing:boolean;isFollowedBy:boolean;isBlocked:boolean;isSelf:boolean;isPrivate?:boolean};
export default function UserProfileScreen(){
 const {username:raw}=useLocalSearchParams<{username:string}>();
 const username=String(raw||"");
 const [user,setUser]=useState<Profile|null>(null);
 const [loading,setLoading]=useState(true);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState("");
 const load=async()=>{try{const r=await apiRequest<{user:Profile}>("/users/"+encodeURIComponent(username));setUser(r.user);setError("");}catch(e){setError(e instanceof Error?e.message:"تعذر تحميل الملف.");}finally{setLoading(false);}};
 useEffect(()=>{void load();},[username]);
 async function follow(){if(!user)return;setBusy(true);try{await apiRequest("/users/"+encodeURIComponent(username)+"/follow",{method:user.isFollowing?"DELETE":"POST"});setUser({...user,isFollowing:!user.isFollowing});}catch(e){Alert.alert("المتابعة",e instanceof Error?e.message:"تعذر تحديث المتابعة.");}finally{setBusy(false);}}
 async function block(){if(!user)return;setBusy(true);try{if(user.isBlocked)await apiRequest("/users/"+encodeURIComponent(username)+"/block",{method:"DELETE"});else await apiRequest("/users/"+encodeURIComponent(username)+"/block",{method:"POST"});setUser({...user,isBlocked:!user.isBlocked});}catch(e){Alert.alert("الحظر",e instanceof Error?e.message:"تعذر تحديث الحظر.");}finally{setBusy(false);}}
 async function report(){try{await apiRequest("/users/"+encodeURIComponent(username)+"/report",{method:"POST",body:JSON.stringify({reason:"other",details:"بلاغ من تطبيق ANTER Android"})});Alert.alert("الإبلاغ","تم إرسال البلاغ إلى إدارة ANTER.");}catch(e){Alert.alert("الإبلاغ",e instanceof Error?e.message:"تعذر إرسال البلاغ.");}}
 const uri=user?.avatar?(user.avatar.startsWith("http")?user.avatar:API_ORIGIN+user.avatar):"";
 return <ScrollView style={{flex:1,backgroundColor:theme.colors.background}} contentContainerStyle={{padding:20,paddingTop:54}}>
  <Pressable onPress={()=>router.back()}><Text style={{color:theme.colors.primary,textAlign:"right",marginBottom:18}}>رجوع</Text></Pressable>
  {loading?<ActivityIndicator color={theme.colors.primary}/>:null}
  {!!error&&<Text style={{color:theme.colors.danger,textAlign:"right"}}>{error}</Text>}
  {user?<View style={{alignItems:"center"}}>
   <View style={{width:104,height:104,borderRadius:52,overflow:"hidden",backgroundColor:theme.colors.primarySoft,borderWidth:2,borderColor:theme.colors.primary,alignItems:"center",justifyContent:"center"}}>
    {uri?<Image source={{uri}} style={{width:104,height:104}}/>:<Text style={{color:theme.colors.primary,fontSize:36,fontWeight:"900"}}>{user.name.slice(0,1)}</Text>}
   </View>
   <Text style={{color:theme.colors.text,fontSize:24,fontWeight:"900",marginTop:14}}>{user.name}</Text>
   <Text style={{color:theme.colors.primary,marginTop:4}}>@{user.username}</Text>
   {!!user.bio&&<Text style={{color:theme.colors.muted,textAlign:"center",lineHeight:23,marginTop:16}}>{user.bio}</Text>}
   <View style={{flexDirection:"row",gap:10,marginTop:22}}>
    {!user.isSelf?<Pressable disabled={busy} onPress={follow} style={{backgroundColor:theme.colors.primary,borderRadius:12,paddingHorizontal:24,paddingVertical:12}}><Text style={{color:theme.colors.background,fontWeight:"900"}}>{busy?"...":user.isFollowing?"إلغاء المتابعة":"متابعة"}</Text></Pressable>:null}
    {!user.isSelf?<Pressable disabled={busy} onPress={block} style={{backgroundColor:theme.colors.surfaceRaised,borderRadius:12,paddingHorizontal:18,paddingVertical:12}}><Text style={{color:theme.colors.text,fontWeight:"800"}}>{user.isBlocked?"إلغاء الحظر":"حظر"}</Text></Pressable>:null}
   </View>
   {!user.isSelf?<Pressable onPress={report} style={{padding:14}}><Text style={{color:theme.colors.danger}}>الإبلاغ عن هذا الحساب</Text></Pressable>:null}
  </View>:null}
 </ScrollView>;
}
