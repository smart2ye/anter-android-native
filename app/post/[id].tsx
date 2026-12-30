import { useCallback, useState } from "react";
import * as Clipboard from "expo-clipboard";
import { ActivityIndicator, Alert, Modal, Pressable, RefreshControl, ScrollView, Share, TextInput, View } from "react-native";
import { router, useFocusEffect, useLocalSearchParams } from "expo-router";
import { apiRequest } from "@/src/lib/api";
import { theme } from "@/src/theme";
import { AppText as Text } from "@/src/components/AppText";
import { PostCard, PostCardData } from "@/src/components/PostCard";

type Comment={id:number;content:string;createdAt:string;parentId?:number|null;likeCount:number;liked:boolean;canEdit?:boolean;author:PostCardData["author"];replies:Comment[]};
type Detail={post:PostCardData;comments:Comment[]};

export default function PostDetailScreen(){
  const params=useLocalSearchParams<{id:string;menu?:string}>();
  const postId=Number(params.id);
  const [detail,setDetail]=useState<Detail|null>(null);
  const [draft,setDraft]=useState("");
  const [replyTo,setReplyTo]=useState<Comment|null>(null);
  const [loading,setLoading]=useState(true);
  const [busy,setBusy]=useState(false);
  const [error,setError]=useState("");
  const [currentUsername,setCurrentUsername]=useState("");
  const [editing,setEditing]=useState(false);
  const [editDraft,setEditDraft]=useState("");
  const [menuVisible,setMenuVisible]=useState(false);
  const [aiBusy,setAiBusy]=useState<"comment"|"summary"|null>(null);
  const [summary,setSummary]=useState("");
  const [editingCommentId,setEditingCommentId]=useState<number|null>(null);
  const [commentEditDraft,setCommentEditDraft]=useState("");

  const load=useCallback(async()=>{
    if(!Number.isFinite(postId)||postId<=0){setError("رابط المنشور غير صالح.");setLoading(false);return;}
    setLoading(true);setError("");
    try{
      const [r,comments,me]=await Promise.all([apiRequest<{post:PostCardData}>("/posts/"+postId),apiRequest<{comments:Comment[]}>("/posts/"+postId+"/comments"),apiRequest<{user:{username:string}}>("/me")]);
      setDetail({post:r.post,comments:comments.comments||[]});setCurrentUsername(me.user.username);setEditDraft(r.post.content||"");
      if(params.menu==="1"){setMenuVisible(true);router.setParams({menu:undefined});}
    }
    catch(e){setError(e instanceof Error?e.message:"تعذر تحميل المنشور.");}
    finally{setLoading(false);}
  },[postId,params.menu]);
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
      await apiRequest("/posts/"+postId+"/comments",{method:"POST",body:JSON.stringify({content:draft.trim(),...(replyTo?{parentId:replyTo.id}:{})})});
      setDraft("");setReplyTo(null);await load();
    }catch(e){Alert.alert(replyTo?"الرد":"التعليق",e instanceof Error?e.message:"تعذر إرسال المحتوى.");}
    finally{setBusy(false);}
  }
  async function toggleCommentLike(item:Comment){
    try{
      const r=await apiRequest<{liked:boolean;likeCount:number}>("/comments/"+item.id+"/like",{method:"POST"});
      setDetail(old=>old?({...old,comments:old.comments.map(root=>root.id===item.id?{...root,liked:r.liked,likeCount:r.likeCount}:({...root,replies:root.replies.map(reply=>reply.id===item.id?{...reply,liked:r.liked,likeCount:r.likeCount}:reply)}))}):old);
    }catch(e){Alert.alert("التفاعل",e instanceof Error?e.message:"تعذر تسجيل الإعجاب.");}
  }
  async function saveCommentEdit(commentId:number){
    const content=commentEditDraft.trim();
    if(!content||busy)return;
    setBusy(true);
    try{
      await apiRequest("/comments/"+commentId,{method:"PATCH",body:JSON.stringify({content})});
      setEditingCommentId(null);setCommentEditDraft("");await load();
    }catch(e){Alert.alert("تعديل التعليق",e instanceof Error?e.message:"تعذر حفظ التعديل.");}
    finally{setBusy(false);}
  }
  function deleteComment(commentId:number){
    Alert.alert("حذف التعليق","هل تريد حذف هذا التعليق؟",[
      {text:"إلغاء",style:"cancel"},
      {text:"حذف",style:"destructive",onPress:async()=>{
        try{await apiRequest("/comments/"+commentId,{method:"DELETE"});await load();}
        catch(e){Alert.alert("حذف التعليق",e instanceof Error?e.message:"تعذر حذف التعليق.");}
      }}
    ]);
  }
  function openCommentActions(item:Comment){
    const isCommentAuthor=item.author.username===currentUsername;
    const isPostAuthor=detail?.post.author.username===currentUsername;
    const actions=[
      {text:"إلغاء",style:"cancel" as const},
      ...(isCommentAuthor?[{text:"تعديل",onPress:()=>{setEditingCommentId(item.id);setCommentEditDraft(item.content);}}]:[]),
      ...(isCommentAuthor||isPostAuthor?[{text:"حذف",style:"destructive" as const,onPress:()=>deleteComment(item.id)}]:[])
    ];
    Alert.alert("خيارات التعليق","اختر الإجراء المطلوب.",actions);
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
  async function copyPostText(){
    if(!detail?.post.content?.trim())return;
    try{await Clipboard.setStringAsync(detail.post.content);setMenuVisible(false);Alert.alert("تم النسخ","نُسخ نص المنشور إلى الحافظة.");}
    catch(e){Alert.alert("نسخ المنشور",e instanceof Error?e.message:"تعذر نسخ نص المنشور.");}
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
            {!!detail.post.content?.trim()?<Pressable onPress={()=>void copyPostText()} style={{padding:13,borderRadius:10}}><Text style={{color:theme.colors.text,textAlign:"right",fontWeight:"800"}}>نسخ نص المنشور</Text></Pressable>:null}
            <Pressable onPress={()=>{setMenuVisible(false);void repost();}} style={{padding:13,borderRadius:10}}><Text style={{color:theme.colors.text,textAlign:"right",fontWeight:"800"}}>إعادة النشر</Text></Pressable>
            <Pressable onPress={()=>{setMenuVisible(false);hide();}} style={{padding:13,borderRadius:10}}><Text style={{color:theme.colors.text,textAlign:"right",fontWeight:"800"}}>إخفاء المنشور</Text></Pressable>
            {detail.post.author.username!==currentUsername?<Pressable onPress={()=>{setMenuVisible(false);report();}} style={{padding:13,borderRadius:10}}><Text style={{color:theme.colors.danger,textAlign:"right",fontWeight:"800"}}>الإبلاغ عن المنشور</Text></Pressable>:null}
          </Pressable>
        </Pressable>
      </Modal>
      <Text style={{color:theme.colors.text,textAlign:"right",fontSize:19,fontWeight:"900",marginBottom:10}}>التعليقات ({detail.post.commentCount||detail.comments.length})</Text>
      {detail.comments.map(item=><View key={item.id} style={{backgroundColor:theme.colors.surface,borderColor:theme.colors.border,borderWidth:1,borderRadius:13,padding:12,marginBottom:9}}>
        <Pressable onPress={()=>router.push({pathname:"/user/[username]",params:{username:item.author.username}})}><View><Text style={{color:theme.colors.primary,textAlign:"right",fontWeight:"900"}}>{item.author.name}</Text><Text style={{color:theme.colors.muted,textAlign:"right",fontSize:11}}>{"@"}{item.author.username}</Text></View></Pressable>
        {editingCommentId===item.id?<View style={{marginTop:7}}>
          <TextInput value={commentEditDraft} onChangeText={setCommentEditDraft} multiline maxLength={1000} textAlign="right" textAlignVertical="top" style={{color:theme.colors.text,minHeight:55,borderWidth:1,borderColor:theme.colors.border,borderRadius:9,padding:8}}/>
          <View style={{flexDirection:"row-reverse",gap:8,marginTop:6}}>
            <Pressable onPress={()=>void saveCommentEdit(item.id)} disabled={!commentEditDraft.trim()||busy} style={{backgroundColor:theme.colors.primary,padding:8,borderRadius:8,opacity:!commentEditDraft.trim()||busy?0.5:1}}><Text style={{color:theme.colors.background,fontWeight:"800"}}>حفظ</Text></Pressable>
            <Pressable onPress={()=>setEditingCommentId(null)} style={{padding:8}}><Text style={{color:theme.colors.muted}}>إلغاء</Text></Pressable>
          </View>
        </View>:<Text style={{color:theme.colors.text,textAlign:"right",lineHeight:23,marginTop:7}}>{item.content}</Text>}
        <View style={{flexDirection:"row-reverse",gap:18,marginTop:9}}>
          <Pressable onPress={()=>void toggleCommentLike(item)}><Text style={{color:item.liked?"#e11d48":theme.colors.muted,fontWeight:"800"}}>{item.liked?"♥":"♡"} {item.likeCount||0}</Text></Pressable>
          <Pressable onPress={()=>{setReplyTo(item);setDraft("");}}><Text style={{color:theme.colors.primary,fontWeight:"800"}}>↩ رد</Text></Pressable>
          {item.author.username===currentUsername||detail.post.author.username===currentUsername?<Pressable onPress={()=>openCommentActions(item)}><Text style={{color:theme.colors.muted,fontWeight:"800"}}>⋮ خيارات</Text></Pressable>:null}
        </View>
        {!!item.replies?.length?<View style={{marginTop:9,marginRight:10,borderRightWidth:2,borderRightColor:theme.colors.border,paddingRight:10}}>
          {item.replies.map(reply=><View key={reply.id} style={{paddingVertical:8}}>
            <Pressable onPress={()=>router.push({pathname:"/user/[username]",params:{username:reply.author.username}})}><Text style={{color:theme.colors.primary,textAlign:"right",fontWeight:"800"}}>{reply.author.name} <Text style={{color:theme.colors.muted,fontSize:10}}>@{reply.author.username}</Text></Text></Pressable>
            {editingCommentId===reply.id?<View style={{marginTop:5}}>
              <TextInput value={commentEditDraft} onChangeText={setCommentEditDraft} multiline maxLength={1000} textAlign="right" textAlignVertical="top" style={{color:theme.colors.text,minHeight:50,borderWidth:1,borderColor:theme.colors.border,borderRadius:9,padding:8}}/>
              <View style={{flexDirection:"row-reverse",gap:8,marginTop:6}}>
                <Pressable onPress={()=>void saveCommentEdit(reply.id)} disabled={!commentEditDraft.trim()||busy} style={{backgroundColor:theme.colors.primary,padding:8,borderRadius:8,opacity:!commentEditDraft.trim()||busy?0.5:1}}><Text style={{color:theme.colors.background,fontWeight:"800"}}>حفظ</Text></Pressable>
                <Pressable onPress={()=>setEditingCommentId(null)} style={{padding:8}}><Text style={{color:theme.colors.muted}}>إلغاء</Text></Pressable>
              </View>
            </View>:<Text style={{color:theme.colors.text,textAlign:"right",lineHeight:22,marginTop:5}}>{reply.content}</Text>}
            <View style={{flexDirection:"row-reverse",gap:18,marginTop:6}}>
              <Pressable onPress={()=>void toggleCommentLike(reply)}><Text style={{color:reply.liked?"#e11d48":theme.colors.muted,fontWeight:"800"}}>{reply.liked?"♥":"♡"} {reply.likeCount||0}</Text></Pressable>
              {reply.author.username===currentUsername||detail.post.author.username===currentUsername?<Pressable onPress={()=>openCommentActions(reply)}><Text style={{color:theme.colors.muted,fontWeight:"800"}}>⋮ خيارات</Text></Pressable>:null}
              <Pressable onPress={()=>{setReplyTo(item);setDraft("");}}><Text style={{color:theme.colors.primary,fontWeight:"800"}}>↩ رد</Text></Pressable>
            </View>
          </View>)}
        </View>:null}
      </View>)}
      <View style={{backgroundColor:theme.colors.surface,borderColor:theme.colors.border,borderWidth:1,borderRadius:14,padding:12,marginTop:8}}>
        {replyTo?<View style={{flexDirection:"row-reverse",justifyContent:"space-between",alignItems:"center",marginBottom:7}}><Text style={{color:theme.colors.primary,fontWeight:"800"}}>الرد على {replyTo.author.name}</Text><Pressable onPress={()=>setReplyTo(null)}><Text style={{color:theme.colors.muted}}>إلغاء ×</Text></Pressable></View>:null}
        <TextInput value={draft} onChangeText={setDraft} placeholder={replyTo?"اكتب ردك...":"اكتب تعليقك..."} placeholderTextColor={theme.colors.muted} textAlign="right" multiline style={{color:theme.colors.text,minHeight:54,textAlignVertical:"top"}}/>
        <View style={{flexDirection:"row-reverse",gap:8,marginTop:8}}>
          <Pressable disabled={!draft.trim()||busy} onPress={comment} style={{flex:1,backgroundColor:theme.colors.primary,borderRadius:10,padding:12,alignItems:"center",opacity:!draft.trim()||busy?0.55:1}}>
            {busy?<ActivityIndicator color={theme.colors.background}/>:<Text style={{color:theme.colors.background,fontWeight:"900"}}>{replyTo?"إرسال الرد":"إرسال التعليق"}</Text>}
          </Pressable>
          <Pressable disabled={!!aiBusy} onPress={()=>void suggestComment()} style={{flex:1,backgroundColor:theme.colors.primarySoft,borderRadius:10,padding:12,alignItems:"center",opacity:aiBusy?0.55:1}}>
            <Text style={{color:theme.colors.primary,fontWeight:"900"}}>{aiBusy==="comment"?"جارٍ الاقتراح...":"✦ مساعد أنتر"}</Text>
          </Pressable>
        </View>
      </View>
    </>:null}
  </ScrollView>;
}
