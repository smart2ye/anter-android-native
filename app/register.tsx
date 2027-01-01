import { useState } from "react";
import { ActivityIndicator, Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View } from "react-native";
import { AppText as Text } from "@/src/components/AppText";
import { router } from "expo-router";
import { apiRequest } from "@/src/lib/api";
import { session } from "@/src/lib/session";
import { registerPushDevice } from "@/src/lib/push";
import { theme } from "@/src/theme";

export default function RegisterScreen() {
  const [name,setName]=useState("");
  const [countryCode,setCountryCode]=useState("+967");
  const [phone,setPhone]=useState("");
  const [email,setEmail]=useState("");
  const [password,setPassword]=useState("");
  const [confirm,setConfirm]=useState("");
  const [ref,setRef]=useState("");
  const [termsAccepted,setTermsAccepted]=useState(false);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  async function submit() {
    setError("");
    if(name.trim().length<2) return setError("اكتب اسمك الكامل.");
    if(!email.trim()&&!phone.trim()) return setError("أدخل البريد الإلكتروني أو رقم الجوال.");
    if(password.length<8||!/[A-Za-z\u0600-\u06FF]/.test(password)||!/[0-9]/.test(password)) return setError("كلمة المرور 8 أحرف على الأقل وتحتوي حرفًا ورقمًا.");
    if(password!==confirm) return setError("كلمتا المرور غير متطابقتين.");
    if(!termsAccepted) return setError("يجب الموافقة على شروط الاستخدام وسياسة الخصوصية.");
    setBusy(true);
    try {
      const result=await apiRequest<{accessToken:string}>("/auth/register",{method:"POST",authenticated:false,body:JSON.stringify({name:name.trim(),countryCode,phone:phone.trim(),email:email.trim(),password,ref:ref.trim(),termsAccepted,deviceName:"ANTER Android"})});
      await session.saveToken(result.accessToken);
      void registerPushDevice();
      router.replace("/(tabs)");
    } catch(e) { setError(e instanceof Error?e.message:"تعذر إنشاء الحساب."); }
    finally { setBusy(false); }
  }
  const field={color:theme.colors.text,backgroundColor:theme.colors.surface,borderColor:theme.colors.border,borderWidth:1,borderRadius:13,padding:14,marginBottom:10} as const;
  return <KeyboardAvoidingView style={{flex:1,backgroundColor:theme.colors.background}} behavior={Platform.OS==="ios"?"padding":undefined}>
    <ScrollView contentContainerStyle={{padding:22,paddingTop:48,paddingBottom:36}}>
      <View style={{alignItems:"center",marginBottom:25}}>
        <Image source={{uri:"https://anter-1.onrender.com/static/img/logo.png"}} style={{width:70,height:70}} resizeMode="contain"/>
        <Text style={{color:theme.colors.text,fontSize:27,fontWeight:"900",marginTop:8}}>انضم إلى أنتر</Text>
        <Text style={{color:theme.colors.muted,marginTop:5}}>أنشئ حسابك وابدأ حكايتك</Text>
      </View>
      <TextInput value={name} onChangeText={setName} placeholder="الاسم الكامل" placeholderTextColor={theme.colors.muted} textAlign="right" style={field}/>
      <View style={{flexDirection:"row-reverse",gap:8}}>
        <TextInput value={countryCode} onChangeText={setCountryCode} placeholder="+967" keyboardType="phone-pad" textAlign="center" placeholderTextColor={theme.colors.muted} style={[field,{width:82}]}/>
        <TextInput value={phone} onChangeText={setPhone} placeholder="رقم الجوال (اختياري مع البريد)" keyboardType="phone-pad" placeholderTextColor={theme.colors.muted} textAlign="right" style={[field,{flex:1}]}/>
      </View>
      <TextInput value={email} onChangeText={setEmail} placeholder="البريد الإلكتروني (اختياري مع الجوال)" keyboardType="email-address" autoCapitalize="none" placeholderTextColor={theme.colors.muted} textAlign="right" style={field}/>
      <TextInput value={password} onChangeText={setPassword} placeholder="كلمة المرور" secureTextEntry placeholderTextColor={theme.colors.muted} textAlign="right" style={field}/>
      <TextInput value={confirm} onChangeText={setConfirm} placeholder="تأكيد كلمة المرور" secureTextEntry placeholderTextColor={theme.colors.muted} textAlign="right" style={field}/>
      <TextInput value={ref} onChangeText={setRef} placeholder="رمز الدعوة (اختياري)" autoCapitalize="characters" placeholderTextColor={theme.colors.muted} textAlign="right" style={field}/>
      <Pressable onPress={()=>setTermsAccepted(v=>!v)} style={{flexDirection:"row-reverse",alignItems:"center",gap:10,paddingVertical:12}}>
        <View style={{width:22,height:22,borderRadius:6,borderWidth:1,borderColor:termsAccepted?theme.colors.primary:theme.colors.border,backgroundColor:termsAccepted?theme.colors.primarySoft:"transparent",alignItems:"center",justifyContent:"center"}}><Text style={{color:theme.colors.primary,fontWeight:"900"}}>{termsAccepted?"✓":""}</Text></View>
        <Text style={{color:theme.colors.muted,flex:1,textAlign:"right"}}>أوافق على شروط استخدام ANTER وسياسة الخصوصية</Text>
      </Pressable>
      {!!error&&<Text style={{color:theme.colors.danger,textAlign:"right",marginBottom:12}}>{error}</Text>}
      <Pressable disabled={busy} onPress={submit} style={{backgroundColor:theme.colors.primary,borderRadius:13,padding:16,alignItems:"center",opacity:busy?0.6:1}}>
        {busy?<ActivityIndicator color={theme.colors.background}/>:<Text style={{color:theme.colors.background,fontWeight:"900",fontSize:16}}>إنشاء الحساب</Text>}
      </Pressable>
      <Pressable onPress={()=>router.replace("/login")} style={{padding:15,alignItems:"center"}}><Text style={{color:theme.colors.primary,fontWeight:"800"}}>لدي حساب بالفعل — تسجيل الدخول</Text></Pressable>
      <Text style={{color:theme.colors.muted,textAlign:"center",fontSize:11,lineHeight:19}}>بإنشاء الحساب، فإنك توافق على شروط استخدام ANTER وسياسة الخصوصية.</Text>
    </ScrollView>
  </KeyboardAvoidingView>;
}
