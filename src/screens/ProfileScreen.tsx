import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  ScrollView,
  Alert,
  Share,
  Image,
  Linking,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import * as Sharing from 'expo-sharing';
import { type ViewShotRef } from 'react-native-view-shot';
import { deleteUser, signOut } from 'firebase/auth';
import { deleteDoc, doc } from 'firebase/firestore';
import { deleteObject, ref } from 'firebase/storage';
import { auth, db, storage } from '../config/firebase';
import { useAuth } from '../contexts/AuthContext';
import { updateUserProfile } from '../services/userService';
import { uploadRigPhoto } from '../services/photoService';
import { getProfileQRPayload } from '../utils/qr';
import { taglineForRank } from '../utils/storyMessages';
import { theme } from '../constants/theme';
import { DUCK_IMAGES, DUCK_REGISTRY } from '../constants/ducks';
import {
  DEFAULT_QR_POSITION,
  DEFAULT_QR_STYLE,
  QR_ACCESSORIES,
  QR_PALETTES,
  resolveQrStyle,
} from '../constants/qrCustomization';
import type { QrPosition } from '../types';
import DuckQRCard from '../components/DuckQRCard';
import DuckSticker from '../components/DuckSticker';
let ImagePicker: any = null;

const JEEP_MODELS = ['Wrangler','Gladiator','Cherokee','Grand Cherokee','Renegade','Compass','Wagoneer','Other'];

function streakHint(c: number): string {
  if (c >= 5) return 'On a heater!';
  if (c >= 3) return 'Nice run. 1 more for bonus';
  if (c >= 1) return 'Keep it alive.';
  return 'Start a streak!';
}

