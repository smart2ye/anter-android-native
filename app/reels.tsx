import { useCallback, useEffect, useRef, useState } from "react";
import { ActivityIndicator, Alert, FlatList, Image, Modal, Pressable, RefreshControl, Share, TextInput, View, useWindowDimensions } from "react-native";
import type { ComponentProps } from "react";
import { router, useFocusEffect } from "expo-router";
import { useEvent } from "expo";
import * as ImagePicker from "expo-image-picker";
import { VideoView, useVideoPlayer } from "expo-video";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { apiRequest, AnterUser } from "@/src/lib/api";
import { API_ORIGIN } from "@/src/lib/config";
import { theme } from "@/src/theme";
import { AppText as Text } from "@/src/components/AppText";

type Reel={id:number;publicId:string;title:string;description:string;videoUrl:string;thumbnailUrl?:string;viewCount:number;likeCount:number;commentCount:number;liked:boolean;author:AnterUser};
type ReelComment={id:number;content:string;createdAt:string;author:AnterUser};

function mediaUrl(value?:string){return !value?"":value.startsWith("http")?value:API_ORIGIN+value;}

function ReelPlayer({url,isActive}:{url:string;isActive:boolean}){
  const player=useVideoPlayer(url,p=>{p.loop=true;p.muted=false;});
  const {isPlaying}=useEvent(player,"playingChange",{isPlaying:player.playing});

  useEffect(()=>{
    if(isActive) player.play();
    else player.pause();
    return ()=>{player.pause();};
  },[isActive,player]);

  function toggle(){
    if(isPlaying)player.pause();
    else if(isActive)player.play();
  }

  return <Pressable onPress={toggle} style={{flex:1,width:"100%",backgroundColor:"#020617",justifyContent:"center"}}>
    <VideoView player={player} style={{width:"100%",height:"100%"}} contentFit="cover" surfaceType="textureView" nativeControls={false}/>
    {!isPlaying?<View pointerEvents="none" style={{position:"absolute",alignSelf:"center",backgroundColor:"#0008",padding:16,borderRadius:40}}><Text style={{color:"#fff",fontSize:28}}>▶</Text></View>:null}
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
  const [activeIndex,setActiveIndex]=useState(0);
  const [screenFocused,setScreenFocused]=useState(true);
  const viewedIds=useRef<Set<number>>(new Set());
  const {height}=useWindowDimensions();
  const insets=useSafeAreaInsets();
  const headerHeight=58;
  const pageHeight=Math.max(320,height-insets.top-insets.bottom-headerHeight);

  const load=useCallback(async()=>{
    setLoading(true);setError("");
    try{
      const r=await apiRequest<{reels:Reel[]}>("/videos/reels?limit=20");
      setItems(r.reels||[]);
      setActiveIndex(0);
    }catch(e){setError(e instanceof Error?e.message:"تعذر تحميل الريلز.");}
    finally{setLoading(false);}
  },[]);
  useFocusEffect(useCallback(()=>{
    setScreenFocused(true);
    void load();
    return ()=>setScreenFocused(false);
  },[load]));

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

  const markViewed=useCallback((id:number)=>{
    if(viewedIds.current.has(id))return;
    viewedIds.current.add(id);
    void apiRequest("/videos/"+id+"/view",{method:"POST"}).catch(()=>{});
  },[]);
  const onViewableItemsChanged=useRef(({viewableItems}:Parameters<NonNullable<ComponentProps<typeof FlatList<Reel>>["onViewableItemsChanged"]>>[0])=>{
    const visible=viewableItems.find(x=>x.isViewable&&x.index!==null);
    if(visible&&typeof visible.index==="number")setActiveIndex(visible.index);
  }).current;
  const viewabilityConfig=useRef({itemVisiblePercentThreshold:80}).current;
  const renderItem=({item,index}:{item:Reel;index:number})=><ReelItem item={item} active={screenFocused&&index===activeIndex} pageHeight={pageHeight} onView={()=>markViewed(item.id)} onLike={()=>void like(item)} onComments={()=>void openComments(item)} onShare={()=>void share(item)} onAuthor={()=>router.push({pathname:"/user/[username]",params:{username:item.author.username}})}/>;

  return <View style={{flex:1,backgroundColor:"#020617",paddingTop:insets.top}}>
    <View style={{height:headerHeight,flexDirection:"row-reverse",alignItems:"center",justifyContent:"space-between",paddingHorizontal:18,backgroundColor:"#020617"}}>
      <View><Text style={{color:"#fff",fontSize:23,fontWeight:"900",textAlign:"right"}}>ريلز أنتر</Text><Text style={{color:"#cbd5e1",textAlign:"right",fontSize:11}}>اسحب للأعلى لمشاهدة المزيد</Text></View>
      <Pressable onPress={upload} disabled={uploading} style={{backgroundColor:theme.colors.primary,borderRadius:12,paddingHorizontal:13,paddingVertical:10,opacity:uploading?0.6:1}}><Text style={{color:theme.colors.background,fontWeight:"900"}}>{uploading?"جارٍ الرفع...":"＋ ريل"}</Text></Pressable>
    </View>
    {!!error?<Text style={{color:"#fca5a5",textAlign:"center",padding:10}}>{error}</Text>:null}
    <FlatList
      data={items}
      keyExtractor={x=>String(x.id)}
      renderItem={renderItem}
      extraData={activeIndex}
      pagingEnabled
      snapToInterval={pageHeight}
      snapToAlignment="start"
      decelerationRate="fast"
      disableIntervalMomentum
      showsVerticalScrollIndicator={false}
      onViewableItemsChanged={onViewableItemsChanged}
      viewabilityConfig={viewabilityConfig}
      initialNumToRender={2}
      maxToRenderPerBatch={2}
      windowSize={3}
      removeClippedSubviews
      getItemLayout={(_,index)=>({length:pageHeight,offset:pageHeight*index,index})}
      refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={theme.colors.primary}/>}
      ListEmptyComponent={loading?<ActivityIndicator color={theme.colors.primary} style={{marginTop:40}}/>:<Text style={{color:"#cbd5e1",textAlign:"center",marginTop:50}}>لا توجد ريلز بعد. كن أول من ينشر مقطعاً.</Text>}
    />
    <View style={{height:insets.bottom,backgroundColor:"#020617"}}/>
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

