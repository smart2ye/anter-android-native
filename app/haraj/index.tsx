import { useCallback, useState } from "react";
import { ActivityIndicator, Alert, Image, Modal, Pressable, RefreshControl, ScrollView, Switch, TextInput, View } from "react-native";
import { router, useFocusEffect } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import { apiRequest } from "@/src/lib/api";
import { API_ORIGIN } from "@/src/lib/config";
import { theme } from "@/src/theme";
import { AppText as Text } from "@/src/components/AppText";

type Listing={id:number;publicId:string;title:string;description:string;category:string;categoryLabel:string;price:number|null;currency:string;region:string;city:string;status:string;viewsCount:number;likeCount:number;liked:boolean;saved:boolean;images:{url:string}[];seller:{username:string;name:string;avatar?:string;isVerified?:boolean;isFounder?:boolean;isEarlyMember?:boolean}};
type ListingResponse={listings:Listing[];categories:Record<string,string>;types:Record<string,string>;conditions:Record<string,string>};
type RegionResponse={regions:string[];cities:string[]};
const categoriesFallback=["سيارات","عقارات","إلكترونيات","أجهزة","أثاث","خدمات","مواشي","أخرى"];

function mediaUrl(value?:string){return !value?"":value.startsWith("http")?value:API_ORIGIN+value;}

