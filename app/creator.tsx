import { useCallback, useState } from "react";
import { ActivityIndicator, RefreshControl, ScrollView, View } from "react-native";
import { useFocusEffect } from "expo-router";
import { apiRequest } from "@/src/lib/api";
import { theme } from "@/src/theme";
import { AppText as Text } from "@/src/components/AppText";

type Dashboard={posts:number;videos:number;likes:number;comments:number;followers:number;following:number};
export default function CreatorScreen(){
 const [data,setData]=useState<Dashboard|null>(null);const [loading,setLoading]=useState(true);const [error,setError]=useState("");
 const load=useCallback(async()=>{setLoading(true);try{setData(await apiRequest<Dashboard>("/creator/dashboard"));setError("");}catch(e){setError(e instanceof Error?e.message:"تعذر تحميل لوحة المبدع.");}finally{setLoading(false);}},[]);
 useFocusEffect(useCallback(()=>{void load();},[load]));
 const metrics:[string,keyof Dashboard][]=[["المنشورات","posts"],["الفيديوهات","videos"],["الإعجابات","likes"],["التعليقات","comments"],["المتابعون","followers"],["تتابعهم","following"]];
 return <ScrollView style={{flex:1,backgroundColor:theme.colors.background}} contentContainerStyle={{padding:18,paddingTop:50,paddingBottom:35}} refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={theme.colors.primary}/>}>
  <Text style={{color:theme.colors.text,fontSize:27,fontWeight:"900",textAlign:"right"}}>لوحة المبدع</Text>
  <Text style={{color:theme.colors.muted,textAlign:"right",marginTop:5,marginBottom:18}}>نظرة سريعة على حضورك ومحتواك.</Text>
  {loading&&!data?<ActivityIndicator color={theme.colors.primary}/>:null}
  {!!error?<Text style={{color:theme.colors.danger,textAlign:"right"}}>{error}</Text>:null}
  {data?<View style={{flexDirection:"row-reverse",flexWrap:"wrap",gap:10}}>
    {metrics.map(([label,key])=><View key={key} style={{width:"47%",backgroundColor:theme.colors.surface,borderWidth:1,borderColor:theme.colors.border,borderRadius:16,padding:16}}>
      <Text style={{color:theme.colors.primary,fontSize:28,fontWeight:"900",textAlign:"right"}}>{data[key]}</Text>
      <Text style={{color:theme.colors.muted,textAlign:"right",marginTop:5}}>{label}</Text>
    </View>)}
  </View>:null}
 </ScrollView>;
}
