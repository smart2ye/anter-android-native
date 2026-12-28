import { useState } from "react";
import { ActivityIndicator, Image, Pressable, ScrollView, TextInput, View } from "react-native";
import { AppText as Text } from "@/src/components/AppText";
import { router } from "expo-router";
import { apiRequest, AnterUser } from "@/src/lib/api";
import { API_ORIGIN } from "@/src/lib/config";
import { theme } from "@/src/theme";

type SearchUser=AnterUser & {isFollowing:boolean;isPrivate:boolean};
export default function ExploreScreen(){
 const [query,setQuery]=useState("");
 const [users,setUsers]=useState<SearchUser[]>([]);
 const [loading,setLoading]=useState(false);
 const [error,setError]=useState("");
 const [busyUser,setBusyUser]=useState<string|null>(null);
 async function search(){
  if(query.trim().length<2){setError("اكتب حرفين على الأقل للبحث.");return;}
  setLoading(true);setError("");
  try{const r=await apiRequest<{users:SearchUser[]}>("/search/users?q="+encodeURIComponent(query.trim()));setUsers(r.users||[]);}
  catch(e){setError(e instanceof Error?e.message:"تعذر البحث.");}
  finally{setLoading(false);}
 }
 async function toggle(user:SearchUser){
  setBusyUser(user.username);setError("");
  try{
   await apiRequest("/users/"+encodeURIComponent(user.username)+"/follow",{method:user.isFollowing?"DELETE":"POST"});
   setUsers(old=>old.map(x=>x.username===user.username?{...x,isFollowing:!x.isFollowing}:x));
  }catch(e){setError(e instanceof Error?e.message:"تعذر تحديث المتابعة.");}
  finally{setBusyUser(null);}
 }
 return <View style={{flex:1,backgroundColor:theme.colors.background,paddingTop:52,paddingHorizontal:18}}>
  <Text style={{color:theme.colors.text,fontSize:27,fontWeight:"900",textAlign:"right",marginBottom:18}}>استكشاف</Text>
  <View style={{flexDirection:"row-reverse",gap:8,marginBottom:14}}>
   <TextInput value={query} onChangeText={setQuery} onSubmitEditing={search} returnKeyType="search" placeholder="ابحث عن الأشخاص بالاسم أو المعرف" placeholderTextColor={theme.colors.muted} textAlign="right" style={{flex:1,color:theme.colors.text,backgroundColor:theme.colors.surface,borderColor:theme.colors.border,borderWidth:1,borderRadius:13,padding:13}}/>
   <Pressable onPress={search} style={{backgroundColor:theme.colors.primary,borderRadius:13,paddingHorizontal:16,justifyContent:"center"}}><Text style={{color:theme.colors.background,fontWeight:"900"}}>بحث</Text></Pressable>
  </View>
  {!!error&&<Text style={{color:theme.colors.danger,textAlign:"right",marginBottom:10}}>{error}</Text>}
  {loading?<ActivityIndicator color={theme.colors.primary}/>:null}
  <ScrollView keyboardShouldPersistTaps="handled">
   {users.map(user=>{
    const uri=user.avatar?(user.avatar.startsWith("http")?user.avatar:API_ORIGIN+user.avatar):"";
    return <View key={user.id} style={{flexDirection:"row-reverse",alignItems:"center",gap:11,backgroundColor:theme.colors.surface,borderColor:theme.colors.border,borderWidth:1,borderRadius:15,padding:12,marginBottom:9}}>
     <Pressable onPress={()=>router.push({pathname:"/user/[username]",params:{username:user.username}})} style={{width:46,height:46,borderRadius:23,overflow:"hidden",backgroundColor:theme.colors.primarySoft,alignItems:"center",justifyContent:"center"}}>
      {uri?<Image source={{uri}} style={{width:46,height:46}}/>:<Text style={{color:theme.colors.primary,fontWeight:"900",fontSize:18}}>{user.name.slice(0,1)}</Text>}
     </Pressable>
     <Pressable onPress={()=>router.push({pathname:"/user/[username]",params:{username:user.username}})} style={{flex:1}}>
      <Text style={{color:theme.colors.text,textAlign:"right",fontWeight:"900"}}>{user.name}</Text>
      <Text style={{color:theme.colors.muted,textAlign:"right",fontSize:11}}>@{user.username}{user.isPrivate?" · حساب خاص":""}</Text>
     </Pressable>
     <Pressable disabled={busyUser===user.username||user.isPrivate} onPress={()=>toggle(user)} style={{paddingHorizontal:12,paddingVertical:9,borderRadius:10,backgroundColor:user.isFollowing?theme.colors.surfaceRaised:theme.colors.primarySoft,opacity:user.isPrivate?0.5:1}}>
      {busyUser===user.username?<ActivityIndicator color={theme.colors.primary}/>:<Text style={{color:theme.colors.primary,fontWeight:"900",fontSize:12}}>{user.isFollowing?"إلغاء المتابعة":user.isPrivate?"خاص":"متابعة"}</Text>}
     </Pressable>
    </View>;
   })}
   {!loading&&query.length>=2&&!users.length?<Text style={{color:theme.colors.muted,textAlign:"center",marginTop:30}}>لا توجد نتائج مطابقة.</Text>:null}
  </ScrollView>
 </View>;
}