export default function HarajScreen(){
  const [items,setItems]=useState<Listing[]>([]);
  const [categories,setCategories]=useState<Record<string,string>>({});
  const [types,setTypes]=useState<Record<string,string>>({});
  const [conditions,setConditions]=useState<Record<string,string>>({});
  const [regions,setRegions]=useState<string[]>([]);
  const [cities,setCities]=useState<string[]>([]);
  const [region,setRegion]=useState("");
  const [query,setQuery]=useState("");
  const [loading,setLoading]=useState(true);
  const [error,setError]=useState("");
  const [creating,setCreating]=useState(false);
  const [saving,setSaving]=useState(false);
  const [title,setTitle]=useState("");
  const [description,setDescription]=useState("");
  const [category,setCategory]=useState("");
  const [listingType,setListingType]=useState("sell");
  const [condition,setCondition]=useState("used");
  const [city,setCity]=useState("");
  const [price,setPrice]=useState("");
  const [negotiable,setNegotiable]=useState(true);
  const [terms,setTerms]=useState(false);
  const [pledge,setPledge]=useState(false);
  const [images,setImages]=useState<ImagePicker.ImagePickerAsset[]>([]);
  const [showWhatsapp,setShowWhatsapp]=useState(false);
  const [whatsappNumber,setWhatsappNumber]=useState("");
  const [settingsOpen,setSettingsOpen]=useState(false);

  const load=useCallback(async()=>{
    setLoading(true);setError("");
    try{
      const [list,locations,settings]=await Promise.all([
        apiRequest<ListingResponse>("/haraj/listings"+(region?"?region="+encodeURIComponent(region):"")),
        apiRequest<RegionResponse>("/haraj/cities"),
        apiRequest<{whatsappNumber:string;showWhatsapp:boolean}>("/haraj/settings")
      ]);
      setItems(list.listings||[]);setCategories(list.categories||{});setTypes(list.types||{});setConditions(list.conditions||{});setRegions(locations.regions||[]);
      setWhatsappNumber(settings.whatsappNumber||"");setShowWhatsapp(!!settings.showWhatsapp);
    }catch(e){setError(e instanceof Error?e.message:"تعذر تحميل الحراج.");}
    finally{setLoading(false);}
  },[region]);
  useFocusEffect(useCallback(()=>{void load();},[load]));

  async function search(){
    setLoading(true);
    try{
      const url="/haraj/listings?q="+encodeURIComponent(query.trim())+(region?"&region="+encodeURIComponent(region):"");
      const r=await apiRequest<ListingResponse>(url);setItems(r.listings||[]);
    }catch(e){setError(e instanceof Error?e.message:"تعذر البحث.");}
    finally{setLoading(false);}
  }
  async function chooseRegion(value:string){
    setRegion(value);setCity("");
    try{const r=await apiRequest<RegionResponse>("/haraj/cities?region="+encodeURIComponent(value));setCities(r.cities||[]);}
    catch(e){Alert.alert("المدن",e instanceof Error?e.message:"تعذر تحميل المدن.");}
  }
  async function pickImages(){
    try{
      const r=await ImagePicker.launchImageLibraryAsync({mediaTypes:["images"],allowsMultipleSelection:true,selectionLimit:3,quality:0.85});
      if(!r.canceled)setImages((r.assets||[]).slice(0,3));
    }catch(e){Alert.alert("الصور",e instanceof Error?e.message:"تعذر اختيار الصور.");}
  }
  async function saveSettings(){
    try{
      await apiRequest("/haraj/settings",{method:"POST",body:JSON.stringify({whatsappNumber,showWhatsapp})});
      setSettingsOpen(false);Alert.alert("إعدادات الحراج","تم حفظ إعدادات واتساب.");
    }catch(e){Alert.alert("إعدادات الحراج",e instanceof Error?e.message:"تعذر حفظ الإعدادات.");}
  }
  async function createListing(){
    if(!title.trim()||!category||!region||!city||!images.length||!terms||!pledge){
      Alert.alert("بيانات الإعلان","أكمل العنوان والفئة والموقع والصور، ووافق على الشروط والتعهد.");return;
    }
    setSaving(true);
    try{
      const form=new FormData();
      form.append("title",title.trim());form.append("description",description.trim());
      form.append("category",category);form.append("listingType",listingType);form.append("condition",condition);
      form.append("region",region);form.append("city",city);form.append("price",price.trim());
      form.append("negotiable",String(negotiable));form.append("showWhatsapp",String(showWhatsapp));form.append("termsAccepted","true");form.append("pledgeAccepted","true");
      for(let i=0;i<images.length;i++){
        const asset=images[i];const response=await fetch(asset.uri);
        if(!response.ok)throw new Error("تعذر قراءة إحدى الصور.");
        const blob=await response.blob();if(!blob.size)throw new Error("إحدى الصور فارغة.");
        form.append("images",blob,asset.fileName||("haraj-"+i+".jpg"));
      }
      const r=await apiRequest<{listing:Listing}>("/haraj/listings",{method:"POST",body:form});
      setCreating(false);setTitle("");setDescription("");setCategory("");setCity("");setPrice("");setImages([]);setTerms(false);setPledge(false);
      Alert.alert("الحراج","تم نشر إعلانك.");
      router.push({pathname:"/haraj/[publicId]",params:{publicId:r.listing.publicId}});
      await load();
    }catch(e){Alert.alert("نشر الإعلان",e instanceof Error?e.message:"تعذر نشر الإعلان.");}
    finally{setSaving(false);}
  }
  async function react(item:Listing,type:"like"|"save"){
    try{
      const r=await apiRequest<{active:boolean;count:number}>("/haraj/listings/"+encodeURIComponent(item.publicId)+"/react",{method:"POST",body:JSON.stringify({type})});
      setItems(old=>old.map(x=>x.id===item.id?{...x,[type==="like"?"liked":"saved"]:r.active,...(type==="like"?{likeCount:r.count}:{})}:x));
    }catch(e){Alert.alert("الحراج",e instanceof Error?e.message:"تعذر حفظ التفاعل.");}
  }

  const categoryOptions=Object.keys(categories).length?categories:Object.fromEntries(categoriesFallback.map(x=>[x,x]));
  const typeOptions=Object.keys(types).length?types:{sell:"بيع"};
  const conditionOptions=Object.keys(conditions).length?conditions:{used:"مستعمل"};
  return <View style={{flex:1,backgroundColor:theme.colors.background,paddingTop:48}}>
    <View style={{paddingHorizontal:18,flexDirection:"row-reverse",alignItems:"center",justifyContent:"space-between",marginBottom:14}}>
      <View><Text style={{color:theme.colors.text,fontSize:27,fontWeight:"900",textAlign:"right"}}>حراج أنتر</Text><Text style={{color:theme.colors.muted,textAlign:"right",fontSize:12}}>بيع وشراء من مجتمع أنتر</Text></View>
      <View style={{flexDirection:"row-reverse",gap:7}}><Pressable onPress={()=>setSettingsOpen(true)} style={{backgroundColor:theme.colors.primarySoft,borderRadius:12,padding:11}}><Text style={{color:theme.colors.primary,fontWeight:"900"}}>⚙</Text></Pressable><Pressable onPress={()=>setCreating(true)} style={{backgroundColor:theme.colors.primary,borderRadius:12,padding:12}}><Text style={{color:theme.colors.background,fontWeight:"900"}}>＋ إعلان</Text></Pressable></View>
    </View>
    <View style={{paddingHorizontal:18,flexDirection:"row-reverse",gap:8,marginBottom:12}}>
      <TextInput value={query} onChangeText={setQuery} onSubmitEditing={search} placeholder="ابحث في الإعلانات..." placeholderTextColor={theme.colors.muted} textAlign="right" style={{flex:1,backgroundColor:theme.colors.surface,borderColor:theme.colors.border,borderWidth:1,borderRadius:12,padding:12,color:theme.colors.text}}/>
      <Pressable onPress={search} style={{backgroundColor:theme.colors.primarySoft,borderRadius:12,paddingHorizontal:15,justifyContent:"center"}}><Text style={{color:theme.colors.primary,fontWeight:"900"}}>بحث</Text></Pressable>
    </View>
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{flexDirection:"row-reverse",gap:8,paddingHorizontal:18,paddingBottom:12}}>
      <Pressable onPress={()=>setRegion("")} style={{paddingHorizontal:13,paddingVertical:8,borderRadius:20,backgroundColor:!region?theme.colors.primary:theme.colors.surface,borderWidth:1,borderColor:theme.colors.border}}><Text style={{color:!region?theme.colors.background:theme.colors.text,fontWeight:"800"}}>كل المناطق</Text></Pressable>
      {regions.slice(0,20).map(x=><Pressable key={x} onPress={()=>void chooseRegion(x)} style={{paddingHorizontal:13,paddingVertical:8,borderRadius:20,backgroundColor:region===x?theme.colors.primary:theme.colors.surface,borderWidth:1,borderColor:theme.colors.border}}><Text style={{color:region===x?theme.colors.background:theme.colors.text,fontWeight:"800"}}>{x}</Text></Pressable>)}
    </ScrollView>
    {!!error?<Text style={{color:theme.colors.danger,textAlign:"right",paddingHorizontal:18,marginBottom:8}}>{error}</Text>:null}
    <ScrollView refreshControl={<RefreshControl refreshing={loading} onRefresh={load} tintColor={theme.colors.primary}/>} contentContainerStyle={{paddingHorizontal:18,paddingBottom:35}}>
      {items.map(item=><View key={item.id} style={{backgroundColor:theme.colors.surface,borderColor:theme.colors.border,borderWidth:1,borderRadius:17,padding:11,marginBottom:12}}>
        <Pressable onPress={()=>router.push({pathname:"/haraj/[publicId]",params:{publicId:item.publicId}})}>
          {item.images?.[0]?.url?<Image source={{uri:mediaUrl(item.images[0].url)}} resizeMode="cover" style={{width:"100%",height:190,borderRadius:12,backgroundColor:theme.colors.surfaceRaised}}/>:<View style={{height:120,backgroundColor:theme.colors.surfaceRaised,borderRadius:12,alignItems:"center",justifyContent:"center"}}><Text style={{color:theme.colors.muted}}>لا توجد صورة</Text></View>}
          <Text style={{color:theme.colors.text,textAlign:"right",fontSize:17,fontWeight:"900",marginTop:10}}>{item.title}</Text>
          <Text style={{color:theme.colors.primary,textAlign:"right",fontWeight:"900",marginTop:4}}>{item.price===null?"السعر عند التواصل":item.price+" "+(item.currency||"")}</Text>
          <Text style={{color:theme.colors.muted,textAlign:"right",fontSize:11,marginTop:5}}>{item.categoryLabel} · {item.region} · {item.city}</Text>
          <Text style={{color:theme.colors.muted,textAlign:"right",fontSize:11,marginTop:4}}>{item.seller?.name} · @{item.seller?.username}</Text>
        </Pressable>
        <View style={{flexDirection:"row-reverse",gap:18,marginTop:10,borderTopWidth:1,borderTopColor:theme.colors.border,paddingTop:10}}>
          <Pressable onPress={()=>void react(item,"like")}><Text style={{color:item.liked?theme.colors.primary:theme.colors.muted,fontWeight:"800"}}>{item.liked?"♥":"♡"} {item.likeCount}</Text></Pressable>
          <Pressable onPress={()=>void react(item,"save")}><Text style={{color:item.saved?theme.colors.primary:theme.colors.muted,fontWeight:"800"}}>{item.saved?"★":"☆"} حفظ</Text></Pressable>
          <Text style={{color:theme.colors.muted,fontSize:11,marginLeft:"auto"}}>مشاهدات {item.viewsCount}</Text>
        </View>
      </View>)}
      {!loading&&!items.length?<Text style={{color:theme.colors.muted,textAlign:"center",marginTop:40}}>لا توجد إعلانات مطابقة.</Text>:null}
    </ScrollView>

    <Modal visible={creating} animationType="slide" onRequestClose={()=>setCreating(false)}>
      <ScrollView style={{flex:1,backgroundColor:theme.colors.background}} contentContainerStyle={{padding:18,paddingTop:48,paddingBottom:40}}>
        <View style={{flexDirection:"row-reverse",justifyContent:"space-between",alignItems:"center",marginBottom:18}}>
          <Text style={{color:theme.colors.text,fontSize:24,fontWeight:"900"}}>إضافة إعلان</Text>
          <Pressable onPress={()=>setCreating(false)}><Text style={{color:theme.colors.muted,fontSize:24}}>×</Text></Pressable>
        </View>
        <TextInput value={title} onChangeText={setTitle} placeholder="عنوان الإعلان" placeholderTextColor={theme.colors.muted} textAlign="right" maxLength={120} style={fieldStyle}/>
        <TextInput value={description} onChangeText={setDescription} placeholder="وصف الإعلان" placeholderTextColor={theme.colors.muted} textAlign="right" multiline style={[fieldStyle,{minHeight:90,textAlignVertical:"top"}]}/>
        <Text style={sectionLabel}>الفئة</Text>
        <View style={chips}>
          {Object.entries(categoryOptions).map(([key,label])=><Pressable key={key} onPress={()=>setCategory(key)} style={[chip,category===key&&selectedChip]}><Text style={{color:category===key?theme.colors.background:theme.colors.text,fontWeight:"800"}}>{label}</Text></Pressable>)}
        </View>
        <Text style={sectionLabel}>نوع الإعلان</Text>
        <View style={chips}>{Object.entries(typeOptions).map(([key,label])=><Pressable key={key} onPress={()=>setListingType(key)} style={[chip,listingType===key&&selectedChip]}><Text style={{color:listingType===key?theme.colors.background:theme.colors.text,fontWeight:"800"}}>{label}</Text></Pressable>)}</View>
        <Text style={sectionLabel}>الحالة</Text>
        <View style={chips}>{Object.entries(conditionOptions).map(([key,label])=><Pressable key={key} onPress={()=>setCondition(key)} style={[chip,condition===key&&selectedChip]}><Text style={{color:condition===key?theme.colors.background:theme.colors.text,fontWeight:"800"}}>{label}</Text></Pressable>)}</View>
        <Text style={sectionLabel}>المنطقة</Text>
        <View style={chips}>{regions.map(x=><Pressable key={x} onPress={()=>void chooseRegion(x)} style={[chip,region===x&&selectedChip]}><Text style={{color:region===x?theme.colors.background:theme.colors.text,fontWeight:"800"}}>{x}</Text></Pressable>)}</View>
        <Text style={sectionLabel}>المدينة</Text>
        <View style={chips}>{cities.map(x=><Pressable key={x} onPress={()=>setCity(x)} style={[chip,city===x&&selectedChip]}><Text style={{color:city===x?theme.colors.background:theme.colors.text,fontWeight:"800"}}>{x}</Text></Pressable>)}</View>
        <TextInput value={price} onChangeText={setPrice} placeholder="السعر (اختياري)" keyboardType="numeric" placeholderTextColor={theme.colors.muted} textAlign="right" style={fieldStyle}/>
        <View style={{flexDirection:"row-reverse",alignItems:"center",justifyContent:"space-between",paddingVertical:10}}><Text style={{color:theme.colors.text}}>السعر قابل للتفاوض</Text><Switch value={negotiable} onValueChange={setNegotiable}/></View>
        <Pressable onPress={pickImages} style={{borderWidth:1,borderColor:theme.colors.primary,borderRadius:12,padding:13,alignItems:"center",marginVertical:10}}><Text style={{color:theme.colors.primary,fontWeight:"900"}}>اختيار الصور (حتى 3)</Text></Pressable>
        <View style={{flexDirection:"row-reverse",gap:8,flexWrap:"wrap"}}>{images.map((x,i)=><Image key={i} source={{uri:x.uri}} style={{width:92,height:92,borderRadius:10}}/>)}</View>
        <Pressable onPress={()=>setTerms(v=>!v)} style={checkRow}><Text style={{color:theme.colors.text,textAlign:"right",flex:1}}>أوافق على شروط استخدام الحراج وسياسة النشر.</Text><Text style={{color:terms?theme.colors.success:theme.colors.muted,fontSize:20}}>{terms?"☑":"□"}</Text></Pressable>
        <Pressable onPress={()=>setPledge(v=>!v)} style={checkRow}><Text style={{color:theme.colors.text,textAlign:"right",flex:1}}>أتعهد بدفع نسبة 1% عند إتمام البيع وفق شروط الحراج.</Text><Text style={{color:pledge?theme.colors.success:theme.colors.muted,fontSize:20}}>{pledge?"☑":"□"}</Text></Pressable>
        <Pressable onPress={createListing} disabled={saving} style={{backgroundColor:theme.colors.primary,borderRadius:13,padding:15,alignItems:"center",marginTop:16,opacity:saving?0.6:1}}>
          {saving?<ActivityIndicator color={theme.colors.background}/>:<Text style={{color:theme.colors.background,fontWeight:"900"}}>نشر الإعلان</Text>}
        </Pressable>
      </ScrollView>
    </Modal>
    <Modal visible={settingsOpen} transparent animationType="fade" onRequestClose={()=>setSettingsOpen(false)}>
      <View style={{flex:1,justifyContent:"center",backgroundColor:"#0008",padding:20}}>
        <View style={{backgroundColor:theme.colors.surface,borderRadius:18,padding:17}}>
          <View style={{flexDirection:"row-reverse",justifyContent:"space-between",alignItems:"center",marginBottom:12}}><Text style={{color:theme.colors.text,fontSize:18,fontWeight:"900"}}>إعدادات الحراج</Text><Pressable onPress={()=>setSettingsOpen(false)}><Text style={{color:theme.colors.muted,fontSize:22}}>×</Text></Pressable></View>
          <Text style={{color:theme.colors.muted,textAlign:"right",marginBottom:7}}>رقم واتساب للتواصل مع المشترين</Text>
          <TextInput value={whatsappNumber} onChangeText={setWhatsappNumber} keyboardType="phone-pad" placeholder="+967..." placeholderTextColor={theme.colors.muted} style={fieldStyle}/>
          <View style={{flexDirection:"row-reverse",alignItems:"center",justifyContent:"space-between",paddingVertical:10}}><Text style={{color:theme.colors.text}}>إظهار واتساب في إعلاناتي</Text><Switch value={showWhatsapp} onValueChange={setShowWhatsapp}/></View>
          <Pressable onPress={saveSettings} style={{backgroundColor:theme.colors.primary,padding:13,borderRadius:11,alignItems:"center",marginTop:10}}><Text style={{color:theme.colors.background,fontWeight:"900"}}>حفظ الإعدادات</Text></Pressable>
        </View>
      </View>
    </Modal>
  </View>;
}

const fieldStyle={color:theme.colors.text,backgroundColor:theme.colors.surface,borderColor:theme.colors.border,borderWidth:1,borderRadius:12,padding:13,marginBottom:10} as const;
const sectionLabel={color:theme.colors.text,textAlign:"right" as const,fontWeight:"900" as const,marginTop:12,marginBottom:8};
const chips={flexDirection:"row-reverse" as const,flexWrap:"wrap" as const,gap:7};
const chip={paddingHorizontal:11,paddingVertical:8,borderRadius:20,backgroundColor:theme.colors.surface,borderWidth:1,borderColor:theme.colors.border};
const selectedChip={backgroundColor:theme.colors.primary,borderColor:theme.colors.primary};
const checkRow={flexDirection:"row-reverse" as const,alignItems:"center" as const,gap:10,paddingVertical:10};
