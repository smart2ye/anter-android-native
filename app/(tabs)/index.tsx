import { useCallback, useState } from "react";
import { ActivityIndicator, Alert, Image, Linking, Modal, Pressable, RefreshControl, ScrollView, Share, Text, TextInput, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import { apiRequest } from "@/src/lib/api";
import { API_ORIGIN } from "@/src/lib/config";
import { theme } from "@/src/theme";

type Person = { id: number; username: string; name: string; avatar?: string; isVerified?: boolean; isEarlyMember?: boolean; isFounder?: boolean };
type Post = { id: number; publicId?: string; content: string; createdAt: string; author: Person; likeCount: number; commentCount: number; liked: boolean; imageUrl?: string };
type Story = { id: number; caption?: string; media_url?: string; viewed?: boolean; expires_at?: string };
type StoryUser = { user: Person; stories: Story[] };
type Comment = { id: number; content: string; author: Person; createdAt: string };

async function appendPickedImage(form: FormData, field: string, asset: ImagePicker.ImagePickerAsset, fallbackName: string) {
  const response = await fetch(asset.uri);
  if (!response.ok) throw new Error("تعذر قراءة الصورة المختارة من الجهاز.");
  const blob = await response.blob();
  if (!blob.size) throw new Error("ملف الصورة فارغ أو غير متاح.");
  form.append(field, blob, asset.fileName || fallbackName);
}

function UserBadges({ person, compact = false }: { person?: Person; compact?: boolean }) {
  if (!person?.isVerified && !person?.isEarlyMember && !person?.isFounder) return null;
  const size = compact ? 13 : 15;
  return <View style={{ flexDirection: "row", alignItems: "center", gap: 4, marginLeft: 5 }}>
    {person.isVerified ? <View accessibilityLabel="حساب موثّق" style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: "#168BFF", alignItems: "center", justifyContent: "center" }}><Text style={{ color: "#FFFFFF", fontSize: compact ? 9 : 10, lineHeight: size, fontWeight: "900" }}>✓</Text></View> : null}
    {person.isEarlyMember ? <View accessibilityLabel="عضو مبكر" style={{ width: size, height: size, borderRadius: 4, backgroundColor: "#E5A923", alignItems: "center", justifyContent: "center" }}><Text style={{ color: "#172033", fontSize: compact ? 9 : 10, lineHeight: size, fontWeight: "900" }}>★</Text></View> : null}
    {person.isFounder ? <View accessibilityLabel="مؤسس أنتر" style={{ width: size + 1, height: size + 1, borderRadius: 5, backgroundColor: "#7C3AED", borderWidth: 1, borderColor: "#C4B5FD", alignItems: "center", justifyContent: "center" }}><Text style={{ color: "#FFFFFF", fontSize: compact ? 9 : 10, lineHeight: size, fontWeight: "900" }}>♛</Text></View> : null}
  </View>;
}

function Avatar({ person, size = 42 }: { person?: Person; size?: number }) {
  const uri = person?.avatar ? (person.avatar.startsWith("http") ? person.avatar : API_ORIGIN + person.avatar) : "";
  return <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: theme.colors.primarySoft, borderColor: theme.colors.border, borderWidth: 1, alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
    {uri ? <Image source={{ uri }} style={{ width: size, height: size }} /> : <Text style={{ color: theme.colors.primary, fontWeight: "900" }}>{(person?.name || person?.username || "أ").slice(0, 1)}</Text>}
  </View>;
}

