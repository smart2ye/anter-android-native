import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Alert, FlatList, Image, Modal, Pressable, RefreshControl, Share, TextInput, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { useEvent } from "expo";
import * as ImagePicker from "expo-image-picker";
import { VideoView, useVideoPlayer } from "expo-video";
import { apiRequest, AnterUser } from "@/src/lib/api";
import { API_ORIGIN } from "@/src/lib/config";
import { theme } from "@/src/theme";
import { AppText as Text } from "@/src/components/AppText";

type Reel={id:number;publicId:string;title:string;description:string;videoUrl:string;thumbnailUrl?:string;viewCount:number;likeCount:number;commentCount:number;liked:boolean;author:AnterUser};
type ReelComment={id:number;content:string;createdAt:string;author:AnterUser};

function mediaUrl(value?:string){return !value?"":value.startsWith("http")?value:API_ORIGIN+value;}

function ReelPlayer({url}:{url:string}){
  const player=useVideoPlayer(url,p=>{p.loop=true;p.muted=false;});
  const {isPlaying}=useEvent(player,"playingChange",{isPlaying:player.playing});
  function toggle(){
    if(isPlaying)player.pause();
    else player.play();
  }
  return <Pressable onPress={toggle} style={{width:"100%",height:480,backgroundColor:"#020617",borderRadius:18,overflow:"hidden",justifyContent:"center"}}>
    <VideoView player={player} style={{width:"100%",height:"100%"}} contentFit="cover" surfaceType="textureView" nativeControls={false}/>
    <View style={{position:"absolute",alignSelf:"center",backgroundColor:"#0007",padding:12,borderRadius:30}}>
      <Text style={{color:"#fff",fontSize:20}}>{isPlaying?"Ⅱ":"▶"}</Text>
    </View>
  </Pressable>;
}

