#!/data/data/com.termux/files/usr/bin/bash
set -e
pkg update -y && pkg install -y nodejs openjdk-17 git python
npm install
[ -d android ] || npx cap add android
python - <<'PY'
p="android/app/src/main/AndroidManifest.xml"
s=open(p).read()
perms='''    <uses-permission android:name="android.permission.INTERNET" />
    <uses-permission android:name="android.permission.RECORD_AUDIO" />
    <uses-permission android:name="android.permission.MODIFY_AUDIO_SETTINGS" />
    <uses-permission android:name="android.permission.ACCESS_COARSE_LOCATION" />
    <uses-permission android:name="android.permission.READ_EXTERNAL_STORAGE" android:maxSdkVersion="32" />
    <uses-permission android:name="android.permission.WRITE_EXTERNAL_STORAGE" android:maxSdkVersion="28" />
    <queries>
        <package android:name="com.google.android.youtube" />
        <package android:name="com.whatsapp" />
        <package android:name="com.instagram.android" />
        <package android:name="com.facebook.katana" />
        <package android:name="com.android.chrome" />
        <intent><action android:name="android.intent.action.VIEW" /><data android:scheme="https" /></intent>
    </queries>
'''
if "RECORD_AUDIO" not in s:
    s=s.replace("</manifest>",perms+"</manifest>")
    open(p,"w").write(s)
PY
npx cap sync android
echo "Sync done. Ab: cd android && ./gradlew assembleDebug"
