import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Alert, Image, Pressable, ScrollView, TextInput, View } from "react-native";
import { AppText as Text } from "@/src/components/AppText";
import { router, useLocalSearchParams } from "expo-router";
import { apiRequest, AnterUser } from "@/src/lib/api";
import { API_ORIGIN } from "@/src/lib/config";
import { theme } from "@/src/theme";
import { PostCard } from "@/src/components/PostCard";

type Profile = AnterUser & { isFollowing: boolean; isFollowedBy: boolean; isBlocked: boolean; isSelf: boolean; isPrivate?: boolean; hideFollowers?: boolean; followerCount?:number; followingCount?:number; isVerified?:boolean; isFounder?:boolean; isEarlyMember?:boolean };
type Person = { id: number; username: string; name: string; avatar?: string; isVerified?: boolean; isEarlyMember?: boolean; isFounder?: boolean };
type Post = { id: number; publicId?: string; content: string; createdAt: string; author: Person; likeCount: number; commentCount: number; liked: boolean; imageUrl?: string };
type Comment = { id: number; content: string; author: Person; createdAt: string };
type UserTab = "posts" | "videos" | "followers" | "following";
type UserVideo = { id:number; title:string; description:string; thumbnailUrl?:string; viewCount:number; likeCount:number; publicId:string };

function Avatar({ person, size = 42 }: { person: Person; size?: number }) {
  const uri = person.avatar ? (person.avatar.startsWith("http") ? person.avatar : API_ORIGIN + person.avatar) : "";
  return <View style={{ width: size, height: size, borderRadius: size / 2, overflow: "hidden", backgroundColor: theme.colors.primarySoft, borderWidth: 1, borderColor: theme.colors.border, alignItems: "center", justifyContent: "center" }}>
    {uri ? <Image source={{ uri }} style={{ width: size, height: size }} /> : <Text style={{ color: theme.colors.primary, fontWeight: "900", fontSize: size * 0.42 }}>{(person.name || person.username || "أ").slice(0, 1)}</Text>}
  </View>;
}

