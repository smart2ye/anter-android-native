import { useCallback, useState } from "react";
import { ActivityIndicator, Alert, Image, Linking, Pressable, RefreshControl, ScrollView, TextInput, View } from "react-native";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { apiRequest, AnterUser } from "@/src/lib/api";
import { API_ORIGIN } from "@/src/lib/config";
import { theme } from "@/src/theme";
import { AppText as Text } from "@/src/components/AppText";

type Listing={id:number;publicId:string;title:string;description:string;categoryLabel:string;price:number|null;currency:string;region:string;city:string;status:string;viewsCount:number;likeCount:number;liked:boolean;saved:boolean;showWhatsapp:boolean;whatsappNumber?:string;images:{url:string}[];isOwner:boolean;seller:{id:number;username:string;name:string;avatar?:string;ratingAverage:number;ratingCount:number}};
type Comment={id:number;content:string;createdAt:string;isDeleted?:boolean;author:AnterUser;replies?:Comment[]};
type Detail={listing:Listing;comments:Comment[];sellerRating:{average:number;count:number}};
function mediaUrl(value?:string){return !value?"":value.startsWith("http")?value:API_ORIGIN+value;}

export default function HarajDetailScreen(){
  const {publicId:raw}=useLocalSearchParams<{publicId:string}>();
  const publicId=String(raw||"");
  const [listing,setListing]=useState<Listing|null>(null);
  const [comments,setComments]=useState<Comment[]>([]);
  const [draft,setDraft]=useState("");
  const [loading,setLoading]=useState(true);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [rating,setRating]=useState(5);

  const load=useCallback(async()=>{
    setLoading(true);setError("");
    try{
      const r=await apiRequest<Detail>("/haraj/listings/"+encodeURIComponent(publicId));
      setListing(r.listing);setComments(r.comments||[]);
    }catch(e){setError(e instanceof Error?e.message:"تعذر تحميل الإعلان.");}
    finally{setLoading(false);}
  },[publicId]);
  useFocusEffect(useCallback(()=>{void load();},[load]));

  async function react(type:"like"|"save"){
    if(!listing)return;
    try{
      const r=await apiRequest<{active:boolean;count:number}>("/haraj/listings/"+encodeURIComponent(publicId)+"/react",{method:"POST",body:JSON.stringify({type})});
      setListing({...listing,[type==="like"?"liked":"saved"]:r.active,...(type==="like"?{likeCount:r.count}:{})});
    }catch(e){Alert.alert("الحراج",e instanceof Error?e.message:"تعذر حفظ التفاعل.");}
  }
  async function sendComment(){
    if(!draft.trim()||busy)return;
    setBusy(true);
    try{
      await apiRequest("/haraj/listings/"+encodeURIComponent(publicId)+"/comments",{method:"POST",body:JSON.stringify({content:draft.trim()})});
      setDraft("");await load();
    }catch(e){Alert.alert("التعليق",e instanceof Error?e.message:"تعذر إرسال التعليق.");}
    finally{setBusy(false);}
  }
  async function report(){
    Alert.alert("الإبلاغ عن الإعلان","هل تريد إرسال بلاغ إلى إدارة الحراج؟",[
      {text:"إلغاء",style:"cancel"},
      {text:"إبلاغ",style:"destructive",onPress:async()=>{
        try{await apiRequest("/haraj/listings/"+encodeURIComponent(publicId)+"/report",{method:"POST",body:JSON.stringify({reason:"other",details:"بلاغ من تطبيق أنتر"})});Alert.alert("أنتر","تم إرسال البلاغ.");}
        catch(e){Alert.alert("البلاغ",e instanceof Error?e.message:"تعذر إرسال البلاغ.");}
      }}
    ]);
  }
  async function ownerAction(action:"sold"|"renew"){
    try{
      await apiRequest("/haraj/listings/"+encodeURIComponent(publicId)+"/"+action,{method:"POST"});
      Alert.alert("الحراج",action==="sold"?"تم تحديد الإعلان كمباع.":"تم تجديد الإعلان.");
      await load();
    }catch(e){Alert.alert("الحراج",e instanceof Error?e.message:"تعذر تنفيذ العملية.");}
  }
  async function rateSeller(){
    try{
      await apiRequest("/haraj/listings/"+encodeURIComponent(publicId)+"/rate",{method:"POST",body:JSON.stringify({rating,comment:"تقييم من تطبيق أنتر"})});
      Alert.alert("التقييم","شكراً لك، تم إرسال تقييمك.");
    }catch(e){Alert.alert("التقييم",e instanceof Error?e.message:"تعذر إرسال التقييم.");}
  }
  function contact(){
    if(!listing)return;
    if(listing.showWhatsapp&&listing.whatsappNumber){
      const number=listing.whatsappNumber.replace(/[^0-9]/g,"");
      void Linking.openURL("https://wa.me/"+number).catch(()=>Alert.alert("واتساب","تعذر فتح واتساب."));
    }else{
      router.push({pathname:"/haraj-chat/[publicId]/[username]",params:{publicId:listing.publicId,username:listing.seller.username}});
    }
  }

  return <ScrollView style={{flex:1,backgroundColor:theme.colors.background}} contentContainerStyle={{padding:18,paddingTop:48,paddingBottom:40}} refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={theme.colors.primary}/>}>
    <Pressable onPress={()=>router.back()} style={{alignSelf:"flex-end",paddingVertical:8,marginBottom:10}}><Text style={{color:theme.colors.primary,fontWeight:"800"}}>رجوع ←</Text></Pressable>
    {loading&&!listing?<ActivityIndicator color={theme.colors.primary}/>:null}
    {!!error?<Text style={{color:theme.colors.danger,textAlign:"right"}}>{error}</Text>:null}
    {listing?<>
      <ScrollView horizontal pagingEnabled showsHorizontalScrollIndicator={false} contentContainerStyle={{flexDirection:"row-reverse",gap:8}}>
        {listing.images.map((img,i)=><Image key={i} source={{uri:mediaUrl(img.url)}} resizeMode="cover" style={{width:320,height:260,borderRadius:16,backgroundColor:theme.colors.surfaceRaised}}/>)}
      </ScrollView>
      <Text style={{color:theme.colors.text,fontSize:24,fontWeight:"900",textAlign:"right",marginTop:16}}>{listing.title}</Text>
      <Text style={{color:theme.colors.primary,fontSize:21,fontWeight:"900",textAlign:"right",marginTop:7}}>{listing.price===null?"السعر عند التواصل":listing.price+" "+(listing.currency||"")}</Text>
      <Text style={{color:theme.colors.muted,textAlign:"right",marginTop:7}}>{listing.categoryLabel} · {listing.region} · {listing.city} · مشاهدات {listing.viewsCount}</Text>
      <Text style={{color:theme.colors.text,textAlign:"right",lineHeight:26,marginTop:18}}>{listing.description}</Text>
      <View style={{flexDirection:"row-reverse",gap:18,marginTop:16,paddingVertical:13,borderTopWidth:1,borderBottomWidth:1,borderColor:theme.colors.border}}>
        <Pressable onPress={()=>void react("like")}><Text style={{color:listing.liked?theme.colors.primary:theme.colors.muted,fontWeight:"900"}}>{listing.liked?"♥":"♡"} {listing.likeCount}</Text></Pressable>
        <Pressable onPress={()=>void react("save")}><Text style={{color:listing.saved?theme.colors.primary:theme.colors.muted,fontWeight:"900"}}>{listing.saved?"★":"☆"} حفظ الإعلان</Text></Pressable>
        <Pressable onPress={report}><Text style={{color:theme.colors.danger,fontWeight:"800"}}>إبلاغ</Text></Pressable>
      </View>
      <View style={{backgroundColor:theme.colors.surface,borderColor:theme.colors.border,borderWidth:1,borderRadius:15,padding:14,marginTop:16}}>
        <Text style={{color:theme.colors.text,textAlign:"right",fontWeight:"900",fontSize:17}}>البائع</Text>
        <Pressable onPress={()=>router.push({pathname:"/user/[username]",params:{username:listing.seller.username}})} style={{flexDirection:"row-reverse",alignItems:"center",gap:10,marginTop:12}}>
          {listing.seller.avatar?<Image source={{uri:mediaUrl(listing.seller.avatar)}} style={{width:46,height:46,borderRadius:23}}/>:<View style={{width:46,height:46,borderRadius:23,backgroundColor:theme.colors.primarySoft,alignItems:"center",justifyContent:"center"}}><Text style={{color:theme.colors.primary,fontWeight:"900"}}>{listing.seller.name.slice(0,1)}</Text></View>}
          <View style={{flex:1}}><Text style={{color:theme.colors.text,textAlign:"right",fontWeight:"900"}}>{listing.seller.name}</Text><Text style={{color:theme.colors.muted,textAlign:"right",fontSize:11}}>{"@"+listing.seller.username}</Text></View>
          <Text style={{color:theme.colors.primary,fontWeight:"900"}}>★ {listing.seller.ratingAverage||0} ({listing.seller.ratingCount||0})</Text>
        </Pressable>
        {!listing.isOwner?<Pressable onPress={contact} style={{backgroundColor:theme.colors.primary,borderRadius:12,padding:14,alignItems:"center",marginTop:14}}><Text style={{color:theme.colors.background,fontWeight:"900"}}>{listing.showWhatsapp&&listing.whatsappNumber?"تواصل عبر واتساب":"مراسلة البائع"}</Text></Pressable>:<View style={{flexDirection:"row-reverse",gap:8,marginTop:14}}>
          <Pressable onPress={()=>void ownerAction("sold")} style={{flex:1,backgroundColor:theme.colors.primarySoft,padding:12,borderRadius:10,alignItems:"center"}}><Text style={{color:theme.colors.primary,fontWeight:"900"}}>تم البيع</Text></Pressable>
          <Pressable onPress={()=>void ownerAction("renew")} style={{flex:1,backgroundColor:theme.colors.surfaceRaised,padding:12,borderRadius:10,alignItems:"center"}}><Text style={{color:theme.colors.text,fontWeight:"900"}}>تجديد الإعلان</Text></Pressable>
        </View>}
      </View>
      {listing.status==="sold"&&!listing.isOwner?<View style={{marginTop:16,backgroundColor:theme.colors.surface,borderRadius:14,padding:14}}>
        <Text style={{color:theme.colors.text,textAlign:"right",fontWeight:"900"}}>قيّم تجربتك مع البائع</Text>
        <View style={{flexDirection:"row-reverse",gap:12,justifyContent:"center",marginVertical:12}}>{[1,2,3,4,5].map(n=><Pressable key={n} onPress={()=>setRating(n)}><Text style={{fontSize:26,color:n<=rating?"#E5A923":theme.colors.muted}}>★</Text></Pressable>)}</View>
        <Pressable onPress={rateSeller} style={{backgroundColor:theme.colors.primary,padding:12,borderRadius:10,alignItems:"center"}}><Text style={{color:theme.colors.background,fontWeight:"900"}}>إرسال التقييم</Text></Pressable>
      </View>:null}
      <Text style={{color:theme.colors.text,textAlign:"right",fontSize:18,fontWeight:"900",marginTop:22,marginBottom:10}}>الأسئلة والتعليقات</Text>
      {comments.map(c=><View key={c.id} style={{backgroundColor:theme.colors.surface,borderRadius:12,borderWidth:1,borderColor:theme.colors.border,padding:12,marginBottom:8}}>
        <Text style={{color:theme.colors.primary,textAlign:"right",fontWeight:"900"}}>{c.author.name}</Text>
        <Text style={{color:theme.colors.text,textAlign:"right",marginTop:5}}>{c.content}</Text>
        {c.replies?.map(reply=><View key={reply.id} style={{marginTop:8,marginRight:15,borderRightWidth:2,borderRightColor:theme.colors.primary,paddingRight:9}}><Text style={{color:theme.colors.primary,textAlign:"right",fontWeight:"800"}}>{reply.author.name}</Text><Text style={{color:theme.colors.text,textAlign:"right",marginTop:3}}>{reply.content}</Text></View>)}
      </View>)}
      <TextInput value={draft} onChangeText={setDraft} placeholder="اكتب سؤالاً أو تعليقاً..." placeholderTextColor={theme.colors.muted} textAlign="right" style={{backgroundColor:theme.colors.surface,borderRadius:12,padding:13,color:theme.colors.text,marginTop:8}}/>
      <Pressable onPress={sendComment} style={{backgroundColor:theme.colors.primary,padding:13,borderRadius:11,alignItems:"center",marginTop:8}}><Text style={{color:theme.colors.background,fontWeight:"900"}}>إرسال</Text></Pressable>
    </>:null}
  </ScrollView>;
}
