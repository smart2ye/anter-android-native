import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, Pressable, ScrollView, TextInput, View } from "react-native";
import { AppText as Text } from "@/src/components/AppText";
import { router } from "expo-router";
import { apiRequest, AnterUser } from "@/src/lib/api";
import { theme } from "@/src/theme";

export default function EditProfileScreen(){
 const [name,setName]=useState("");
 const [bio,setBio]=useState("");
 const [loading,setLoading]=useState(true);
 const [saving,setSaving]=useState(false);
 const [error,setError]=useState("");
 useEffect(()=>{apiRequest<{user:AnterUser}>("/me").then(r=>{setName(r.user.name||"");setBio(r.user.bio||"");}).catch(e=>setError(e instanceof Error?e.message:"تعذر تحميل الملف الشخصي.")).finally(()=>setLoading(false));},[]);
 async function save(){
  if(name.trim().length<2){setError("الاسم يجب أن يتكون من حرفين على الأقل.");return;}
  setSaving(true);setError("");
  try{await apiRequest("/me",{method:"PATCH",body:JSON.stringify({name:name.trim(),bio:bio.trim()})});Alert.alert("أنتر","تم حفظ بيانات الملف الشخصي.");router.back();}
  catch(e){setError(e instanceof Error?e.message:"تعذر حفظ التغييرات.");}
  finally{setSaving(false);}
 }
 const field={color:theme.colors.text,backgroundColor:theme.colors.surface,borderColor:theme.colors.border,borderWidth:1,borderRadius:13,padding:14,marginBottom:12} as const;
 return <ScrollView style={{flex:1,backgroundColor:theme.colors.background}} contentContainerStyle={{padding:22,paddingTop:55}}>
  <Text style={{color:theme.colors.text,fontSize:26,fontWeight:"900",textAlign:"right",marginBottom:22}}>تعديل الملف الشخصي</Text>
  {loading?<ActivityIndicator color={theme.colors.primary}/>:<>
   <Text style={{color:theme.colors.muted,textAlign:"right",marginBottom:7}}>الاسم الظاهر</Text>
   <TextInput value={name} onChangeText={setName} maxLength={100} textAlign="right" placeholder="اسمك" placeholderTextColor={theme.colors.muted} style={field}/>
   <Text style={{color:theme.colors.muted,textAlign:"right",marginBottom:7}}>نبذة عنك</Text>
   <TextInput value={bio} onChangeText={setBio} maxLength={500} multiline textAlign="right" textAlignVertical="top" placeholder="اكتب نبذة قصيرة..." placeholderTextColor={theme.colors.muted} style={[field,{minHeight:120}]}/>
   <Text style={{color:theme.colors.muted,textAlign:"right",fontSize:11,marginBottom:14}}>{bio.length}/500</Text>
   {!!error&&<Text style={{color:theme.colors.danger,textAlign:"right",marginBottom:12}}>{error}</Text>}
   <Pressable disabled={saving} onPress={save} style={{backgroundColor:theme.colors.primary,padding:15,borderRadius:13,alignItems:"center",opacity:saving?0.6:1}}>{saving?<ActivityIndicator color={theme.colors.background}/>:<Text style={{color:theme.colors.background,fontWeight:"900"}}>حفظ التغييرات</Text>}</Pressable>
  </>}
 </ScrollView>;
}