export default function UserProfileScreen() {
  const { username: raw } = useLocalSearchParams<{ username: string }>();
  const username = String(raw || "");
  const [user, setUser] = useState<Profile | null>(null);
  const [posts, setPosts] = useState<Post[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [commenting, setCommenting] = useState<number | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [commentDraft, setCommentDraft] = useState("");
  const [activeTab, setActiveTab] = useState<UserTab>("posts");
  const [videos, setVideos] = useState<UserVideo[]>([]);
  const [people, setPeople] = useState<Person[]>([]);
  const [tabLoading, setTabLoading] = useState(false);
  const [wallDraft,setWallDraft]=useState("");
  const [wallPosting,setWallPosting]=useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const result = await apiRequest<{ user: Profile; posts: Post[] }>("/users/" + encodeURIComponent(username));
      setUser(result.user);
      setPosts(result.posts || []);
      setError("");
    } catch (e) {
      setError(e instanceof Error ? e.message : "تعذر تحميل الملف الشخصي.");
    } finally {
      setLoading(false);
    }
  }, [username]);

  useEffect(() => { void load(); }, [load]);

  async function selectTab(tab: UserTab) {
    setActiveTab(tab);
    setTabLoading(true);
    try {
      if (tab === "videos") {
        const r = await apiRequest<{videos:UserVideo[]}>("/users/" + encodeURIComponent(username) + "/videos");
        setVideos(r.videos || []);
      } else if (tab === "followers" || tab === "following") {
        const r = await apiRequest<{users:Person[]}>("/users/" + encodeURIComponent(username) + "/" + tab);
        setPeople(r.users || []);
      }
    } catch (e) {
      Alert.alert("الملف الشخصي", e instanceof Error ? e.message : "تعذر تحميل هذا القسم.");
    } finally { setTabLoading(false); }
  }

  async function postToWall() {
    if (!wallDraft.trim() || wallPosting) return;
    setWallPosting(true);
    try {
      await apiRequest("/users/" + encodeURIComponent(username) + "/wall", { method: "POST", body: JSON.stringify({ content: wallDraft.trim() }) });
      setWallDraft("");
      await load();
      setActiveTab("posts");
      Alert.alert("أنتر", "تم نشر رسالتك على الحائط.");
    } catch (e) { Alert.alert("حائط المستخدم", e instanceof Error ? e.message : "تعذر النشر على الحائط."); }
    finally { setWallPosting(false); }
  }

  async function follow() {
    if (!user || busy) return;
    setBusy(true);
    try {
      const result = await apiRequest<{ isFollowing: boolean }>("/users/" + encodeURIComponent(username) + "/follow", { method: user.isFollowing ? "DELETE" : "POST" });
      setUser({ ...user, isFollowing: result.isFollowing, followerCount: Math.max(0, (user.followerCount || 0) + (result.isFollowing ? 1 : -1)) });
    } catch (e) {
      Alert.alert("المتابعة", e instanceof Error ? e.message : "تعذر تحديث المتابعة.");
    } finally { setBusy(false); }
  }

  async function block() {
    if (!user || busy) return;
    setBusy(true);
    try {
      await apiRequest("/users/" + encodeURIComponent(username) + "/block", { method: user.isBlocked ? "DELETE" : "POST" });
      setUser({ ...user, isBlocked: !user.isBlocked });
      if (!user.isBlocked) setPosts([]);
      else await load();
    } catch (e) {
      Alert.alert("الحظر", e instanceof Error ? e.message : "تعذر تحديث الحظر.");
    } finally { setBusy(false); }
  }

  async function report() {
    try {
      await apiRequest("/users/" + encodeURIComponent(username) + "/report", { method: "POST", body: JSON.stringify({ reason: "other", details: "بلاغ من تطبيق ANTER Android" }) });
      Alert.alert("الإبلاغ", "تم إرسال البلاغ إلى إدارة ANTER.");
    } catch (e) { Alert.alert("الإبلاغ", e instanceof Error ? e.message : "تعذر إرسال البلاغ."); }
  }

  async function toggleLike(post: Post) {
    try {
      const result = await apiRequest<{ liked: boolean; likeCount: number }>("/posts/" + post.id + "/like", { method: "POST", body: JSON.stringify({ reaction: "like" }) });
      setPosts(old => old.map(item => item.id === post.id ? { ...item, liked: result.liked, likeCount: result.likeCount } : item));
    } catch (e) { Alert.alert("التفاعل", e instanceof Error ? e.message : "تعذر تسجيل الإعجاب."); }
  }

  async function openComments(post: Post) {
    setCommenting(post.id);
    setCommentDraft("");
    try {
      const result = await apiRequest<{ comments: Comment[] }>("/posts/" + post.id + "/comments");
      setComments(result.comments || []);
    } catch (e) { Alert.alert("التعليقات", e instanceof Error ? e.message : "تعذر تحميل التعليقات."); }
  }

  async function sendComment() {
    if (commenting === null || !commentDraft.trim()) return;
    try {
      const result = await apiRequest<{ comments: Comment[]; commentCount: number }>("/posts/" + commenting + "/comments", { method: "POST", body: JSON.stringify({ content: commentDraft.trim() }) });
      setComments(result.comments || []);
      setCommentDraft("");
      setPosts(old => old.map(item => item.id === commenting ? { ...item, commentCount: result.commentCount } : item));
    } catch (e) { Alert.alert("التعليق", e instanceof Error ? e.message : "تعذر إرسال التعليق."); }
  }

  const avatarUri = user?.avatar ? (user.avatar.startsWith("http") ? user.avatar : API_ORIGIN + user.avatar) : "";

  return <ScrollView style={{ flex: 1, backgroundColor: theme.colors.background }} contentContainerStyle={{ padding: 20, paddingTop: 54, paddingBottom: 40 }}>
    <Pressable onPress={() => router.back()}><Text style={{ color: theme.colors.primary, textAlign: "right", marginBottom: 18 }}>رجوع</Text></Pressable>
    {loading && !user ? <ActivityIndicator color={theme.colors.primary} /> : null}
    {!!error ? <Text style={{ color: theme.colors.danger, textAlign: "right", marginBottom: 14 }}>{error}</Text> : null}
    {user ? <>
      <View style={{ alignItems: "center", paddingBottom: 22 }}>
        <View style={{ width: 104, height: 104, borderRadius: 52, overflow: "hidden", backgroundColor: theme.colors.primarySoft, borderWidth: 2, borderColor: theme.colors.primary, alignItems: "center", justifyContent: "center" }}>
          {avatarUri ? <Image source={{ uri: avatarUri }} style={{ width: 104, height: 104 }} /> : <Text style={{ color: theme.colors.primary, fontSize: 36, fontWeight: "900" }}>{(user.name || user.username).slice(0, 1)}</Text>}
        </View>
        <Text style={{ color: theme.colors.text, fontSize: 24, fontWeight: "900", marginTop: 14 }}>{user.name}</Text>
        <Text style={{ color: theme.colors.primary, marginTop: 4 }}>@{user.username}</Text>
        <View style={{flexDirection:"row-reverse",gap:7,marginTop:8,flexWrap:"wrap",justifyContent:"center"}}>
          {user.isVerified?<Text style={{color:"#168BFF",backgroundColor:"#E8F3FF",paddingHorizontal:8,paddingVertical:3,borderRadius:7,fontSize:10,fontWeight:"900"}}>✓ موثّق</Text>:null}
          {user.isEarlyMember?<Text style={{color:"#8A5B00",backgroundColor:"#FFF2C8",paddingHorizontal:8,paddingVertical:3,borderRadius:7,fontSize:10,fontWeight:"900"}}>★ عضو مبكر</Text>:null}
          {user.isFounder?<Text style={{color:"#6D28D9",backgroundColor:"#F0E9FF",paddingHorizontal:8,paddingVertical:3,borderRadius:7,fontSize:10,fontWeight:"900"}}>♛ مؤسس أنتر</Text>:null}
        </View>
        <View style={{flexDirection:"row-reverse",gap:22,marginTop:12}}><Text style={{color:theme.colors.text,fontWeight:"900"}}>{user.followerCount||0} متابع</Text><Text style={{color:theme.colors.text,fontWeight:"900"}}>{user.followingCount||0} يتابع</Text></View>
        {!!user.bio ? <Text style={{ color: theme.colors.muted, textAlign: "center", lineHeight: 23, marginTop: 14 }}>{user.bio}</Text> : null}
        <View style={{ flexDirection: "row", gap: 10, marginTop: 20 }}>
          {!user.isSelf ? <Pressable disabled={busy} onPress={follow} style={{ backgroundColor: theme.colors.primary, borderRadius: 12, paddingHorizontal: 24, paddingVertical: 12, opacity: busy ? 0.6 : 1 }}><Text style={{ color: theme.colors.background, fontWeight: "900" }}>{user.isFollowing ? "إلغاء المتابعة" : "متابعة"}</Text></Pressable> : null}
          {!user.isSelf ? <Pressable onPress={()=>router.push({pathname:"/chat/[username]",params:{username:user.username}})} style={{backgroundColor:theme.colors.primarySoft,borderRadius:12,paddingHorizontal:16,paddingVertical:12}}><Text style={{color:theme.colors.primary,fontWeight:"900"}}>مراسلة</Text></Pressable> : null}
          {!user.isSelf ? <Pressable disabled={busy} onPress={block} style={{ backgroundColor: theme.colors.surfaceRaised, borderRadius: 12, paddingHorizontal: 18, paddingVertical: 12 }}><Text style={{ color: theme.colors.text, fontWeight: "800" }}>{user.isBlocked ? "إلغاء الحظر" : "حظر"}</Text></Pressable> : null}
        </View>
        {!user.isSelf ? <Pressable onPress={report} style={{ padding: 12 }}><Text style={{ color: theme.colors.danger }}>الإبلاغ عن هذا الحساب</Text></Pressable> : null}
      </View>

      {!user.isSelf && !user.isBlocked ? <View style={{backgroundColor:theme.colors.surface,borderWidth:1,borderColor:theme.colors.border,borderRadius:15,padding:12,marginBottom:16}}>
        <Text style={{color:theme.colors.text,textAlign:"right",fontWeight:"900",marginBottom:8}}>اكتب على حائط {user.name}</Text>
        <TextInput value={wallDraft} onChangeText={setWallDraft} multiline maxLength={3000} placeholder="اكتب رسالة على الحائط..." placeholderTextColor={theme.colors.muted} textAlign="right" style={{color:theme.colors.text,minHeight:65,textAlignVertical:"top",backgroundColor:theme.colors.background,borderRadius:10,padding:10}}/>
        <Pressable onPress={postToWall} disabled={!wallDraft.trim()||wallPosting} style={{backgroundColor:theme.colors.primary,padding:11,borderRadius:10,alignItems:"center",marginTop:8,opacity:!wallDraft.trim()||wallPosting?0.5:1}}><Text style={{color:theme.colors.background,fontWeight:"900"}}>{wallPosting?"جارٍ النشر...":"نشر على الحائط"}</Text></Pressable>
      </View> : null}
      <View style={{ flexDirection: "row-reverse", flexWrap: "wrap", gap: 7, marginBottom: 16 }}>
        {(["posts","videos",...(user.hideFollowers && !user.isSelf ? [] : ["followers","following"])] as UserTab[]).map(tab => {
          const labels:Record<UserTab,string>={posts:"المنشورات",videos:"الفيديوهات",followers:"المتابعون",following:"يتابعهم"};
          return <Pressable key={tab} onPress={()=>void selectTab(tab)} style={{paddingHorizontal:13,paddingVertical:9,borderRadius:20,backgroundColor:activeTab===tab?theme.colors.primary:theme.colors.surface,borderWidth:1,borderColor:theme.colors.border}}>
            <Text style={{color:activeTab===tab?theme.colors.background:theme.colors.text,fontWeight:"900",fontSize:12}}>{labels[tab]}</Text>
          </Pressable>;
        })}
      </View>
      {tabLoading?<ActivityIndicator color={theme.colors.primary} style={{marginVertical:16}}/>:null}
      {activeTab==="posts"?<View style={{marginTop:8}}>
        <Text style={{color:theme.colors.text,textAlign:"right",fontSize:20,fontWeight:"900",marginBottom:14}}>منشورات {user.name||user.username}</Text>
        {loading?<ActivityIndicator color={theme.colors.primary}/>:null}
        {!loading&&!posts.length?<View style={{padding:22,backgroundColor:theme.colors.surface,borderRadius:16,borderWidth:1,borderColor:theme.colors.border}}><Text style={{color:theme.colors.muted,textAlign:"center"}}>لا توجد منشورات ظاهرة في هذا الملف الشخصي حتى الآن.</Text></View>:null}
        {posts.map(post=><PostCard key={post.id} post={post}
          onAuthorPress={()=>router.push({pathname:"/user/[username]",params:{username:post.author.username}})}
          onPostPress={()=>router.push({pathname:"/post/[id]",params:{id:String(post.id)}})}
          onLike={()=>void toggleLike(post)}
          onComments={()=>void openComments(post)}>
          {commenting===post.id?<View style={{marginTop:12}}>
            {comments.map(comment=><View key={comment.id} style={{paddingVertical:7,borderBottomWidth:1,borderBottomColor:theme.colors.border}}>
              <Text style={{color:theme.colors.primary,textAlign:"right",fontWeight:"800"}}>{comment.author.name}</Text>
              <Text style={{color:theme.colors.text,textAlign:"right",marginTop:3}}>{comment.content}</Text>
            </View>)}
            <TextInput value={commentDraft} onChangeText={setCommentDraft} placeholder="اكتب تعليقك..." placeholderTextColor={theme.colors.muted} textAlign="right" style={{color:theme.colors.text,marginTop:10,padding:10,backgroundColor:theme.colors.background,borderRadius:10}}/>
            <View style={{flexDirection:"row-reverse",gap:14,marginTop:8}}>
              <Pressable onPress={sendComment}><Text style={{color:theme.colors.primary,fontWeight:"900"}}>إرسال</Text></Pressable>
              <Pressable onPress={()=>setCommenting(null)}><Text style={{color:theme.colors.muted}}>إغلاق</Text></Pressable>
            </View>
          </View>:null}
        </PostCard>)}
      </View>:null}
      {activeTab==="videos"?<View>
        {videos.map(video=><Pressable key={video.id} onPress={()=>router.push("/reels")} style={{backgroundColor:theme.colors.surface,borderWidth:1,borderColor:theme.colors.border,borderRadius:15,padding:12,marginBottom:10}}>
          {video.thumbnailUrl?<Image source={{uri:video.thumbnailUrl.startsWith("http")?video.thumbnailUrl:API_ORIGIN+video.thumbnailUrl}} style={{width:"100%",height:190,borderRadius:11}} resizeMode="cover"/>:null}
          <Text style={{color:theme.colors.text,textAlign:"right",fontWeight:"900",marginTop:8}}>{video.title||video.description||"فيديو"}</Text>
          <Text style={{color:theme.colors.muted,textAlign:"right",fontSize:11,marginTop:4}}>مشاهدات {video.viewCount} · إعجابات {video.likeCount}</Text>
        </Pressable>)}
        {!videos.length&&!tabLoading?<Text style={{color:theme.colors.muted,textAlign:"center",padding:22}}>لا توجد فيديوهات في هذا الحساب.</Text>:null}
      </View>:null}
      {activeTab==="followers"||activeTab==="following"?<View>
        {people.map(person=><Pressable key={person.id} onPress={()=>router.push({pathname:"/user/[username]",params:{username:person.username}})} style={{flexDirection:"row-reverse",alignItems:"center",gap:10,backgroundColor:theme.colors.surface,borderRadius:13,padding:12,marginBottom:8}}>
          <Avatar person={person}/>
          <View style={{flex:1}}><Text style={{color:theme.colors.text,textAlign:"right",fontWeight:"900"}}>{person.name}</Text><Text style={{color:theme.colors.muted,textAlign:"right",fontSize:11}}>{"@"+person.username}</Text></View>
          <Text style={{color:theme.colors.primary}}>فتح</Text>
        </Pressable>)}
        {!people.length&&!tabLoading?<Text style={{color:theme.colors.muted,textAlign:"center",padding:22}}>لا توجد حسابات لعرضها.</Text>:null}
      </View>:null}
    </> : null}
    <Pressable onPress={() => void load()} style={{ alignSelf: "center", padding: 12 }}><Text style={{ color: theme.colors.primary, fontWeight: "800" }}>تحديث الصفحة</Text></Pressable>
  </ScrollView>;
}
