import { useEffect, useState } from "react";
import { ActivityIndicator, Alert, Image, Pressable, ScrollView, TextInput, View } from "react-native";
import { router } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import { apiRequest, AnterUser } from "@/src/lib/api";
import { API_ORIGIN } from "@/src/lib/config";
import { theme } from "@/src/theme";
import { AppText as Text } from "@/src/components/AppText";

export default function EditProfileScreen(){
 const [name,setName]=useState("");
 const [bio,setBio]=useState("");
 const [avatar,setAvatar]=useState<string>("");
 const [picked,setPicked]=useState<ImagePicker.ImagePickerAsset|null>(null);
 const [loading,setLoading]=useState(true);
 const [saving,setSaving]=useState(false);
 const [error,setError]=useState("");
 useEffect(()=>{apiRequest<{user:AnterUser}>("/me").then(r=>{setName(r.user.name||"");setBio(r.user.bio||"");setAvatar(r.user.avatar||"");}).catch(e=>setError(e instanceof Error?e.message:"تعذر تحميل الملف الشخصي.")).finally(()=>setLoading(false));},[]);
 async function pickAvatar(){
  try{const r=await ImagePicker.launchImageLibraryAsync({mediaTypes:["images"],allowsEditing:true,aspect:[1,1],quality:0.88});if(!r.canceled&&r.assets?.[0])setPicked(r.assets[0]);}
  catch(e){Alert.alert("الصورة الشخصية",e instanceof Error?e.message:"تعذر فتح معرض الصور.");}
 }
 async function save(){
  if(name.trim().length<2){setError("الاسم يجب أن يتكون من حرفين على الأقل.");return;}
  setSaving(true);setError("");
  try{
   if(picked){
    const response=await fetch(picked.uri);if(!response.ok)throw new Error("تعذر قراءة الصورة المختارة.");
    const blob=await response.blob();if(!blob.size)throw new Error("الصورة فارغة.");
    const form=new FormData();form.append("name",name.trim());form.append("bio",bio.trim());form.append("avatar",blob,picked.fileName||"anter-avatar.jpg");
    await apiRequest("/me/profile",{method:"PATCH",body:form});
   }else{
    await apiRequest("/me/profile",{method:"PATCH",body:JSON.stringify({name:name.trim(),bio:bio.trim()})});
   }
   Alert.alert("أنتر","تم حفظ بيانات الملف الشخصي.");router.back();
  }catch(e){setError(e instanceof Error?e.message:"تعذر حفظ التغييرات.");}
  finally{setSaving(false);}
 }
 const imageUri=picked?.uri||(avatar?(avatar.startsWith("http")?avatar:API_ORIGIN+avatar):"");
 const field={color:theme.colors.text,backgroundColor:theme.colors.surface,borderColor:theme.colors.border,borderWidth:1,borderRadius:13,padding:14,marginBottom:12} as const;
 return <ScrollView style={{flex:1,backgroundColor:theme.colors.background}} contentContainerStyle={{padding:22,paddingTop:55,paddingBottom:35}}>
  <Text style={{color:theme.colors.text,fontSize:26,fontWeight:"900",textAlign:"right",marginBottom:22}}>تعديل الملف الشخصي</Text>
  {loading?<ActivityIndicator color={theme.colors.primary}/>:<>
   <View style={{alignItems:"center",marginBottom:18}}>
    <Pressable onPress={pickAvatar} style={{width:112,height:112,borderRadius:56,overflow:"hidden",backgroundColor:theme.colors.primarySoft,borderWidth:2,borderColor:theme.colors.primary,alignItems:"center",justifyContent:"center"}}>
     {imageUri?<Image source={{uri:imageUri}} style={{width:112,height:112}}/>:<Text style={{color:theme.colors.primary,fontSize:38,fontWeight:"900"}}>＋</Text>}
    </Pressable>
    <Pressable onPress={pickAvatar} style={{padding:10}}><Text style={{color:theme.colors.primary,fontWeight:"900"}}>تغيير الصورة الشخصية</Text></Pressable>
   </View>
   <Text style={{color:theme.colors.muted,textAlign:"right",marginBottom:7}}>الاسم الظاهر</Text>
   <TextInput value={name} onChangeText={setName} maxLength={100} textAlign="right" placeholder="اسمك" placeholderTextColor={theme.colors.muted} style={field}/>
   <Text style={{color:theme.colors.muted,textAlign:"right",marginBottom:7}}>نبذة عنك</Text>
   <TextInput value={bio} onChangeText={setBio} maxLength={200} multiline textAlign="right" textAlignVertical="top" placeholder="اكتب نبذة قصيرة..." placeholderTextColor={theme.colors.muted} style={[field,{minHeight:120}]}/>
   <Text style={{color:theme.colors.muted,textAlign:"right",fontSize:11,marginBottom:14}}>{bio.length}/200</Text>
   {!!error&&<Text style={{color:theme.colors.danger,textAlign:"right",marginBottom:12}}>{error}</Text>}
   <Pressable disabled={saving} onPress={save} style={{backgroundColor:theme.colors.primary,padding:15,borderRadius:13,alignItems:"center",opacity:saving?0.6:1}}>{saving?<ActivityIndicator color={theme.colors.background}/>:<Text style={{color:theme.colors.background,fontWeight:"900"}}>حفظ التغييرات</Text>}</Pressable>
  </>}
 </ScrollView>;
}