function ReelItem({item,active,pageHeight,onView,onLike,onComments,onShare,onAuthor}:{item:Reel;active:boolean;pageHeight:number;onView:()=>void;onLike:()=>void;onComments:()=>void;onShare:()=>void;onAuthor:()=>void}){
  useEffect(()=>{if(active)onView();},[active,onView]);
  return <View style={{height:pageHeight,width:"100%",backgroundColor:"#020617",overflow:"hidden"}}>
    <ReelPlayer url={mediaUrl(item.videoUrl)} isActive={active}/>
    <View pointerEvents="box-none" style={{position:"absolute",left:0,right:0,bottom:18+0,flexDirection:"row",alignItems:"flex-end",justifyContent:"space-between",paddingHorizontal:16}}>
      <View style={{flex:1,paddingRight:14}}>
        <Pressable onPress={onAuthor} style={{alignSelf:"flex-end",paddingVertical:8}}><Text style={{color:"#fff",fontWeight:"900",textShadowColor:"#000",textShadowRadius:5}}>{item.author.name}  ·  @{item.author.username}</Text></Pressable>
        {!!item.description?<Text numberOfLines={3} style={{color:"#fff",textAlign:"right",lineHeight:22,textShadowColor:"#000",textShadowRadius:5}}>{item.description}</Text>:null}
        <Text style={{color:"#e2e8f0",textAlign:"right",fontSize:11,marginTop:7}}>▶ {item.viewCount} مشاهدة</Text>
      </View>
      <View style={{alignItems:"center",gap:22,paddingBottom:8}}>
        <Pressable onPress={onLike} style={{alignItems:"center"}}><Text style={{color:item.liked?"#fb7185":"#fff",fontSize:30}}>♥</Text><Text style={{color:"#fff",fontSize:12,fontWeight:"800"}}>{item.likeCount}</Text></Pressable>
        <Pressable onPress={onComments} style={{alignItems:"center"}}><Text style={{color:"#fff",fontSize:27}}>▢</Text><Text style={{color:"#fff",fontSize:12,fontWeight:"800"}}>{item.commentCount}</Text></Pressable>
        <Pressable onPress={onShare} style={{alignItems:"center"}}><Text style={{color:"#fff",fontSize:26}}>↗</Text><Text style={{color:"#fff",fontSize:12,fontWeight:"800"}}>مشاركة</Text></Pressable>
      </View>
    </View>
  </View>;
}