export default function ProfileScreen() {
  const { user, profile } = useAuth();
  const navigation = useNavigation<any>();
  const [editing, setEditing] = useState(false);
  const [username, setUsername] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [jeepNickname, setJeepNickname] = useState('');
  const [jeepColor, setJeepColor] = useState('');
  const [jeepYear, setJeepYear] = useState('');
  const [jeepModel, setJeepModel] = useState('');
  const [mods, setMods] = useState('');
  const [instagramHandle, setInstagramHandle] = useState('');
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [savingQr, setSavingQr] = useState(false);
  const [savingSticker, setSavingSticker] = useState(false);
  const [qrMode, setQrMode] = useState<'card' | 'sticker'>('sticker');
  const [qrDuckId, setQrDuckId] = useState(DEFAULT_QR_STYLE.duckId);
  const [qrPaletteId, setQrPaletteId] = useState(DEFAULT_QR_STYLE.paletteId);
  const [qrAccessoryId, setQrAccessoryId] = useState(DEFAULT_QR_STYLE.accessoryId);
  const [qrPosition, setQrPosition] = useState<QrPosition>(DEFAULT_QR_POSITION);
  const [qrSize, setQrSize] = useState(DEFAULT_QR_STYLE.qrSize);
  const [duckSize, setDuckSize] = useState(DEFAULT_QR_STYLE.duckSize);
  const stickerRef = useRef<ViewShotRef>(null);

  const [prevProfile, setPrevProfile] = useState(profile);
  if (profile !== prevProfile) {
    setPrevProfile(profile);
    setUsername(profile?.username ?? '');
    setDisplayName(profile?.displayName ?? '');
    setJeepNickname(profile?.jeepNickname ?? '');
    setJeepColor(profile?.jeepColor ?? '');
    setJeepYear(profile?.jeepYear ?? '');
    setJeepModel(profile?.jeepModel ?? '');
    setMods(profile?.mods ?? '');
    setInstagramHandle(profile?.instagramHandle ?? '');
    const qr = resolveQrStyle(profile?.qrStyle);
    setQrDuckId(qr.duckId);
    setQrPaletteId(qr.paletteId);
    setQrAccessoryId(qr.accessoryId);
    setQrPosition(qr.qrPosition);
    setQrSize(qr.qrSize);
    setDuckSize(qr.duckSize);
  }

  const handleSave = async () => {
    if (!user) return;
    setSaving(true);
    try {
      await updateUserProfile(user.uid, { username, displayName, jeepNickname, jeepColor, jeepYear, jeepModel, mods, instagramHandle });
      setEditing(false);
    } catch { Alert.alert('Error', 'Could not save.'); }
    finally { setSaving(false); }
  };

  const handlePickPhoto = async () => {
    if (!user) return;
    if (!ImagePicker) {
      try {
        ImagePicker = await import('expo-image-picker');
      } catch {
        Alert.alert('Not available', 'Photo upload requires a newer app build. Coming soon!');
        return;
      }
    }
    const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [16,9], quality: 0.8 });
    if (r.canceled) return;
    const uri = r.assets[0]?.uri;
    if (!uri) return;
    setUploading(true);
    try {
      const url = await uploadRigPhoto(user.uid, uri);
      await updateUserProfile(user.uid, { rigPhotoUrl: url });
    } catch { Alert.alert('Upload failed', 'Could not upload photo.'); }
    finally { setUploading(false); }
  };

  const handleShareQR = async () => {
    if (!user) return;
    const url = `https://ducku.app/profile/${user.uid}`;
    try { await Share.share({ message: `Duck ${profile?.displayName || 'me'} on Duck U: ${url}`, url, title: 'Duck me' }); } catch {}
  };

  const handleSaveQrStyle = async () => {
    if (!user) return;
    setSavingQr(true);
    try {
      await updateUserProfile(user.uid, {
        qrStyle: { duckId: qrDuckId, paletteId: qrPaletteId, accessoryId: qrAccessoryId, qrPosition, qrSize, duckSize },
      });
      Alert.alert('Saved', 'Your QR style is set.');
    } catch {
      Alert.alert('Error', 'Could not save your QR style.');
    } finally {
      setSavingQr(false);
    }
  };

  const handleSaveSticker = async () => {
    const capture = stickerRef.current?.capture;
    if (!capture) return;
    setSavingSticker(true);
    try {
      const uri = await capture();
      if (Platform.OS === 'web') {
        const link = document.createElement('a');
        link.href = uri;
        link.download = 'duck-u-sticker.png';
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        window.alert('Sticker PNG downloaded.');
        return;
      }
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, {
          mimeType: 'image/png',
          UTI: 'public.png',
          dialogTitle: 'Save or share your Duck U sticker',
        });
      } else {
        await Share.share({ url: uri, title: 'Duck U sticker' });
      }
    } catch {
      Alert.alert('Could not save sticker', 'Please try again.');
    } finally {
      setSavingSticker(false);
    }
  };

  const performDelete = async () => {
    if (!user) return;
    const lastSignInMs = user.metadata.lastSignInTime
      ? new Date(user.metadata.lastSignInTime).getTime()
      : 0;
    if (Date.now() - lastSignInMs > 4 * 60 * 1000) {
      const msg = 'For security, please sign out, sign back in, and tap Delete my account again.';
      if (Platform.OS === 'web') window.alert(msg);
      else Alert.alert('Sign in again required', msg);
      return;
    }

    try {
      try {
        await deleteObject(ref(storage, `rigPhotos/${user.uid}.jpg`));
      } catch {}
      try {
        await deleteDoc(doc(db, 'users', user.uid, 'private', 'data'));
      } catch {}
      await deleteDoc(doc(db, 'users', user.uid));
      await deleteUser(user);
    } catch (e: any) {
      const msg =
        e?.code === 'auth/requires-recent-login'
          ? 'For security, please sign out, sign back in, and try again.'
          : e instanceof Error
            ? e.message
            : 'Delete failed.';
      if (Platform.OS === 'web') window.alert(msg);
      else Alert.alert('Delete failed', msg);
    }
  };

  const handleDeleteAccount = async () => {
    if (!user) return;
    const title = 'Delete account?';
    const body = 'This permanently deletes your profile, rig photo, and account.';
    if (Platform.OS === 'web') {
      if (window.confirm(`${title}\n\n${body}`)) {
        await performDelete();
      }
      return;
    }
    Alert.alert(title, body, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => void performDelete() },
    ]);
  };

  if (!profile || !user) return null;
  const qrValue = getProfileQRPayload(user.uid);
  const cs = profile.currentStreak ?? 0;
  const bs = profile.bestStreak ?? 0;
  const tl = taglineForRank(profile.rankTitle, cs);
  const hasRig = profile.jeepNickname || profile.jeepModel || profile.jeepYear;
  const igHandle = profile.instagramHandle;

  return (
    <SafeAreaView style={s.safeArea} edges={['top']}>
      <ScrollView style={s.container} contentContainerStyle={s.content}>
        <Text style={s.heading}>Profile</Text>
        <View style={s.avatarPlaceholder}>
          <Text style={s.avatarLetter}>{(profile.displayName||profile.username||'D').trim().charAt(0).toUpperCase()}</Text>
        </View>
        {editing ? (
          <View>
            <Text style={s.sectionTitle}>Identity</Text>
            <TextInput style={s.input} value={username} onChangeText={setUsername} placeholder="Username" placeholderTextColor={theme.textMuted} />
            <TextInput style={s.input} value={displayName} onChangeText={setDisplayName} placeholder="Display name" placeholderTextColor={theme.textMuted} />
            <TextInput style={s.input} value={instagramHandle} onChangeText={setInstagramHandle} placeholder="Instagram handle" placeholderTextColor={theme.textMuted} autoCapitalize="none" />
            <Text style={s.sectionTitle}>My Rig</Text>
            <TextInput style={s.input} value={jeepNickname} onChangeText={setJeepNickname} placeholder="Jeep nickname (e.g. Bumble Bee)" placeholderTextColor={theme.textMuted} />
            <View style={s.row}>
              <TextInput style={[s.input,s.half]} value={jeepYear} onChangeText={setJeepYear} placeholder="Year" placeholderTextColor={theme.textMuted} keyboardType="numeric" maxLength={4} />
              <TextInput style={[s.input,s.half]} value={jeepColor} onChangeText={setJeepColor} placeholder="Color" placeholderTextColor={theme.textMuted} />
            </View>
            <Text style={s.pickerLabel}>Model</Text>
            <View style={s.modelRow}>
              {JEEP_MODELS.map((m)=>(<TouchableOpacity key={m} style={[s.chip,jeepModel===m?s.chipA:null]} onPress={()=>setJeepModel(m)} activeOpacity={0.7}><Text style={[s.chipT,jeepModel===m?s.chipTA:null]}>{m}</Text></TouchableOpacity>))}
            </View>
            <TextInput style={[s.input,s.mline]} value={mods} onChangeText={setMods} placeholder="Mods / build (e.g. 4in lift, 37s, Warn winch)" placeholderTextColor={theme.textMuted} multiline numberOfLines={3} />
            <TouchableOpacity style={s.btn} onPress={handleSave} disabled={saving} activeOpacity={0.7}><Text style={s.btnT}>Save</Text></TouchableOpacity>
            <TouchableOpacity style={s.obtn} onPress={()=>setEditing(false)} activeOpacity={0.7}><Text style={s.obtnT}>Cancel</Text></TouchableOpacity>
          </View>
        ) : (
          <View>
            <Text style={s.dn}>{profile.displayName||profile.username}</Text>
            <Text style={s.rt}>{profile.rankTitle}</Text>
            <Text style={s.tl}>{tl}</Text>
            {igHandle ? (
              <TouchableOpacity
                onPress={() => Linking.openURL(`https://instagram.com/${igHandle.replace(/^@/, '')}`)}
                activeOpacity={0.7}
              >
                <Text style={s.igLink}>@{igHandle.replace(/^@/, '')}</Text>
              </TouchableOpacity>
            ) : null}
            {profile.badges&&profile.badges.length>0?(<Text style={s.badges}>{profile.badges.join(' - ')}</Text>):null}
            {hasRig?(
              <View style={s.rigCard}>
                <Text style={s.rigT}>My Rig</Text>
                {profile.rigPhotoUrl?(<Image source={{uri:profile.rigPhotoUrl}} style={s.rigPhoto} resizeMode="cover" />):null}
                <Text style={s.rigLine}>{[profile.jeepYear,profile.jeepColor,profile.jeepModel,profile.jeepNickname].filter(Boolean).join(' ')}</Text>
                {profile.mods?(<Text style={s.rigMods}>{profile.mods}</Text>):null}
                <TouchableOpacity onPress={handlePickPhoto} activeOpacity={0.7}><Text style={s.rigPL}>{uploading?'Uploading...':profile.rigPhotoUrl? 'Change photo':'Add photo'}</Text></TouchableOpacity>
              </View>
            ):(
              <TouchableOpacity style={s.addRig} onPress={()=>setEditing(true)} activeOpacity={0.7}><Text style={s.addRigT}>Add your Jeep details</Text></TouchableOpacity>
            )}
            <View style={s.sg}>
              <View style={s.sc}><Text style={s.sv}>{profile.totalDucksGiven??0}</Text><Text style={s.sl}>Given</Text></View>
              <View style={s.sc}><Text style={s.sv}>{profile.totalDucksReceived??0}</Text><Text style={s.sl}>Received</Text></View>
              <View style={s.sc}><Text style={s.sv}>{profile.totalPoints??0}</Text><Text style={s.sl}>Points</Text></View>
            </View>
            <View style={s.skR}>
              <Text style={s.skT}>Streak: {cs}  Best: {bs}</Text>
              <Text style={s.skH}>{streakHint(cs)}</Text>
            </View>
            <TouchableOpacity style={s.obtn} onPress={()=>setEditing(true)} activeOpacity={0.7}><Text style={s.obtnT}>Edit profile</Text></TouchableOpacity>
          </View>
        )}
        <TouchableOpacity style={s.db} onPress={() => navigation.navigate('Messages')} activeOpacity={0.7}>
          <Text style={s.dbT}>Direct messages</Text>
        </TouchableOpacity>
        <Text style={s.sectionTitle}>My duck QR</Text>
        <Text style={s.qrHint}>Make it yours. Print it. Stick it on your Jeep.</Text>
        <View style={s.modeRow}>
          <TouchableOpacity
            onPress={() => setQrMode('sticker')}
            style={[s.chip, qrMode === 'sticker' && s.chipA]}
            activeOpacity={0.7}
          >
            <Text style={[s.chipT, qrMode === 'sticker' && s.chipTA]}>Sticker</Text>
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => setQrMode('card')}
            style={[s.chip, qrMode === 'card' && s.chipA]}
            activeOpacity={0.7}
          >
            <Text style={[s.chipT, qrMode === 'card' && s.chipTA]}>Card</Text>
          </TouchableOpacity>
        </View>
        <View style={s.qrPreviewWrap}>
          {qrMode === 'sticker' ? (
            <DuckSticker
              value={qrValue}
              style={{ duckId: qrDuckId, paletteId: qrPaletteId, accessoryId: qrAccessoryId }}
              initialQrPosition={qrPosition}
              qrSize={qrSize}
              duckSize={duckSize}
              onQrPositionChange={setQrPosition}
              onQrSizeChange={setQrSize}
              onDuckSizeChange={setDuckSize}
              showGuides
              captureRef={stickerRef}
            />
          ) : (
            <DuckQRCard
              value={qrValue}
              style={{ duckId: qrDuckId, paletteId: qrPaletteId, accessoryId: qrAccessoryId }}
            />
          )}
        </View>
        {qrMode === 'sticker' ? (
          <TouchableOpacity
            style={s.webBtn}
            onPress={handleSaveSticker}
            disabled={savingSticker}
            activeOpacity={0.7}
          >
            <Text style={s.webBtnT}>{savingSticker ? 'Saving sticker...' : 'Save Sticker'}</Text>
          </TouchableOpacity>
        ) : null}

        <Text style={s.pickerLabel}>Duck</Text>
        <View style={s.optionRow}>
          {DUCK_REGISTRY.map((duck) => {
            const selected = qrDuckId === duck.id;
            return (
              <TouchableOpacity
                key={duck.id}
                style={[s.duckChip, selected ? s.duckChipA : null]}
                onPress={() => setQrDuckId(duck.id)}
                activeOpacity={0.7}
                accessibilityLabel={`Duck ${duck.name}`}
                accessibilityState={{ selected }}
              >
                <Image source={DUCK_IMAGES[duck.id]} style={s.duckChipImg} resizeMode="contain" />
                <Text style={[s.duckChipText, selected ? s.duckChipTextA : null]} numberOfLines={1}>
                  {duck.name.replace(' Duck', '')}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <Text style={s.pickerLabel}>Color</Text>
        <View style={s.swatchRow}>
          {QR_PALETTES.map((palette) => {
            const selected = qrPaletteId === palette.id;
            return (
              <TouchableOpacity
                key={palette.id}
                style={[
                  s.swatch,
                  { backgroundColor: palette.accent, borderColor: selected ? theme.text : theme.border },
                ]}
                onPress={() => setQrPaletteId(palette.id)}
                activeOpacity={0.7}
                accessibilityLabel={`Color ${palette.name}`}
                accessibilityState={{ selected }}
              />
            );
          })}
        </View>

        <Text style={s.pickerLabel}>Accessory</Text>
        <View style={s.optionRow}>
          {QR_ACCESSORIES.map((accessory) => {
            const selected = qrAccessoryId === accessory.id;
            return (
              <TouchableOpacity
                key={accessory.id}
                style={[s.accChip, selected ? s.accChipA : null]}
                onPress={() => setQrAccessoryId(accessory.id)}
                activeOpacity={0.7}
                accessibilityLabel={`Accessory ${accessory.name}`}
                accessibilityState={{ selected }}
              >
                {accessory.emoji ? <Text style={s.accEmoji}>{accessory.emoji}</Text> : null}
                <Text style={[s.accChipText, selected ? s.accChipTextA : null]}>{accessory.name}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <TouchableOpacity style={s.webBtn} onPress={handleSaveQrStyle} disabled={savingQr} activeOpacity={0.7}>
          <Text style={s.webBtnT}>{savingQr ? 'Saving...' : 'Save my QR style'}</Text>
        </TouchableOpacity>
        <TouchableOpacity style={s.btn} onPress={handleShareQR} activeOpacity={0.7}><Text style={s.btnT}>Share my QR</Text></TouchableOpacity>
        <TouchableOpacity style={s.webBtn} onPress={() => Linking.openURL(`https://ducku.app/profile/${user.uid}`)} activeOpacity={0.7}><Text style={s.webBtnT}>View my web card</Text></TouchableOpacity>
        <TouchableOpacity style={s.webBtn} onPress={() => Linking.openURL('https://ducku.app/#merch')} activeOpacity={0.7}><Text style={s.webBtnT}>Order rig QR sticker</Text></TouchableOpacity>
        <TouchableOpacity style={s.db} onPress={() => Linking.openURL('https://ducku.app/privacy')} activeOpacity={0.7}><Text style={s.dbT}>Privacy Policy</Text></TouchableOpacity>
        <TouchableOpacity style={s.db} onPress={() => Linking.openURL('https://ducku.app/terms')} activeOpacity={0.7}><Text style={s.dbT}>Terms</Text></TouchableOpacity>
        <TouchableOpacity style={s.db} onPress={handleDeleteAccount} activeOpacity={0.7}><Text style={s.dbT}>Delete my account</Text></TouchableOpacity>
        <TouchableOpacity style={s.so} onPress={()=>signOut(auth)} activeOpacity={0.7}><Text style={s.soT}>Sign out</Text></TouchableOpacity>
      </ScrollView>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  safeArea:{flex:1,backgroundColor:theme.bg},
  container:{flex:1,backgroundColor:theme.bg},
  content:{padding:20,paddingBottom:48},
  heading:{fontSize:24,fontWeight:'900',marginBottom:12,textAlign:'center',color:theme.text},
  avatarPlaceholder:{width:80,height:80,borderRadius:40,backgroundColor:theme.accent,alignSelf:'center',justifyContent:'center',alignItems:'center',marginBottom:12},
  avatarLetter:{fontSize:40,fontWeight:'bold',color:theme.bg},
  dn:{fontSize:20,fontWeight:'700',textAlign:'center',marginBottom:2,color:theme.text},
  rt:{fontSize:14,color:theme.accent,textAlign:'center'},
  tl:{fontSize:13,color:theme.textMuted,textAlign:'center',fontStyle:'italic',marginTop:2,marginBottom:8},
  igLink:{fontSize:13,color:'#E1306C',textAlign:'center',marginBottom:8},
  badges:{fontSize:12,color:theme.accent,textAlign:'center',marginBottom:12},
  rigCard:{backgroundColor:theme.card,borderRadius:12,padding:14,marginBottom:12},
  rigT:{fontSize:14,fontWeight:'700',color:theme.accent,marginBottom:8},
  rigPhoto:{width:'100%',height:160,borderRadius:10,marginBottom:10,backgroundColor:theme.cardAlt},
  rigLine:{fontSize:15,fontWeight:'600',color:theme.text,marginBottom:4},
  rigMods:{fontSize:12,color:theme.textSub,lineHeight:18,marginBottom:8},
  rigPL:{fontSize:12,color:theme.accent,fontWeight:'600'},
  addRig:{backgroundColor:theme.card,borderRadius:12,padding:16,alignItems:'center',marginBottom:12,borderWidth:1,borderColor:theme.border,borderStyle:'dashed'},
  addRigT:{color:theme.textMuted,fontSize:13},
  sg:{flexDirection:'row',backgroundColor:theme.card,borderRadius:12,paddingVertical:14,paddingHorizontal:8,marginBottom:12},
  sc:{flex:1,alignItems:'center'},
  sv:{fontSize:20,fontWeight:'bold',color:theme.accent},
  sl:{fontSize:12,color:theme.textSub,marginTop:2},
  skR:{backgroundColor:theme.card,borderRadius:12,padding:12,marginBottom:12,alignItems:'center'},
  skT:{fontSize:14,color:theme.text,fontWeight:'600'},
  skH:{fontSize:12,color:theme.streakOrange,marginTop:4},
  sectionTitle:{fontSize:15,fontWeight:'700',color:theme.text,marginTop:16,marginBottom:8},
  pickerLabel:{fontSize:12,color:theme.textSub,marginBottom:6},
  input:{borderWidth:1,borderColor:theme.border,borderRadius:10,padding:12,marginBottom:10,backgroundColor:theme.card,color:theme.text,fontSize:14},
  mline:{height:80,textAlignVertical:'top'},
  half:{flex:1},
  row:{flexDirection:'row',gap:10},
  modelRow:{flexDirection:'row',flexWrap:'wrap',gap:6,marginBottom:12},
  chip:{paddingHorizontal:12,paddingVertical:6,borderRadius:8,backgroundColor:theme.cardAlt,borderWidth:1,borderColor:theme.border},
  chipA:{backgroundColor:theme.accent,borderColor:theme.accent},
  chipT:{fontSize:12,color:theme.textSub},
  chipTA:{color:theme.bg,fontWeight:'600'},
  btn:{backgroundColor:theme.accent,padding:16,borderRadius:10,alignItems:'center',marginBottom:8},
  btnT:{color:theme.bg,fontWeight:'700'},
  webBtn:{borderWidth:1.5,borderColor:theme.accent,padding:14,borderRadius:10,alignItems:'center',marginBottom:8},
  webBtnT:{color:theme.accent,fontWeight:'700'},
  obtn:{padding:14,alignItems:'center',marginBottom:12},
  obtnT:{color:theme.accent,fontWeight:'600'},
  qrHint:{fontSize:12,color:theme.textMuted,textAlign:'center',marginBottom:12,fontStyle:'italic'},
  modeRow:{flexDirection:'row',justifyContent:'center',gap:8,marginBottom:12},
  qrPreviewWrap:{alignItems:'center',marginBottom:16},
  optionRow:{flexDirection:'row',flexWrap:'wrap',gap:8,marginBottom:12},
  duckChip:{width:76,alignItems:'center',padding:6,borderRadius:10,borderWidth:2,borderColor:theme.border,backgroundColor:theme.card},
  duckChipA:{borderColor:theme.accent},
  duckChipImg:{width:44,height:44,marginBottom:2},
  duckChipText:{fontSize:9,color:theme.textSub,textAlign:'center'},
  duckChipTextA:{color:theme.accent,fontWeight:'700'},
  swatchRow:{flexDirection:'row',flexWrap:'wrap',gap:10,marginBottom:12},
  swatch:{width:34,height:34,borderRadius:17,borderWidth:3},
  accChip:{paddingHorizontal:12,paddingVertical:8,borderRadius:8,backgroundColor:theme.cardAlt,borderWidth:1,borderColor:theme.border,flexDirection:'row',alignItems:'center',gap:6},
  accChipA:{backgroundColor:theme.accent,borderColor:theme.accent},
  accEmoji:{fontSize:14},
  accChipText:{fontSize:12,color:theme.textSub},
  accChipTextA:{color:theme.bg,fontWeight:'700'},
  db:{marginTop:24,padding:12},
  dbT:{color:theme.textMuted,textAlign:'center'},
  so:{marginTop:8,padding:12},
  soT:{color:theme.danger,textAlign:'center',fontWeight:'600'},
});