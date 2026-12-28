import { useCallback, useState } from "react";
import { ActivityIndicator, Alert, Modal, Pressable, RefreshControl, ScrollView, Share, TextInput, View } from "react-native";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { apiRequest } from "@/src/lib/api";
import { theme } from "@/src/theme";
import { AppText as Text } from "@/src/components/AppText";
import { PostCard, PostCardData } from "@/src/components/PostCard";

type Comment={id:number;content:string;createdAt:string;parentId?:number|null;likeCount?:number;liked?:boolean;author:PostCardData["author"]};
type Detail={post:PostCardData;comments:Comment[]};

export default function PostDetailScreen(){
  const params=useLocalSearchParams<{id:string}>();
  const postId=Number(params.id);
  const [detail,setDetail]=useState<Detail|null>(null);
  const [draft,setDraft]=useState("");
  const [loading,setLoading]=useState(true);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [currentUsername,setCurrentUsername]=useState("");
  const [editing,setEditing]=useState(false);
  const [editDraft,setEditDraft]=useState("");
  const [menuVisible,setMenuVisible]=useState(false);
  const [aiBusy,setAiBusy]=useState<"comment"|"summary"|null>(null);
  const [summary,setSummary]=useState("");

  const load=useCallback(async()=>{
    if(!Number.isFinite(postId)||postId<=0){setError("رابط المنشور غير صالح.");setLoading(false);return;}
    setLoading(true);setError("");
    try{
      const [r,me]=await Promise.all([apiRequest<Detail>("/posts/"+postId),apiRequest<{user:{username:string}}>("/me")]);
      setDetail(r);setCurrentUsername(me.user.username);setEditDraft(r.post.content||"");
    }
    catch(e){setError(e instanceof Error?e.message:"تعذر تحميل المنشور.");}
    finally{setLoading(false);}
  },[postId]);
  useFocusEffect(useCallback(()=>{void load();},[load]));

  async function like(){
    if(!detail)return;
    try{
      const r=await apiRequest<{liked:boolean;likeCount:number}>("/posts/"+postId+"/like",{method:"POST",body:JSON.stringify({reaction:"like"})});
      setDetail({...detail,post:{...detail.post,liked:r.liked,likeCount:r.likeCount}});
    }catch(e){Alert.alert("التفاعل",e instanceof Error?e.message:"تعذر تسجيل الإعجاب.");}
  }
  async function comment(){
    if(!draft.trim()||busy)return;
    setBusy(true);
    try{
      await apiRequest("/posts/"+postId+"/comments",{method:"POST",body:JSON.stringify({content:draft.trim()})});
      setDraft("");
      await load();
    }catch(e){Alert.alert("التعليق",e instanceof Error?e.message:"تعذر إرسال التعليق.");}
    finally{setBusy(false);}
  }
  async function suggestComment(){
    if(!detail||aiBusy)return;
    setAiBusy("comment");
    try{
      const r=await apiRequest<{text:string}>("/ai/assist",{method:"POST",body:JSON.stringify({action:"suggest_comment",postId})});
      setDraft(r.text||"");
    }catch(e){Alert.alert("مساعد أنتر",e instanceof Error?e.message:"تعذر اقتراح التعليق.");}
    finally{setAiBusy(null);}
  }
  async function summarizePost(){
    if(!detail||aiBusy)return;
    setAiBusy("summary");
    try{
      const r=await apiRequest<{summary:string}>("/ai/summarize/"+postId);
      setSummary(r.summary||"");
    }catch(e){Alert.alert("تلخيص المنشور",e instanceof Error?e.message:"تعذر تلخيص المنشور.");}
    finally{setAiBusy(null);}
  }

  async function saveEdit(){
    if(!editDraft.trim()||busy)return;
    setBusy(true);
    try{await apiRequest("/posts/"+postId,{method:"PATCH",body:JSON.stringify({content:editDraft.trim()})});setEditing(false);await load();}
    catch(e){Alert.alert("تعديل المنشور",e instanceof Error?e.message:"تعذر حفظ التعديل.");}
    finally{setBusy(false);}
  }
  function deletePost(){
    Alert.alert("حذف المنشور","هل أنت متأكد من حذف هذا المنشور؟",[
      {text:"إلغاء",style:"cancel"},
      {text:"حذف",style:"destructive",onPress:async()=>{
        try{await apiRequest("/posts/"+postId,{method:"DELETE"});router.back();}
        catch(e){Alert.alert("حذف المنشور",e instanceof Error?e.message:"تعذر حذف المنشور.");}
      }}
    ]);
  }
  async function sharePost(){
    if(!detail?.post.publicId)return;
    const url="https://anter-1.onrender.com/p/"+encodeURIComponent(detail.post.publicId);
    try{await Share.share({title:"منشور على أنتر",message:"شاهد هذا المنشور على أنتر:\n"+url,url});}
    catch(e){Alert.alert("المشاركة",e instanceof Error?e.message:"تعذرت المشاركة.");}
  }
  async function repost(){
    try{
      const r=await apiRequest<{reposted:boolean;count:number}>("/posts/"+postId+"/repost",{method:"POST"});
      Alert.alert("إعادة النشر",r.reposted?"أُعيد نشر المنشور في حسابك.":"تم إلغاء إعادة النشر.");
      await load();
    }catch(e){Alert.alert("إعادة النشر",e instanceof Error?e.message:"تعذر إعادة النشر.");}
  }
  async function hide(){
    Alert.alert("إخفاء المنشور","هل تريد إخفاء هذا المنشور من خلاصتك؟",[
      {text:"إلغاء",style:"cancel"},
      {text:"إخفاء",style:"destructive",onPress:async()=>{
        try{await apiRequest("/posts/"+postId+"/hide",{method:"POST"});Alert.alert("أنتر","تم إخفاء المنشور.");router.back();}
        catch(e){Alert.alert("إخفاء المنشور",e instanceof Error?e.message:"تعذر إخفاء المنشور.");}
      }}
    ]);
  }
  async function report(){
    Alert.alert("الإبلاغ عن المنشور","اختر الإبلاغ عن هذا المحتوى لإرساله إلى فريق أنتر.",[
      {text:"إلغاء",style:"cancel"},
      {text:"إبلاغ",style:"destructive",onPress:async()=>{
        try{await apiRequest("/posts/"+postId+"/report",{method:"POST",body:JSON.stringify({reason:"other",details:"بلاغ من تطبيق ANTER"})});Alert.alert("تم الإبلاغ","وصل البلاغ إلى إدارة أنتر.");}
        catch(e){Alert.alert("الإبلاغ",e instanceof Error?e.message:"تعذر إرسال البلاغ.");}
      }}
    ]);
  }

  return <ScrollView style={{flex:1,backgroundColor:theme.colors.background}} contentContainerStyle={{padding:18,paddingTop:50,paddingBottom:40}} refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={theme.colors.primary}/>}>
    <Pressable onPress={()=>router.back()} style={{alignSelf:"flex-end",paddingVertical:8,marginBottom:12}}><Text style={{color:theme.colors.primary,fontWeight:"800"}}>رجوع ←</Text></Pressable>
    <Text style={{color:theme.colors.text,fontSize:25,fontWeight:"900",textAlign:"right",marginBottom:16}}>المنشور</Text>
    {loading&&!detail?<ActivityIndicator color={theme.colors.primary}/>:null}
    {!!error?<Text style={{color:theme.colors.danger,textAlign:"right",marginBottom:12}}>{error}</Text>:null}
    {detail?<>
      <PostCard post={detail.post}
        onAuthorPress={()=>router.push({pathname:"/user/[username]",params:{username:detail.post.author.username}})}
        onLike={()=>void like()}
        onComments={()=>Alert.alert("التعليقات","قسم التعليقات موجود أسفل المنشور.")}
        onShare={()=>void sharePost()}
        onMorePress={()=>setMenuVisible(true)}
      />
      <Pressable onPress={()=>void summarizePost()} disabled={!!aiBusy} style={{backgroundColor:theme.colors.primarySoft,borderRadius:11,padding:11,alignItems:"center",marginTop:-3,marginBottom:12,opacity:aiBusy?0.6:1}}>
        <Text style={{color:theme.colors.primary,fontWeight:"900"}}>{aiBusy==="summary"?"جارٍ تلخيص المنشور...":"✦ تلخيص المنشور بواسطة مساعد أنتر"}</Text>
      </Pressable>
      {summary?<View style={{backgroundColor:theme.colors.surface,borderColor:theme.colors.border,borderWidth:1,borderRadius:13,padding:13,marginBottom:12}}>
        <Text style={{color:theme.colors.primary,textAlign:"right",fontWeight:"900",marginBottom:6}}>خلاصة مساعد أنتر</Text>
        <Text style={{color:theme.colors.text,textAlign:"right",lineHeight:24}}>{summary}</Text>
        <Pressable onPress={()=>setSummary("")} style={{alignSelf:"flex-start",paddingTop:8}}><Text style={{color:theme.colors.muted,fontSize:12}}>إخفاء الملخص</Text></Pressable>
      </View>:null}
      
      {editing?<View style={{backgroundColor:theme.colors.surface,borderRadius:13,padding:12,marginBottom:12}}>
        <TextInput value={editDraft} onChangeText={setEditDraft} multiline maxLength={3000} textAlign="right" textAlignVertical="top" style={{color:theme.colors.text,minHeight:90}}/>
        <Pressable onPress={saveEdit} disabled={!editDraft.trim()||busy} style={{backgroundColor:theme.colors.primary,padding:11,borderRadius:10,alignItems:"center",marginTop:8}}><Text style={{color:theme.colors.background,fontWeight:"900"}}>{busy?"جارٍ الحفظ...":"حفظ التعديل"}</Text></Pressable>
      </View>:null}
      <Modal visible={menuVisible} transparent animationType="fade" onRequestClose={()=>setMenuVisible(false)}>
        <Pressable onPress={()=>setMenuVisible(false)} style={{flex:1,backgroundColor:"rgba(0,0,0,0.35)",justifyContent:"flex-start",alignItems:"flex-end",paddingTop:110,paddingHorizontal:20}}>
          <Pressable onPress={()=>{}} style={{width:230,backgroundColor:theme.colors.surface,borderRadius:16,borderWidth:1,borderColor:theme.colors.border,padding:8,elevation:8}}>
            {detail.post.author.username===currentUsername?<>
              <Pressable onPress={()=>{setMenuVisible(false);setEditing(v=>!v);}} style={{padding:13,borderRadius:10}}><Text style={{color:theme.colors.primary,textAlign:"right",fontWeight:"800"}}>{editing?"إلغاء التعديل":"✎  تعديل المنشور"}</Text></Pressable>
              <Pressable onPress={()=>{setMenuVisible(false);deletePost();}} style={{padding:13,borderRadius:10}}><Text style={{color:theme.colors.danger,textAlign:"right",fontWeight:"800"}}>حذف المنشور</Text></Pressable>
            </>:null}
            <Pressable onPress={()=>{setMenuVisible(false);void repost();}} style={{padding:13,borderRadius:10}}><Text style={{color:theme.colors.text,textAlign:"right",fontWeight:"800"}}>إعادة النشر</Text></Pressable>
            <Pressable onPress={()=>{setMenuVisible(false);hide();}} style={{padding:13,borderRadius:10}}><Text style={{color:theme.colors.text,textAlign:"right",fontWeight:"800"}}>إخفاء المنشور</Text></Pressable>
            {detail.post.author.username!==currentUsername?<Pressable onPress={()=>{setMenuVisible(false);report();}} style={{padding:13,borderRadius:10}}><Text style={{color:theme.colors.danger,textAlign:"right",fontWeight:"800"}}>الإبلاغ عن المنشور</Text></Pressable>:null}
          </Pressable>
        </Pressable>
      </Modal>
      <Text style={{color:theme.colors.text,textAlign:"right",fontSize:19,fontWeight:"900",marginBottom:10}}>التعليقات ({detail.post.commentCount||detail.comments.length})</Text>
      {detail.comments.map(item=><View key={item.id} style={{backgroundColor:theme.colors.surface,borderColor:theme.colors.border,borderWidth:1,borderRadius:13,padding:12,marginBottom:8}}>
        <Pressable onPress={()=>router.push({pathname:"/user/[username]",params:{username:item.author.username}})}><Text style={{color:theme.colors.primary,textAlign:"right",fontWeight:"900"}}>{item.author.name}</Text><Text style={{color:theme.colors.muted,textAlign:"right",fontSize:11}}>{"@"+item.author.username}</Text></Pressable>
        <Text style={{color:theme.colors.text,textAlign:"right",lineHeight:23,marginTop:7}}>{item.content}</Text>
        <Text style={{color:theme.colors.muted,textAlign:"right",fontSize:10,marginTop:5}}>{item.createdAt?new Date(item.createdAt).toLocaleString():""}</Text>
      </View>)}
      <View style={{backgroundColor:theme.colors.surface,borderColor:theme.colors.border,borderWidth:1,borderRadius:14,padding:12,marginTop:8}}>
        <TextInput value={draft} onChangeText={setDraft} placeholder="اكتب تعليقك..." placeholderTextColor={theme.colors.muted} textAlign="right" multiline style={{color:theme.colors.text,minHeight:54,textAlignVertical:"top"}}/>
        <View style={{flexDirection:"row-reverse",gap:8,marginTop:8}}>
          <Pressable disabled={!draft.trim()||busy} onPress={comment} style={{flex:1,backgroundColor:theme.colors.primary,borderRadius:10,padding:12,alignItems:"center",opacity:!draft.trim()||busy?0.55:1}}>
            {busy?<ActivityIndicator color={theme.colors.background}/>:<Text style={{color:theme.colors.background,fontWeight:"900"}}>إرسال التعليق</Text>}
          </Pressable>
          <Pressable disabled={!!aiBusy} onPress={()=>void suggestComment()} style={{flex:1,backgroundColor:theme.colors.primarySoft,borderRadius:10,padding:12,alignItems:"center",opacity:aiBusy?0.55:1}}>
            <Text style={{color:theme.colors.primary,fontWeight:"900"}}>{aiBusy==="comment"?"جارٍ الاقتراح...":"✦ مساعد أنتر"}</Text>
          </Pressable>
        </View>
      </View>
    </>:null}
  </ScrollView>;
}