export default function ReelsScreen(){
  const [items,setItems]=useState<Reel[]>([]);
  const [loading,setLoading]=useState(true);
  const [uploading,setUploading]=useState(false);
  const [error,setError]=useState("");
  const [commentsFor,setCommentsFor]=useState<Reel|null>(null);
  const [comments,setComments]=useState<ReelComment[]>([]);
  const [draft,setDraft]=useState("");
  const [commentBusy,setCommentBusy]=useState(false);
  const viewedIds=useRef<Set<number>>(new Set());

  const load=useCallback(async()=>{
    setLoading(true);setError("");
    try{const r=await apiRequest<{reels:Reel[]}>("/videos/reels?limit=20");setItems(r.reels||[]);}
    catch(e){setError(e instanceof Error?e.message:"تعذر تحميل الريلز.");}
    finally{setLoading(false);}
  },[]);
  useFocusEffect(useCallback(()=>{void load();},[load]));

  async function upload(){
    try{
      const picked=await ImagePicker.launchImageLibraryAsync({mediaTypes:["videos"],quality:1});
      if(picked.canceled||!picked.assets?.[0])return;
      const asset=picked.assets[0];
      setUploading(true);
      const response=await fetch(asset.uri);
      if(!response.ok)throw new Error("تعذر قراءة الفيديو من الجهاز.");
      const blob=await response.blob();
      if(!blob.size)throw new Error("ملف الفيديو فارغ.");
      const form=new FormData();
      form.append("video",blob,asset.fileName||"anter-reel.mp4");
      form.append("description",asset.fileName?.replace(/\.[^.]+$/,"")||"ريل جديد");
      form.append("isReel","true");
      await apiRequest("/videos",{method:"POST",body:form});
      Alert.alert("أنتر","تم رفع الريل بنجاح.");
      await load();
    }catch(e){Alert.alert("رفع الريل",e instanceof Error?e.message:"تعذر رفع الفيديو.");}
    finally{setUploading(false);}
  }

  async function like(reel:Reel){
    try{
      const r=await apiRequest<{liked:boolean;count:number}>("/videos/"+reel.id+"/like",{method:"POST"});
      setItems(old=>old.map(x=>x.id===reel.id?{...x,liked:r.liked,likeCount:r.count}:x));
    }catch(e){Alert.alert("الإعجاب",e instanceof Error?e.message:"تعذر تسجيل الإعجاب.");}
  }
  async function openComments(reel:Reel){
    setCommentsFor(reel);setDraft("");
    try{const r=await apiRequest<{comments:ReelComment[]}>("/videos/"+reel.id+"/comments");setComments(r.comments||[]);}
    catch(e){Alert.alert("التعليقات",e instanceof Error?e.message:"تعذر تحميل التعليقات.");}
  }
  async function sendComment(){
    if(!commentsFor||!draft.trim()||commentBusy)return;
    setCommentBusy(true);
    try{
      const r=await apiRequest<{comments:ReelComment[]}>("/videos/"+commentsFor.id+"/comments",{method:"POST",body:JSON.stringify({content:draft.trim()})});
      setComments(r.comments||[]);setDraft("");
      setItems(old=>old.map(x=>x.id===commentsFor.id?{...x,commentCount:x.commentCount+1}:x));
    }catch(e){Alert.alert("التعليق",e instanceof Error?e.message:"تعذر إرسال التعليق.");}
    finally{setCommentBusy(false);}
  }
  async function share(reel:Reel){
    const url=API_ORIGIN+"/videos/"+encodeURIComponent(reel.publicId);
    try{await Share.share({title:"ريل على أنتر",message:"شاهد هذا الريل على أنتر:\n"+url,url});}
    catch(e){Alert.alert("المشاركة",e instanceof Error?e.message:"تعذرت المشاركة.");}
  }

  const markViewed=useCallback((id:number)=>{if(viewedIds.current.has(id))return;viewedIds.current.add(id);void apiRequest("/videos/"+id+"/view",{method:"POST"}).catch(()=>{});},[]);
  const renderItem=({item}:{item:Reel})=><ReelItem item={item} onView={()=>markViewed(item.id)} onLike={()=>void like(item)} onComments={()=>void openComments(item)} onShare={()=>void share(item)} onAuthor={()=>router.push({pathname:"/user/[username]",params:{username:item.author.username}})}/>;

  return <View style={{flex:1,backgroundColor:theme.colors.background,paddingTop:48}}>
    <View style={{flexDirection:"row-reverse",alignItems:"center",justifyContent:"space-between",paddingHorizontal:18,marginBottom:14}}>
      <View><Text style={{color:theme.colors.text,fontSize:27,fontWeight:"900",textAlign:"right"}}>ريلز أنتر</Text><Text style={{color:theme.colors.muted,textAlign:"right",fontSize:12}}>مقاطع قصيرة من مجتمع أنتر</Text></View>
      <Pressable onPress={upload} disabled={uploading} style={{backgroundColor:theme.colors.primary,borderRadius:12,paddingHorizontal:13,paddingVertical:11}}><Text style={{color:theme.colors.background,fontWeight:"900"}}>{uploading?"جارٍ الرفع...":"＋ ريل"}</Text></Pressable>
    </View>
    {!!error?<Text style={{color:theme.colors.danger,textAlign:"right",paddingHorizontal:18,marginBottom:10}}>{error}</Text>:null}
    <FlatList data={items} keyExtractor={x=>String(x.id)} renderItem={renderItem} refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={theme.colors.primary}/>} contentContainerStyle={{paddingHorizontal:14,paddingBottom:40}} ListEmptyComponent={loading?<ActivityIndicator color={theme.colors.primary}/>:<Text style={{color:theme.colors.muted,textAlign:"center",marginTop:50}}>لا توجد ريلز بعد. كن أول من ينشر مقطعاً.</Text>}/>
    <Modal visible={!!commentsFor} transparent animationType="slide" onRequestClose={()=>setCommentsFor(null)}>
      <View style={{flex:1,justifyContent:"flex-end",backgroundColor:"#0008"}}>
        <View style={{backgroundColor:theme.colors.surface,borderTopLeftRadius:22,borderTopRightRadius:22,padding:18,maxHeight:"78%"}}>
          <View style={{flexDirection:"row-reverse",justifyContent:"space-between",alignItems:"center",marginBottom:14}}>
            <Text style={{color:theme.colors.text,fontSize:19,fontWeight:"900"}}>التعليقات</Text>
            <Pressable onPress={()=>setCommentsFor(null)}><Text style={{color:theme.colors.muted,fontSize:22}}>×</Text></Pressable>
          </View>
          <FlatList data={comments} keyExtractor={x=>String(x.id)} renderItem={({item})=><View style={{paddingVertical:9,borderBottomWidth:1,borderBottomColor:theme.colors.border}}>
            <Text style={{color:theme.colors.primary,textAlign:"right",fontWeight:"900"}}>{item.author.name}</Text>
            <Text style={{color:theme.colors.text,textAlign:"right",marginTop:4}}>{item.content}</Text>
          </View>} ListEmptyComponent={<Text style={{color:theme.colors.muted,textAlign:"center",padding:20}}>لا توجد تعليقات بعد.</Text>}/>
          <TextInput value={draft} onChangeText={setDraft} placeholder="اكتب تعليقك..." placeholderTextColor={theme.colors.muted} textAlign="right" style={{color:theme.colors.text,backgroundColor:theme.colors.background,borderRadius:12,padding:13,marginTop:10}}/>
          <Pressable onPress={sendComment} disabled={!draft.trim()||commentBusy} style={{backgroundColor:theme.colors.primary,padding:13,borderRadius:12,alignItems:"center",marginTop:9,opacity:!draft.trim()||commentBusy?0.5:1}}>
            <Text style={{color:theme.colors.background,fontWeight:"900"}}>{commentBusy?"جارٍ الإرسال...":"إرسال التعليق"}</Text>
          </Pressable>
        </View>
      </View>
    </Modal>
  </View>;
}

function ReelItem({item,onView,onLike,onComments,onShare,onAuthor}:{item:Reel;onView:()=>void;onLike:()=>void;onComments:()=>void;onShare:()=>void;onAuthor:()=>void}){
  useEffect(()=>{onView();},[onView]);
  return <View style={{marginBottom:18,backgroundColor:theme.colors.surface,borderColor:theme.colors.border,borderWidth:1,borderRadius:20,padding:10}}>
    <ReelPlayer url={mediaUrl(item.videoUrl)}/>
    <Pressable onPress={onAuthor} style={{alignSelf:"flex-end",paddingTop:10}}><Text style={{color:theme.colors.text,fontWeight:"900"}}>{item.author.name}  ·  @{item.author.username}</Text></Pressable>
    {!!item.description?<Text style={{color:theme.colors.text,textAlign:"right",lineHeight:23,marginTop:6}}>{item.description}</Text>:null}
    <View style={{flexDirection:"row-reverse",gap:20,marginTop:12}}>
      <Pressable onPress={onLike}><Text style={{color:item.liked?theme.colors.primary:theme.colors.muted,fontWeight:"900"}}>{item.liked?"♥":"♡"} {item.likeCount}</Text></Pressable>
      <Pressable onPress={onComments}><Text style={{color:theme.colors.primary,fontWeight:"800"}}>التعليقات {item.commentCount}</Text></Pressable>
      <Pressable onPress={onShare}><Text style={{color:theme.colors.primary,fontWeight:"800"}}>مشاركة ↗</Text></Pressable>
    </View>
  </View>;
}
