import { useCallback, useRef, useState } from "react";
import { ActivityIndicator, Alert, Pressable, ScrollView, Switch, TextInput, View } from "react-native";
import { AppText as Text } from "@/src/components/AppText";
import { useFocusEffect, router } from "expo-router";
import { apiRequest } from "@/src/lib/api";
import { theme } from "@/src/theme";

type Privacy={profileVisibility:string;wallVisibility:string;hideFollowers:boolean;showOnlineStatus:boolean;messagePrivacy:string;mentionPrivacy:string};
type Device={id:number;deviceName:string;createdAt:string;lastUsedAt?:string;isCurrent:boolean};
type Blocked={id:number;username:string;name:string};

const colors=theme.colors;
export default function SettingsScreen(){
 const [privacy,setPrivacy]=useState<Privacy>({profileVisibility:"public",wallVisibility:"public",hideFollowers:false,showOnlineStatus:true,messagePrivacy:"everyone",mentionPrivacy:"followers_only"});
 const privacyRef=useRef(privacy);
 const confirmedPrivacyRef=useRef(privacy);
 const updateQueueRef=useRef<Promise<void>>(Promise.resolve());
 const [devices,setDevices]=useState<Device[]>([]);
 const [blocked,setBlocked]=useState<Blocked[]>([]);
 const [currentPassword,setCurrentPassword]=useState("");
 const [newPassword,setNewPassword]=useState("");
 const [busy,setBusy]=useState(false);
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState("");
 const load=useCallback(async()=>{
  setLoading(true);setError("");
  try{
   const results=await Promise.allSettled([
    apiRequest<Privacy>("/settings"),
    apiRequest<{devices:Device[]}>("/devices"),
    apiRequest<{blocked:Blocked[]}>("/blocked-users")
   ]);
   const [privacyResult,devicesResult,blockedResult]=results;
   if(privacyResult.status==="fulfilled"){
    privacyRef.current=privacyResult.value;
    confirmedPrivacyRef.current=privacyResult.value;
    setPrivacy(privacyResult.value);
   }
   if(devicesResult.status==="fulfilled")setDevices(devicesResult.value.devices||[]);
   if(blockedResult.status==="fulfilled")setBlocked(blockedResult.value.blocked||[]);
   const failures=results.filter(result=>result.status==="rejected");
   if(failures.length)setError("تعذر تحميل بعض أقسام الإعدادات. يمكنك إعادة فتح الصفحة للمحاولة.");
  }catch(e){setError(e instanceof Error?e.message:"تعذر تحميل الإعدادات.");}
  finally{setLoading(false);}
 },[]);
 useFocusEffect(useCallback(()=>{void load();},[load]));
 async function update<K extends keyof Privacy>(key:K,value:Privacy[K]){
  const next={...privacyRef.current,[key]:value};
  privacyRef.current=next;
  setPrivacy(next);
  const operation=updateQueueRef.current.then(async()=>{
   try{
    await apiRequest("/settings",{method:"POST",body:JSON.stringify({[key]:value})});
    confirmedPrivacyRef.current={...confirmedPrivacyRef.current,[key]:value};
   }catch(e){
    const rolledBack={...privacyRef.current,[key]:confirmedPrivacyRef.current[key]};
    privacyRef.current=rolledBack;
    setPrivacy(rolledBack);
    Alert.alert("الإعدادات",e instanceof Error?e.message:"تعذر حفظ الإعداد.");
   }
  });
  updateQueueRef.current=operation.catch(()=>undefined);
  await operation;
 }
 async function revoke(id:number){
  try{await apiRequest("/devices/"+id,{method:"DELETE"});setDevices(old=>old.filter(x=>x.id!==id));}
  catch(e){Alert.alert("الأجهزة",e instanceof Error?e.message:"تعذر إلغاء الجهاز.");}
 }
 async function unblock(username:string){
  try{await apiRequest("/users/"+encodeURIComponent(username)+"/block",{method:"DELETE"});setBlocked(old=>old.filter(x=>x.username!==username));}
  catch(e){Alert.alert("الحظر",e instanceof Error?e.message:"تعذر إلغاء الحظر.");}
 }
 async function changePassword(){
  if(!currentPassword||newPassword.length<8){Alert.alert("كلمة المرور","أدخل كلمة المرور الحالية والجديدة (8 أحرف على الأقل).");return;}
  setBusy(true);
  try{const r=await apiRequest<{message:string}>("/auth/change-password",{method:"POST",body:JSON.stringify({currentPassword,newPassword})});Alert.alert("الأمان",r.message);setCurrentPassword("");setNewPassword("");}
  catch(e){Alert.alert("الأمان",e instanceof Error?e.message:"تعذر تغيير كلمة المرور.");}
  finally{setBusy(false);}
 }
 const heading={color:colors.text,fontSize:18,fontWeight:"900" as const,textAlign:"right" as const,marginBottom:12};
 const card={backgroundColor:colors.surface,borderColor:colors.border,borderWidth:1,borderRadius:15,padding:14,marginBottom:12};
 const choice=(label:string,key:keyof Privacy,options:{label:string,value:string}[]) => <View style={{marginBottom:14}}><Text style={{color:colors.text,textAlign:"right",fontWeight:"800",marginBottom:8}}>{label}</Text><View style={{flexDirection:"row-reverse",flexWrap:"wrap",gap:7}}>{options.map(o=><Pressable key={o.value} onPress={()=>void update(key,o.value)} style={{paddingHorizontal:12,paddingVertical:9,borderRadius:10,backgroundColor:privacy[key]===o.value?colors.primarySoft:colors.background,borderWidth:1,borderColor:privacy[key]===o.value?colors.primary:colors.border}}><Text style={{color:privacy[key]===o.value?colors.primary:colors.muted,fontWeight:"700"}}>{o.label}</Text></Pressable>)}</View></View>;
 return <ScrollView style={{flex:1,backgroundColor:colors.background}} contentContainerStyle={{padding:18,paddingTop:52,paddingBottom:40}}>
  <Text style={{color:colors.text,fontSize:27,fontWeight:"900",textAlign:"right",marginBottom:18}}>الإعدادات والخصوصية</Text>
  <Pressable onPress={()=>router.push("/about")} style={{backgroundColor:colors.primarySoft,borderColor:colors.primary,borderWidth:1,borderRadius:14,padding:15,marginBottom:12,flexDirection:"row-reverse",justifyContent:"space-between",alignItems:"center"}}>
   <View style={{flex:1}}><Text style={{color:colors.primary,textAlign:"right",fontWeight:"900",fontSize:16}}>عن أنتر</Text><Text style={{color:colors.muted,textAlign:"right",fontSize:12,marginTop:4}}>معلومات التطبيق والإصدار التجريبي</Text></View>
   <Text style={{color:colors.primary,fontSize:20,fontWeight:"900"}}>‹</Text>
  </Pressable>
  {loading?<ActivityIndicator color={colors.primary}/>:null}
  {!!error&&<Text style={{color:colors.danger,textAlign:"right",marginBottom:12}}>{error}</Text>}
  <Pressable onPress={() => router.push("/permissions")} style={{backgroundColor:colors.primarySoft,borderColor:colors.primary,borderWidth:1,borderRadius:14,padding:15,marginBottom:12,flexDirection:"row-reverse",justifyContent:"space-between",alignItems:"center"}}>
   <View style={{flex:1}}><Text style={{color:colors.primary,textAlign:"right",fontWeight:"900",fontSize:16}}>أذونات الهاتف</Text><Text style={{color:colors.muted,textAlign:"right",fontSize:12,marginTop:4}}>الكاميرا · الصور · جهات الاتصال · الموقع · الإشعارات</Text></View>
   <Text style={{color:colors.primary,fontSize:20,fontWeight:"900"}}>‹</Text>
  </Pressable>
  <View style={card}>
   <Text style={heading}>الخصوصية</Text>
   {choice("من يمكنه رؤية ملفك؟","profileVisibility",[{label:"الجميع",value:"public"},{label:"المتابعون",value:"followers"}])}
   {choice("من يمكنه الكتابة على حائطك؟","wallVisibility",[{label:"الجميع",value:"public"},{label:"المتابعون",value:"followers"},{label:"متابعة متبادلة",value:"mutual"},{label:"لا أحد",value:"none"}])}
   {choice("من يمكنه مراسلتك؟","messagePrivacy",[{label:"الجميع",value:"everyone"},{label:"المتابعون",value:"followers"},{label:"لا أحد",value:"none"}])}
   {choice("من يمكنه الإشارة إليك؟","mentionPrivacy",[{label:"الجميع",value:"everyone"},{label:"المتابعون فقط",value:"followers_only"},{label:"لا أحد",value:"nobody"}])}
   <View style={{flexDirection:"row-reverse",alignItems:"center",justifyContent:"space-between",paddingVertical:8}}><Text style={{color:colors.text}}>إخفاء قائمة المتابعين</Text><Switch value={privacy.hideFollowers} onValueChange={v=>void update("hideFollowers",v)} trackColor={{true:colors.primary}}/></View>
   <View style={{flexDirection:"row-reverse",alignItems:"center",justifyContent:"space-between",paddingVertical:8}}><Text style={{color:colors.text}}>إظهار حالة الاتصال</Text><Switch value={privacy.showOnlineStatus} onValueChange={v=>void update("showOnlineStatus",v)} trackColor={{true:colors.primary}}/></View>
  </View>
  <View style={card}>
   <Text style={heading}>الأمان وكلمة المرور</Text>
   <TextInput value={currentPassword} onChangeText={setCurrentPassword} placeholder="كلمة المرور الحالية" secureTextEntry placeholderTextColor={colors.muted} textAlign="right" style={{color:colors.text,backgroundColor:colors.background,padding:13,borderRadius:10,marginBottom:9}}/>
   <TextInput value={newPassword} onChangeText={setNewPassword} placeholder="كلمة المرور الجديدة" secureTextEntry placeholderTextColor={colors.muted} textAlign="right" style={{color:colors.text,backgroundColor:colors.background,padding:13,borderRadius:10,marginBottom:10}}/>
   <Pressable disabled={busy} onPress={changePassword} style={{backgroundColor:colors.primary,padding:13,borderRadius:10,alignItems:"center"}}><Text style={{color:colors.background,fontWeight:"900"}}>{busy?"جارٍ الحفظ...":"تغيير كلمة المرور"}</Text></Pressable>
  </View>
  <View style={card}>
   <Text style={heading}>الأجهزة المسجّلة</Text>
   {devices.length?devices.map(d=><View key={d.id} style={{paddingVertical:10,borderBottomWidth:1,borderBottomColor:colors.border}}><Text style={{color:colors.text,textAlign:"right",fontWeight:"800"}}>{d.deviceName}{d.isCurrent?" · هذا الجهاز":""}</Text><Text style={{color:colors.muted,textAlign:"right",fontSize:11,marginTop:4}}>آخر استخدام: {d.lastUsedAt?new Date(d.lastUsedAt).toLocaleString():"غير متاح"}</Text>{!d.isCurrent?<Pressable onPress={()=>revoke(d.id)} style={{alignSelf:"flex-end",paddingTop:8}}><Text style={{color:colors.danger,fontWeight:"800"}}>إزالة الجهاز</Text></Pressable>:null}</View>):<Text style={{color:colors.muted,textAlign:"right"}}>لا توجد أجهزة أخرى.</Text>}
  </View>
  <View style={card}>
   <Text style={heading}>الحسابات المحظورة</Text>
   {blocked.length?blocked.map(u=><View key={u.id} style={{flexDirection:"row-reverse",alignItems:"center",justifyContent:"space-between",paddingVertical:9}}><Text style={{color:colors.text}}>{u.name} · @{u.username}</Text><Pressable onPress={()=>unblock(u.username)}><Text style={{color:colors.primary,fontWeight:"800"}}>إلغاء الحظر</Text></Pressable></View>):<Text style={{color:colors.muted,textAlign:"right"}}>لا توجد حسابات محظورة.</Text>}
  </View>
 </ScrollView>;
}
