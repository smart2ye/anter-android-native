import { useCallback, useState } from "react";
import { ActivityIndicator, Alert, Image, Pressable, RefreshControl, ScrollView, Share, TextInput, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import { apiRequest, AnterUser } from "@/src/lib/api";
import { API_ORIGIN } from "@/src/lib/config";
import { theme } from "@/src/theme";
import { AppText as Text } from "@/src/components/AppText";
import { PostCard, PostCardData } from "@/src/components/PostCard";

type SearchUser = AnterUser & { isFollowing?: boolean; isPrivate?: boolean; followerCount?: number };
type Reel = { id:number; publicId:string; title:string; description:string; videoUrl:string; thumbnailUrl?:string; viewCount:number; likeCount:number; commentCount:number; liked:boolean; author:SearchUser };
type DiscoverData = { users:SearchUser[]; posts:PostCardData[]; reels:Reel[]; trendingHashtags?:{tag:string;postCount:number}[] };

const shortcuts = [
  { label:"الريلز", icon:"▶", path:"/reels", color:theme.colors.purple },
  { label:"الحراج", icon:"⌂", path:"/haraj", color:theme.colors.electric },
  { label:"اللحظات", icon:"✦", path:"/moments", color:theme.colors.cyan },
  { label:"حصادي", icon:"▤", path:"/year-in-review", color:theme.colors.primary },
  { label:"لوحة المبدع", icon:"◈", path:"/creator", color:theme.colors.purple },
] as const;

function mediaUrl(value?:string){return !value?"":value.startsWith("http")?value:API_ORIGIN+value;}

export default function ExploreScreen(){
  const [query,setQuery]=useState("");
  const [users,setUsers]=useState<SearchUser[]>([]);
  const [posts,setPosts]=useState<PostCardData[]>([]);
  const [reels,setReels]=useState<Reel[]>([]);
  const [trendingHashtags,setTrendingHashtags]=useState<{tag:string;postCount:number}[]>([]);
  const [loading,setLoading]=useState(true);
  const [searching,setSearching]=useState(false);
  const [error,setError]=useState("");
  const [busyUser,setBusyUser]=useState<string|null>(null);
  const [isSearch,setIsSearch]=useState(false);

  const loadExplore=useCallback(async()=>{
    setLoading(true);setError("");setIsSearch(false);
    try{
      const result=await apiRequest<DiscoverData>("/explore?limit=18");
      setUsers(result.users||[]);setPosts(result.posts||[]);setReels(result.reels||[]);setTrendingHashtags(result.trendingHashtags||[]);
    }catch(e){setError(e instanceof Error?e.message:"تعذر تحميل الاستكشاف.");}
    finally{setLoading(false);}
  },[]);
  useFocusEffect(useCallback(()=>{void loadExplore();},[loadExplore]));

  async function search(){
    const term=query.trim();
    if(term.length<2){setError("اكتب حرفين على الأقل للبحث.");return;}
    setSearching(true);setError("");setIsSearch(true);
    try{
      if(term.startsWith("#")){
        const result=await apiRequest<{posts:PostCardData[]}>("/hashtags/"+encodeURIComponent(term.slice(1)));
        setUsers([]);setReels([]);setPosts(result.posts||[]);
      }else{
        const result=await apiRequest<DiscoverData>("/search?q="+encodeURIComponent(term));
        setUsers(result.users||[]);setPosts(result.posts||[]);setReels(result.reels||[]);
      }
    }catch(e){setError(e instanceof Error?e.message:"تعذر البحث.");}
    finally{setSearching(false);}
  }

  async function toggleFollow(user:SearchUser){
    if(busyUser===user.username)return;
    setBusyUser(user.username);
    try{
      const next=await apiRequest<{isFollowing:boolean}>("/users/"+encodeURIComponent(user.username)+"/follow",{method:user.isFollowing?"DELETE":"POST"});
      setUsers(old=>old.map(item=>item.username===user.username?{...item,isFollowing:next.isFollowing}:item));
    }catch(e){Alert.alert("المتابعة",e instanceof Error?e.message:"تعذر تحديث المتابعة.");}
    finally{setBusyUser(null);}
  }

  async function toggleLike(post:PostCardData){
    try{
      const result=await apiRequest<{liked:boolean;likeCount:number}>("/posts/"+post.id+"/like",{method:"POST",body:JSON.stringify({reaction:"like"})});
      setPosts(old=>old.map(item=>item.id===post.id?{...item,liked:result.liked,likeCount:result.likeCount}:item));
    }catch(e){Alert.alert("التفاعل",e instanceof Error?e.message:"تعذر تسجيل الإعجاب.");}
  }

  async function sharePost(post:PostCardData){
    if(!post.publicId)return;
    const url=API_ORIGIN+"/p/"+encodeURIComponent(post.publicId);
    try{await Share.share({title:"منشور على أنتر",message:"شاهد هذا المنشور على أنتر:\n"+url,url});}
    catch(e){Alert.alert("المشاركة",e instanceof Error?e.message:"تعذرت المشاركة.");}
  }

  const UserRow=({item}:{item:SearchUser})=>{
    const uri=mediaUrl(item.avatar);
    return <View style={{flexDirection:"row-reverse",alignItems:"center",gap:11,backgroundColor:theme.colors.surface,borderColor:theme.colors.border,borderWidth:1,borderRadius:15,padding:12,marginBottom:9}}>
      <Pressable onPress={()=>router.push({pathname:"/user/[username]",params:{username:item.username}})} style={{width:48,height:48,borderRadius:24,overflow:"hidden",backgroundColor:theme.colors.primarySoft,alignItems:"center",justifyContent:"center"}}>
        {uri?<Image source={{uri}} style={{width:48,height:48}}/>:<Text style={{color:theme.colors.primary,fontWeight:"900",fontSize:18}}>{(item.name||item.username).slice(0,1)}</Text>}
      </Pressable>
      <Pressable onPress={()=>router.push({pathname:"/user/[username]",params:{username:item.username}})} style={{flex:1}}>
        <Text style={{color:theme.colors.text,textAlign:"right",fontWeight:"900"}}>{item.name||item.username}{item.isVerified?"  ✓":""}{item.isFounder?"  ♛":""}{item.isEarlyMember?"  ★":""}</Text>
        <Text style={{color:theme.colors.muted,textAlign:"right",fontSize:11}}>{"@"+item.username}{item.followerCount!==undefined?" · "+item.followerCount+" متابع":""}</Text>
      </Pressable>
      <Pressable disabled={busyUser===item.username} onPress={()=>void toggleFollow(item)} style={{paddingHorizontal:12,paddingVertical:9,borderRadius:10,backgroundColor:item.isFollowing?theme.colors.surfaceRaised:theme.colors.primary,opacity:busyUser===item.username?0.55:1}}>
        <Text style={{color:item.isFollowing?theme.colors.text:theme.colors.background,fontWeight:"900",fontSize:12}}>{busyUser===item.username?"...":item.isFollowing?"تتابعه":"＋ متابعة"}</Text>
      </Pressable>
    </View>;
  };

  return <ScrollView style={{flex:1,backgroundColor:theme.colors.background}} contentContainerStyle={{padding:18,paddingTop:50,paddingBottom:34}} refreshControl={<RefreshControl refreshing={loading} onRefresh={loadExplore} tintColor={theme.colors.primary}/>} keyboardShouldPersistTaps="handled">
    <Text style={{color:theme.colors.text,fontSize:28,fontWeight:"900",textAlign:"right"}}>اكتشف أنتر</Text>
    <Text style={{color:theme.colors.muted,textAlign:"right",marginTop:5,marginBottom:16}}>أشخاص ومحتوى ومساحات جديدة.</Text>

    <View style={{flexDirection:"row-reverse",gap:8,marginBottom:18}}>
      <TextInput value={query} onChangeText={setQuery} onSubmitEditing={search} returnKeyType="search" placeholder="ابحث عن أشخاص أو منشورات أو #وسم" placeholderTextColor={theme.colors.muted} textAlign="right" style={{flex:1,color:theme.colors.text,backgroundColor:theme.colors.surface,borderColor:theme.colors.border,borderWidth:1,borderRadius:13,padding:13}}/>
      <Pressable onPress={search} style={{backgroundColor:theme.colors.primary,borderRadius:13,paddingHorizontal:17,justifyContent:"center"}}><Text style={{color:theme.colors.background,fontWeight:"900"}}>بحث</Text></Pressable>
    </View>

    {!isSearch?<View style={{marginBottom:22}}>
      <Text style={{color:theme.colors.text,textAlign:"right",fontWeight:"900",fontSize:17,marginBottom:10}}>مساحات أنتر</Text>
      <View style={{flexDirection:"row-reverse",flexWrap:"wrap",gap:9}}>
        {shortcuts.map(item=><Pressable key={item.path} onPress={()=>router.push(item.path as never)} style={{width:"31%",minHeight:84,borderRadius:15,backgroundColor:theme.colors.surface,borderWidth:1,borderColor:theme.colors.border,padding:11,justifyContent:"space-between"}}>
          <Text style={{color:item.color,fontSize:22,fontWeight:"900"}}>{item.icon}</Text>
          <Text style={{color:theme.colors.text,fontWeight:"800",textAlign:"right"}}>{item.label}</Text>
        </Pressable>)}
      </View>
    </View>:<Pressable onPress={loadExplore} style={{alignSelf:"flex-end",paddingVertical:8,marginBottom:12}}><Text style={{color:theme.colors.primary,fontWeight:"800"}}>العودة إلى الاستكشاف</Text></Pressable>}

    {!!error?<Text style={{color:theme.colors.danger,textAlign:"right",marginBottom:12}}>{error}</Text>:null}
    {loading||searching?<ActivityIndicator color={theme.colors.primary} style={{marginVertical:14}}/>:null}

    {!isSearch&&trendingHashtags.length>0?<View style={{marginBottom:20}}>
      <Text style={{color:theme.colors.text,textAlign:"right",fontSize:18,fontWeight:"900",marginBottom:10}}>🔥 التريندات والوسوم الصاعدة</Text>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{flexDirection:"row-reverse",gap:8}}>
        {trendingHashtags.map(item=><Pressable key={item.tag} onPress={()=>{setQuery("#"+item.tag);void (async()=>{setSearching(true);setIsSearch(true);try{const result=await apiRequest<{posts:PostCardData[]}>("/hashtags/"+encodeURIComponent(item.tag));setUsers([]);setReels([]);setPosts(result.posts||[]);}catch(e){setError(e instanceof Error?e.message:"تعذر تحميل الوسم.");}finally{setSearching(false);}})();}} style={{backgroundColor:theme.colors.primarySoft,borderRadius:18,paddingHorizontal:13,paddingVertical:9}}>
          <Text style={{color:theme.colors.primary,fontWeight:"900"}}>{"#"+item.tag+" · "+item.postCount}</Text>
        </Pressable>)}
      </ScrollView>
    </View>:null}

    {users.length>0?<View style={{marginBottom:18}}>
      <Text style={{color:theme.colors.text,textAlign:"right",fontSize:18,fontWeight:"900",marginBottom:11}}>اقتراحات المتابعة · أشخاص قد يهمونك</Text>
      {users.map(item=><UserRow key={item.id} item={item}/>)}
    </View>:null}

    {reels.length>0?<View style={{marginBottom:20}}>
      <View style={{flexDirection:"row-reverse",justifyContent:"space-between",alignItems:"center",marginBottom:10}}>
        <Text style={{color:theme.colors.text,fontSize:18,fontWeight:"900"}}>ريلز تستحق المشاهدة</Text>
        <Pressable onPress={()=>router.push("/reels")}><Text style={{color:theme.colors.primary,fontWeight:"800"}}>عرض الكل</Text></Pressable>
      </View>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{flexDirection:"row-reverse",gap:10}}>
        {reels.slice(0,8).map(reel=><Pressable key={reel.id} onPress={()=>router.push({pathname:"/reels",params:{videoId:String(reel.id)}})} style={{width:132}}>
          <View style={{height:174,borderRadius:14,overflow:"hidden",backgroundColor:theme.colors.surfaceRaised,alignItems:"center",justifyContent:"center"}}>
            {reel.thumbnailUrl?<Image source={{uri:mediaUrl(reel.thumbnailUrl)}} style={{width:"100%",height:"100%"}} resizeMode="cover"/>:<Text style={{color:theme.colors.primary,fontSize:32}}>▶</Text>}
            <View style={{position:"absolute",bottom:7,right:7,backgroundColor:"#0009",paddingHorizontal:7,paddingVertical:3,borderRadius:8}}><Text style={{color:"#fff",fontSize:10}}>▶ {reel.viewCount||0}</Text></View>
          </View>
          <Text numberOfLines={2} style={{color:theme.colors.text,textAlign:"right",fontWeight:"800",marginTop:6}}>{reel.title||reel.description||"ريل على أنتر"}</Text>
          <Text style={{color:theme.colors.muted,textAlign:"right",fontSize:11}}>{"@"+reel.author?.username}</Text>
        </Pressable>)}
      </ScrollView>
    </View>:null}

    {posts.length>0?<View>
      <Text style={{color:theme.colors.text,textAlign:"right",fontSize:18,fontWeight:"900",marginBottom:11}}>{isSearch?"نتائج المنشورات":"مقترح لك · منشورات رائجة"}</Text>
      {posts.map(post=><PostCard key={post.id} post={post}
        onAuthorPress={()=>router.push({pathname:"/user/[username]",params:{username:post.author.username}})}
        onPostPress={()=>router.push({pathname:"/post/[id]",params:{id:String(post.id)}})}
        onLike={()=>void toggleLike(post)}
        onComments={()=>router.push({pathname:"/post/[id]",params:{id:String(post.id)}})}
        onShare={()=>void sharePost(post)}
        onMorePress={()=>router.push({pathname:"/post/[id]",params:{id:String(post.id),menu:"1"}})}/>)}
    </View>:null}

    {!loading&&!searching&&!users.length&&!posts.length&&!reels.length?<View style={{padding:22,backgroundColor:theme.colors.surface,borderRadius:16,borderWidth:1,borderColor:theme.colors.border}}><Text style={{color:theme.colors.muted,textAlign:"center"}}>{isSearch?"لا توجد نتائج مطابقة.":"لا يوجد محتوى للاستكشاف الآن."}</Text></View>:null}
  </ScrollView>;
}