export default function HomeScreen() {
  const [posts, setPosts] = useState<Post[]>([]);
  const [stories, setStories] = useState<StoryUser[]>([]);
  const [draft, setDraft] = useState("");
  const [selectedImage, setSelectedImage] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [storyDraft, setStoryDraft] = useState("");
  const [selectedStoryImage, setSelectedStoryImage] = useState<ImagePicker.ImagePickerAsset | null>(null);
  const [storyPublishing, setStoryPublishing] = useState(false);
  const [commentDraft, setCommentDraft] = useState("");
  const [commenting, setCommenting] = useState<number | null>(null);
  const [comments, setComments] = useState<Comment[]>([]);
  const [activeStory, setActiveStory] = useState<{ story: Story; user: Person } | null>(null);
  const [loading, setLoading] = useState(true);
  const [publishing, setPublishing] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const [feed, storyFeed] = await Promise.all([
        apiRequest<{ posts: Post[] }>("/feed"),
        apiRequest<{ users: StoryUser[] }>("/stories"),
      ]);
      setPosts(feed.posts || []);
      setStories(storyFeed.users || []);
    } catch (e) {
      setError(e instanceof Error ? e.message : "تعذر تحميل الخلاصة.");
    } finally { setLoading(false); }
  }, []);

  useFocusEffect(useCallback(() => { void load(); }, [load]));

  async function pickPostImage() {
    try {
      const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], allowsEditing: true, quality: 0.85 });
      if (!result.canceled && result.assets?.[0]) setSelectedImage(result.assets[0]);
    } catch (e) { Alert.alert("اختيار الصورة", e instanceof Error ? e.message : "تعذر فتح معرض الصور."); }
  }

  async function publish() {
    if ((!draft.trim() && !selectedImage) || publishing) return;
    setPublishing(true);
    try {
      let result: { message: string };
      if (selectedImage) {
        const form = new FormData();
        form.append("content", draft.trim());
        await appendPickedImage(form, "image", selectedImage, "anter-post.jpg");
        result = await apiRequest<{ message: string }>("/posts", { method: "POST", body: form });
      } else {
        result = await apiRequest<{ message: string }>("/posts", { method: "POST", body: JSON.stringify({ content: draft.trim() }) });
      }
      setDraft("");
      setSelectedImage(null);
      Alert.alert("أنتر", result.message);
      await load();
    } catch (e) { Alert.alert("تعذر النشر", e instanceof Error ? e.message : "حاول مرة أخرى."); }
    finally { setPublishing(false); }
  }

  async function publishStory() {
    if ((!storyDraft.trim() && !selectedStoryImage) || storyPublishing) return;
    setStoryPublishing(true);
    try {
      if (selectedStoryImage) {
        const form = new FormData();
        form.append("caption", storyDraft.trim());
        await appendPickedImage(form, "media", selectedStoryImage, "anter-story.jpg");
        await apiRequest("/stories", { method: "POST", body: form });
      } else {
        await apiRequest("/stories", { method: "POST", body: JSON.stringify({ caption: storyDraft.trim() }) });
      }
      setStoryDraft("");
      setSelectedStoryImage(null);
      Alert.alert("أنتر", "تم نشر قصتك لمدة 24 ساعة.");
      await load();
    } catch (e) { Alert.alert("القصص", e instanceof Error ? e.message : "تعذر نشر القصة."); }
    finally { setStoryPublishing(false); }
  }

  const [following, setFollowing] = useState<Record<string, boolean>>({});
  const [followBusy, setFollowBusy] = useState<Record<string, boolean>>({});

  async function openPost(post: Post) {
    if (!post.publicId) {
      Alert.alert("فتح المنشور", "لا يتوفر رابط عام لهذا المنشور حاليًا.");
      return;
    }
    const url = `${API_ORIGIN}/p/${encodeURIComponent(post.publicId)}`;
    try { await Linking.openURL(url); }
    catch { Alert.alert("فتح المنشور", "تعذر فتح رابط المنشور."); }
  }

  async function toggleFollow(username: string) {
    if (followBusy[username]) return;
    setFollowBusy(old => ({ ...old, [username]: true }));
    try {
      const isFollowing = !!following[username];
      const result = await apiRequest<{ isFollowing: boolean }>(`/users/${encodeURIComponent(username)}/follow`, { method: isFollowing ? "DELETE" : "POST" });
      setFollowing(old => ({ ...old, [username]: result.isFollowing }));
    } catch (e) {
      Alert.alert("المتابعة", e instanceof Error ? e.message : "تعذر تحديث المتابعة.");
    } finally { setFollowBusy(old => ({ ...old, [username]: false })); }
  }

  async function sharePost(post: Post) {
    if (!post.publicId) {
      Alert.alert("مشاركة المنشور", "هذا المنشور لا يحتوي على رابط عام بعد. حدّث الخلاصة وحاول مرة أخرى.");
      return;
    }
    const url = `${API_ORIGIN}/p/${encodeURIComponent(post.publicId)}`;
    try {
      await Share.share({
        title: "منشور على ANTER",
        message: `شاهد هذا المنشور على أنتر:\n${url}`,
        url,
      });
    } catch (e) {
      Alert.alert("مشاركة المنشور", e instanceof Error ? e.message : "تعذرت مشاركة الرابط.");
    }
  }

  async function toggleLike(post: Post) {
    try {
      const result = await apiRequest<{ liked: boolean; likeCount: number }>(`/posts/${post.id}/like`, { method: "POST", body: JSON.stringify({ reaction: "like" }) });
      setPosts(old => old.map(p => p.id === post.id ? { ...p, liked: result.liked, likeCount: result.likeCount } : p));
    } catch (e) { Alert.alert("التفاعل", e instanceof Error ? e.message : "تعذر تسجيل الإعجاب."); }
  }

  async function openComments(post: Post) {
    setCommenting(post.id);
    setCommentDraft("");
    try {
      const result = await apiRequest<{ comments: Comment[] }>(`/posts/${post.id}/comments`);
      setComments(result.comments || []);
    } catch (e) { Alert.alert("التعليقات", e instanceof Error ? e.message : "تعذر تحميل التعليقات."); }
  }

  async function sendComment() {
    if (commenting === null || !commentDraft.trim()) return;
    try {
      const result = await apiRequest<{ comments: Comment[]; commentCount: number }>(`/posts/${commenting}/comments`, { method: "POST", body: JSON.stringify({ content: commentDraft.trim() }) });
      setComments(result.comments || []);
      setCommentDraft("");
      setPosts(old => old.map(p => p.id === commenting ? { ...p, commentCount: result.commentCount } : p));
    } catch (e) { Alert.alert("التعليق", e instanceof Error ? e.message : "تعذر إرسال التعليق."); }
  }

  async function openStory(item: StoryUser) {
    const story = item.stories.find(s => !s.viewed) || item.stories[0];
    if (!story) return;
    try {
      await apiRequest(`/stories/${story.id}/view`, { method: "POST" });
      setActiveStory({ story, user: item.user });
      await load();
    } catch (e) { Alert.alert("القصص", e instanceof Error ? e.message : "تعذر فتح القصة."); }
  }

  return (
    <>
    <ScrollView style={{ flex: 1, backgroundColor: theme.colors.background }} contentContainerStyle={{ paddingHorizontal: 18, paddingTop: 48, paddingBottom: 34 }} refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={theme.colors.primary} />} showsVerticalScrollIndicator={false}>
      <View style={{ flexDirection: "row-reverse", alignItems: "center", justifyContent: "space-between" }}>
        <View><Text style={{ color: theme.colors.primary, fontSize: 12, fontWeight: "900", letterSpacing: 2, textAlign: "right" }}>ANTER • SOCIAL</Text><Text style={{ color: theme.colors.text, fontSize: 27, fontWeight: "900", textAlign: "right", marginTop: 5 }}>مساحتك، بطريقتك.</Text></View>
        <View style={{ width: 48, height: 48 }}><Image source={{ uri: API_ORIGIN + "/static/img/logo.png" }} style={{ width: 48, height: 48 }} resizeMode="contain" /></View>
      </View>

      <View style={{ marginTop: 20, padding: 14, borderRadius: 18, backgroundColor: theme.colors.surface, borderWidth: 1, borderColor: theme.colors.border }}>
        <Text style={{ color: theme.colors.text, textAlign: "right", fontWeight: "900", marginBottom: 9 }}>شارك ما يدور في بالك</Text>
        <TextInput value={draft} onChangeText={setDraft} multiline maxLength={2000} placeholder="اكتب منشورًا جديدًا..." placeholderTextColor={theme.colors.muted} textAlign="right" style={{ color: theme.colors.text, minHeight: 74, textAlignVertical: "top", padding: 10, backgroundColor: theme.colors.background, borderRadius: 12 }} />
        {selectedImage ? <View style={{ marginTop: 10 }}>
          <Image source={{ uri: selectedImage.uri }} resizeMode="cover" style={{ width: "100%", height: 190, borderRadius: 12 }} />
          <Pressable onPress={() => setSelectedImage(null)} style={{ alignSelf: "flex-end", paddingVertical: 8 }}><Text style={{ color: theme.colors.danger, fontWeight: "800" }}>إزالة الصورة ×</Text></Pressable>
        </View> : null}
        <View style={{ flexDirection: "row-reverse", gap: 10, marginTop: 10 }}>
          <Pressable onPress={pickPostImage} style={{ flex: 1, borderWidth: 1, borderColor: theme.colors.border, borderRadius: 12, padding: 12, alignItems: "center" }}><Text style={{ color: theme.colors.primary, fontWeight: "900" }}>＋ إضافة صورة</Text></Pressable>
          <Pressable onPress={publish} disabled={(!draft.trim() && !selectedImage) || publishing} style={{ flex: 1, backgroundColor: theme.colors.primary, borderRadius: 12, padding: 12, alignItems: "center", opacity: (!draft.trim() && !selectedImage) || publishing ? 0.55 : 1 }}>
            {publishing ? <ActivityIndicator color={theme.colors.background} /> : <Text style={{ color: theme.colors.background, fontWeight: "900" }}>نشر المنشور</Text>}
          </Pressable>
        </View>
      </View>

      <View style={{ marginTop: 25 }}>
        <Text style={{ color: theme.colors.text, fontSize: 19, fontWeight: "900", textAlign: "right", marginBottom: 12 }}>القصص</Text>
        <View style={{ backgroundColor: theme.colors.surface, borderRadius: 14, borderWidth: 1, borderColor: theme.colors.border, padding: 12, marginBottom: 12 }}>
          <TextInput value={storyDraft} onChangeText={setStoryDraft} maxLength={200} placeholder="اكتب قصة قصيرة تختفي بعد 24 ساعة..." placeholderTextColor={theme.colors.muted} textAlign="right" style={{ color: theme.colors.text, padding: 9 }} />
          {selectedStoryImage ? <View style={{ marginBottom: 9 }}>
            <Image source={{ uri: selectedStoryImage.uri }} resizeMode="cover" style={{ width: "100%", height: 150, borderRadius: 12 }} />
            <Pressable onPress={() => setSelectedStoryImage(null)} style={{ alignSelf: "flex-end", paddingVertical: 6 }}><Text style={{ color: theme.colors.danger, fontWeight: "800" }}>إزالة الصورة ×</Text></Pressable>
          </View> : null}
          <View style={{ flexDirection: "row-reverse", gap: 8 }}>
            <Pressable onPress={async () => {
              try {
                const result = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], allowsEditing: true, quality: 0.85 });
                if (!result.canceled && result.assets?.[0]) setSelectedStoryImage(result.assets[0]);
              } catch (e) { Alert.alert("اختيار صورة القصة", e instanceof Error ? e.message : "تعذر فتح المعرض."); }
            }} style={{ flex: 1, borderWidth: 1, borderColor: theme.colors.border, borderRadius: 10, padding: 10, alignItems: "center" }}><Text style={{ color: theme.colors.primary, fontWeight: "900" }}>＋ صورة للقصة</Text></Pressable>
            <Pressable onPress={publishStory} disabled={(!storyDraft.trim() && !selectedStoryImage) || storyPublishing} style={{ flex: 1, backgroundColor: theme.colors.primarySoft, borderRadius: 10, padding: 10, alignItems: "center", opacity: (!storyDraft.trim() && !selectedStoryImage) || storyPublishing ? 0.5 : 1 }}>
              {storyPublishing ? <ActivityIndicator color={theme.colors.primary} /> : <Text style={{ color: theme.colors.primary, fontWeight: "900" }}>نشر القصة</Text>}
            </Pressable>
          </View>
        </View>
        {stories.length ? <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 12, flexDirection: "row-reverse" }}>
          {stories.map(item => <Pressable key={item.user.id} onPress={() => openStory(item)} style={{ width: 82, alignItems: "center" }}>
            <View style={{ padding: 3, borderRadius: 40, borderWidth: 2, borderColor: item.stories.some(s => !s.viewed) ? theme.colors.primary : theme.colors.border }}><Avatar person={item.user} size={58} /></View>
            <View style={{ flexDirection: "row-reverse", alignItems: "center", marginTop: 6 }}><Text numberOfLines={1} style={{ color: theme.colors.text, fontSize: 11 }}>{item.user.name || item.user.username}</Text><UserBadges person={item.user} compact /></View>
            <Text style={{ color: theme.colors.muted, fontSize: 10 }}>{item.stories.length} قصة</Text>
          </Pressable>)}
        </ScrollView> : <Text style={{ color: theme.colors.muted, textAlign: "right", backgroundColor: theme.colors.surface, padding: 16, borderRadius: 14 }}>لا توجد قصص نشطة من حسابات تتابعها حاليًا.</Text>}
      </View>

      <View style={{ marginTop: 27 }}>
        <Text style={{ color: theme.colors.text, fontSize: 19, fontWeight: "900", textAlign: "right", marginBottom: 12 }}>آخر المنشورات</Text>
        {!!error && <Text style={{ color: theme.colors.danger, textAlign: "right", marginBottom: 10 }}>{error}</Text>}
        {loading && !posts.length ? <ActivityIndicator color={theme.colors.primary} /> : null}
        {!loading && !posts.length ? <View style={{ backgroundColor: theme.colors.surface, borderRadius: 18, borderWidth: 1, borderColor: theme.colors.border, padding: 22 }}><Text style={{ color: theme.colors.text, textAlign: "center", fontWeight: "900", fontSize: 17 }}>ابدأ الحكاية الأولى</Text><Text style={{ color: theme.colors.muted, textAlign: "center", marginTop: 8, lineHeight: 22 }}>لا توجد منشورات من الحسابات التي تتابعها بعد. يمكنك نشر أول منشور من الأعلى.</Text></View> : null}
        {posts.map(post => <View key={post.id} style={{ backgroundColor: theme.colors.surface, borderWidth: 1, borderColor: theme.colors.border, borderRadius: 18, padding: 14, marginBottom: 12 }}>
          <View style={{ flexDirection: "row-reverse", alignItems: "center", gap: 10 }}>
            <Pressable onPress={() => router.push({ pathname: "/user/[username]", params: { username: post.author.username } })}><Avatar person={post.author} size={42} /></Pressable>
            <Pressable onPress={() => router.push({ pathname: "/user/[username]", params: { username: post.author.username } })} style={{ flex: 1 }}><View style={{ flexDirection: "row-reverse", alignItems: "center" }}><Text style={{ color: theme.colors.text, textAlign: "right", fontWeight: "900" }}>{post.author.name}</Text><UserBadges person={post.author} /></View><Text style={{ color: theme.colors.muted, textAlign: "right", fontSize: 11 }}>@{post.author.username}</Text></Pressable>
          </View>
          <Pressable onPress={() => openPost(post)}>
            <Text style={{ color: theme.colors.text, textAlign: "right", fontSize: 15, lineHeight: 25, marginTop: 13 }}>{post.content}</Text>
            {post.imageUrl ? <Image source={{ uri: post.imageUrl.startsWith("http") ? post.imageUrl : API_ORIGIN + post.imageUrl }} resizeMode="cover" style={{ width: "100%", height: 220, borderRadius: 14, marginTop: 12, backgroundColor: theme.colors.surfaceRaised }} /> : null}
          </Pressable>
          {post.author.username ? <Pressable disabled={!!followBusy[post.author.username]} onPress={() => toggleFollow(post.author.username)} style={{ alignSelf: "flex-end", marginTop: 9, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 7, backgroundColor: following[post.author.username] ? theme.colors.surfaceRaised : theme.colors.primary, opacity: followBusy[post.author.username] ? 0.55 : 1 }}>
            <Text style={{ color: following[post.author.username] ? theme.colors.text : theme.colors.background, fontWeight: "900", fontSize: 12 }}>{followBusy[post.author.username] ? "..." : following[post.author.username] ? "تتابعه" : "＋ متابعة"}</Text>
          </Pressable> : null}
          <View style={{ height: 1, backgroundColor: theme.colors.border, marginVertical: 12 }} />
          <View style={{ flexDirection: "row-reverse", gap: 22 }}>
            <Pressable onPress={() => toggleLike(post)}><Text style={{ color: post.liked ? theme.colors.primary : theme.colors.muted, fontWeight: "800" }}>{post.liked ? "♥" : "♡"} {post.likeCount}</Text></Pressable>
            <Pressable onPress={() => openComments(post)}><Text style={{ color: theme.colors.primary, fontWeight: "800" }}>التعليقات {post.commentCount}</Text></Pressable>
            <Pressable onPress={() => sharePost(post)}><Text style={{ color: theme.colors.primary, fontWeight: "800" }}>↗ مشاركة الرابط</Text></Pressable>
          </View>
          {commenting === post.id ? <View style={{ marginTop: 12 }}>
            {comments.map(c => <View key={c.id} style={{ paddingVertical: 7, borderBottomWidth: 1, borderBottomColor: theme.colors.border }}><View style={{ flexDirection: "row-reverse", alignItems: "center" }}><Text style={{ color: theme.colors.primary, textAlign: "right", fontWeight: "800" }}>{c.author.name}</Text><UserBadges person={c.author} compact /></View><Text style={{ color: theme.colors.text, textAlign: "right", marginTop: 3 }}>{c.content}</Text></View>)}
            <TextInput value={commentDraft} onChangeText={setCommentDraft} placeholder="اكتب تعليقك..." placeholderTextColor={theme.colors.muted} textAlign="right" style={{ color: theme.colors.text, marginTop: 10, padding: 10, backgroundColor: theme.colors.background, borderRadius: 10 }} />
            <View style={{ flexDirection: "row-reverse", gap: 12, marginTop: 8 }}><Pressable onPress={sendComment}><Text style={{ color: theme.colors.primary, fontWeight: "900" }}>إرسال</Text></Pressable><Pressable onPress={() => setCommenting(null)}><Text style={{ color: theme.colors.muted }}>إغلاق</Text></Pressable></View>
          </View> : null}
        </View>)}
      </View>
      <Text style={{ color: theme.colors.muted, fontSize: 11, textAlign: "center", marginTop: 10 }}>ANTER · أكثر من مجرد شبكة اجتماعية</Text>
    </ScrollView>
    <Modal visible={!!activeStory} transparent animationType="fade" onRequestClose={() => setActiveStory(null)}>
      <View style={{ flex: 1, backgroundColor: "#020617", justifyContent: "center", padding: 20 }}>
        <View style={{ flexDirection: "row-reverse", alignItems: "center", marginBottom: 16 }}>
          <Avatar person={activeStory?.user} />
          <Text style={{ color: "#FFFFFF", flex: 1, textAlign: "right", marginRight: 10, fontWeight: "900" }}>{activeStory?.user.name}</Text>
          <Pressable onPress={() => setActiveStory(null)}><Text style={{ color: "#FFFFFF", fontSize: 24 }}>×</Text></Pressable>
        </View>
        {activeStory?.story.media_url ? <Image source={{ uri: activeStory.story.media_url.startsWith("http") ? activeStory.story.media_url : API_ORIGIN + activeStory.story.media_url }} resizeMode="contain" style={{ width: "100%", height: "70%", borderRadius: 18 }} /> : null}
        {!!activeStory?.story.caption && <Text style={{ color: "#FFFFFF", textAlign: "center", fontSize: 16, marginTop: 16 }}>{activeStory.story.caption}</Text>}
        <View style={{ flexDirection: "row", justifyContent: "center", gap: 22, marginTop: 18 }}>
          {["like", "love", "fire"].map(reaction => <Pressable key={reaction} onPress={async () => {
            if (!activeStory) return;
            try { await apiRequest("/stories/" + activeStory.story.id + "/react", { method: "POST", body: JSON.stringify({ reaction_type: reaction }) }); Alert.alert("أنتر", "تم تسجيل تفاعلك."); }
            catch (e) { Alert.alert("التفاعل", e instanceof Error ? e.message : "تعذر تسجيل التفاعل."); }
          }}><Text style={{ color: theme.colors.primary, fontWeight: "900" }}>{reaction === "like" ? "👍" : reaction === "love" ? "❤️" : "🔥"}</Text></Pressable>)}
        </View>
      </View>
    </Modal>
    </>
  );
}
