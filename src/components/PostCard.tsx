import { ReactNode, useState } from "react";
import { Image, Modal, Pressable, View } from "react-native";
import { AppText as Text } from "@/src/components/AppText";
import { API_ORIGIN } from "@/src/lib/config";
import { theme } from "@/src/theme";

export type PostPerson = { id: number; username: string; name: string; avatar?: string; isVerified?: boolean; isEarlyMember?: boolean; isFounder?: boolean };
export type PostCardData = { id: number; publicId?: string; content: string; createdAt: string; author: PostPerson; likeCount: number; commentCount: number; liked: boolean; imageUrl?: string };

function Avatar({ person, size = 44 }: { person: PostPerson; size?: number }) {
  const uri = person.avatar ? (person.avatar.startsWith("http") ? person.avatar : API_ORIGIN + person.avatar) : "";
  return <View style={{ width: size, height: size, borderRadius: size / 2, overflow: "hidden", backgroundColor: theme.colors.primarySoft, borderWidth: 1, borderColor: theme.colors.border, alignItems: "center", justifyContent: "center" }}>
    {uri ? <Image source={{ uri }} style={{ width: size, height: size }} /> : <Text style={{ color: theme.colors.primary, fontWeight: "900", fontSize: size * 0.42 }}>{(person.name || person.username || "أ").slice(0, 1)}</Text>}
  </View>;
}
function Badges({ person }: { person: PostPerson }) {
  const size = 15;
  if (!person.isVerified && !person.isEarlyMember && !person.isFounder) return null;
  return <View style={{ flexDirection: "row", alignItems: "center", gap: 4, marginRight: 5 }}>
    {person.isVerified ? <View accessibilityLabel="حساب موثّق" style={{ width: size, height: size, borderRadius: 8, backgroundColor: "#168BFF", alignItems: "center", justifyContent: "center" }}><Text style={{ color: "#FFFFFF", fontSize: 10, lineHeight: size, fontWeight: "900" }}>✓</Text></View> : null}
    {person.isEarlyMember ? <View accessibilityLabel="عضو مبكر" style={{ width: size, height: size, borderRadius: 4, backgroundColor: "#E5A923", alignItems: "center", justifyContent: "center" }}><Text style={{ color: "#172033", fontSize: 10, lineHeight: size, fontWeight: "900" }}>★</Text></View> : null}
    {person.isFounder ? <View accessibilityLabel="مؤسس أنتر" style={{ width: size + 1, height: size + 1, borderRadius: 5, backgroundColor: "#7C3AED", borderWidth: 1, borderColor: "#C4B5FD", alignItems: "center", justifyContent: "center" }}><Text style={{ color: "#FFFFFF", fontSize: 10, lineHeight: size, fontWeight: "900" }}>♛</Text></View> : null}
  </View>;
}
export function PostCard({ post, onAuthorPress, onPostPress, onLike, onComments, onShare, onFollow, following, followBusy, onMorePress, children }: {
  post: PostCardData; onAuthorPress: () => void; onPostPress?: () => void; onLike: () => void; onComments: () => void; onShare?: () => void; onFollow?: () => void; following?: boolean; followBusy?: boolean; onMorePress?: () => void; children?: ReactNode;
}) {
  const [imageViewerVisible, setImageViewerVisible] = useState(false);
  const imageUri = post.imageUrl ? (post.imageUrl.startsWith("http") ? post.imageUrl : API_ORIGIN + post.imageUrl) : "";
  return <View style={{ backgroundColor: theme.colors.surface, borderWidth: 1, borderColor: theme.colors.border, borderRadius: 18, padding: 14, marginBottom: 12 }}>
    <View style={{ flexDirection: "row-reverse", alignItems: "center", gap: 10 }}>
      <Pressable onPress={onAuthorPress}><Avatar person={post.author} /></Pressable>
      <Pressable onPress={onAuthorPress} style={{ flex: 1 }}>
        <View style={{ flexDirection: "row-reverse", alignItems: "center" }}><Text numberOfLines={1} style={{ color: theme.colors.text, textAlign: "right", fontWeight: "900", flexShrink: 1 }}>{post.author.name || post.author.username}</Text><Badges person={post.author} /></View>
        <Text style={{ color: theme.colors.muted, textAlign: "right", fontSize: 11 }}>@{post.author.username}</Text>
      </Pressable>
      {onMorePress ? <Pressable accessibilityRole="button" accessibilityLabel="خيارات المنشور" onPress={onMorePress} hitSlop={10} style={{ width: 38, height: 38, borderRadius: 19, alignItems: "center", justifyContent: "center", backgroundColor: theme.colors.surfaceRaised }}><Text style={{ color: theme.colors.text, fontSize: 25, fontWeight: "900", lineHeight: 28 }}>⋮</Text></Pressable> : null}
    </View>
    <Pressable disabled={!onPostPress} onPress={onPostPress}>
      {!!post.content ? <Text style={{ color: theme.colors.text, textAlign: "right", fontSize: 15, lineHeight: 25, marginTop: 13 }}>{post.content}</Text> : null}
      {imageUri ? <Pressable accessibilityRole="imagebutton" accessibilityLabel="عرض الصورة بالحجم الكامل" onPress={()=>setImageViewerVisible(true)}><Image source={{ uri: imageUri }} resizeMode="cover" style={{ width: "100%", height: 220, borderRadius: 14, marginTop: 12, backgroundColor: theme.colors.surfaceRaised }} /><View pointerEvents="none" style={{position:"absolute",right:10,bottom:10,backgroundColor:"rgba(0,0,0,0.55)",borderRadius:18,paddingHorizontal:9,paddingVertical:5}}><Text style={{color:"#FFFFFF",fontSize:11,fontWeight:"800"}}>⤢ عرض الصورة</Text></View></Pressable> : null}
    </Pressable>
    {onFollow ? <Pressable disabled={!!followBusy} onPress={onFollow} style={{ alignSelf: "flex-end", marginTop: 9, borderRadius: 10, paddingHorizontal: 14, paddingVertical: 7, backgroundColor: following ? theme.colors.surfaceRaised : theme.colors.primary, opacity: followBusy ? 0.55 : 1 }}><Text style={{ color: following ? theme.colors.text : theme.colors.background, fontWeight: "900", fontSize: 12 }}>{followBusy ? "..." : following ? "تتابعه" : "＋ متابعة"}</Text></Pressable> : null}
    <View style={{ height: 1, backgroundColor: theme.colors.border, marginVertical: 12 }} />
    <View style={{ flexDirection: "row-reverse", alignItems: "center", gap: 22 }}>
      <Pressable onPress={onLike}><Text style={{ color: post.liked ? theme.colors.primary : theme.colors.muted, fontWeight: "800" }}>{post.liked ? "♥" : "♡"} {post.likeCount}</Text></Pressable>
      <Pressable onPress={onComments}><Text style={{ color: theme.colors.primary, fontWeight: "800" }}>التعليقات {post.commentCount}</Text></Pressable>
      {onShare ? <Pressable onPress={onShare}><Text style={{ color: theme.colors.primary, fontWeight: "800" }}>↗ مشاركة الرابط</Text></Pressable> : null}
    </View>
    {children}
    <Modal visible={imageViewerVisible} transparent animationType="fade" onRequestClose={()=>setImageViewerVisible(false)} statusBarTranslucent>
      <View style={{flex:1,backgroundColor:"rgba(0,0,0,0.96)",justifyContent:"center",alignItems:"center"}}>
        <Pressable accessibilityRole="button" accessibilityLabel="إغلاق عرض الصورة" onPress={()=>setImageViewerVisible(false)} style={{position:"absolute",top:42,right:18,zIndex:2,width:44,height:44,borderRadius:22,backgroundColor:"rgba(255,255,255,0.16)",alignItems:"center",justifyContent:"center"}}><Text style={{color:"#FFFFFF",fontSize:27,fontWeight:"700"}}>×</Text></Pressable>
        <Pressable onPress={()=>{}} style={{width:"100%",height:"82%",justifyContent:"center"}}><Image source={{uri:imageUri}} resizeMode="contain" style={{width:"100%",height:"100%"}} /></Pressable>
        <Text style={{position:"absolute",bottom:32,color:"#FFFFFF",fontSize:12}}>اضغط × للعودة إلى المنشور</Text>
      </View>
    </Modal>
  </View>;
}
