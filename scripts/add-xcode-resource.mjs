/**
 * إدراج ملف صوت في مشروع Xcode (project.pbxproj) ليُضمَّن في حزمة التطبيق.
 * ضروري: `ios_sound` في إشعارات OneSignal يشغّل ملفاً يجب أن يكون مورداً داخل التطبيق.
 * Xcode لا يتعرّف على الملف إلا بوجوده في الأقسام الأربعة: PBXBuildFile +
 * PBXFileReference + أبناء مجموعة App + PBXResourcesBuildPhase.
 */
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const pbxPath = join(root, "ios", "App", "App.xcodeproj", "project.pbxproj");

const FILE = "adhan_start.wav";
// معرّفان فريدان (24 حرفاً ست عشريّاً) — ثابتان حتى لا يتكرر الإدراج
const FILE_REF = "5A1D0A010000000000000001";
const BUILD_REF = "5A1D0A020000000000000002";

let text = readFileSync(pbxPath, "utf8");
if (text.includes(FILE)) {
  console.log(`▸ ${FILE} مسجَّل مسبقاً في مشروع Xcode — لا تغيير`);
  process.exit(0);
}

const buildLine = `\t\t${BUILD_REF} /* ${FILE} in Resources */ = {isa = PBXBuildFile; fileRef = ${FILE_REF} /* ${FILE} */; };\n`;
const refLine = `\t\t${FILE_REF} /* ${FILE} */ = {isa = PBXFileReference; lastKnownFileType = audio.wav; path = ${FILE}; sourceTree = "<group>"; };\n`;
const groupLine = `\t\t\t\t${FILE_REF} /* ${FILE} */,\n`;
const resLine = `\t\t\t\t${BUILD_REF} /* ${FILE} in Resources */,\n`;

function insertAfter(haystack, anchor, addition) {
  const i = haystack.indexOf(anchor);
  if (i === -1) throw new Error(`لم يُعثر على موضع الإدراج: ${anchor.slice(0, 60)}`);
  return haystack.slice(0, i + anchor.length) + addition + haystack.slice(i + anchor.length);
}

// 1) PBXBuildFile — بعد أول قيد في القسم
text = insertAfter(
  text,
  "\t\t2FAD9763203C412B000D30F8 /* config.xml in Resources */ = {isa = PBXBuildFile; fileRef = 2FAD9762203C412B000D30F8 /* config.xml */; };\n",
  buildLine
);

// 2) PBXFileReference
text = insertAfter(
  text,
  "\t\t2FAD9762203C412B000D30F8 /* config.xml */ = {isa = PBXFileReference; lastKnownFileType = text.xml; path = config.xml; sourceTree = \"<group>\"; };\n",
  refLine
);

// 3) أبناء مجموعة App
text = insertAfter(text, "\t\t\t\t50B271D01FEDC1A000F3C39B /* public */,\n", groupLine);

// 4) PBXResourcesBuildPhase
text = insertAfter(
  text,
  "\t\t\t\t2FAD9763203C412B000D30F8 /* config.xml in Resources */,\n",
  resLine
);

writeFileSync(pbxPath, text);
console.log(`▸ أُضيف ${FILE} إلى مشروع Xcode (الأقسام الأربعة)`);
