import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { SITE_URL } from '@/config/env';
import { colors } from '../theme';

/**
 * Codes with an SVG on the site (../Avealo/public/images/flags, square
 * "flag-icons" set). Lowercase ISO 3166-1 alpha-2 plus "xk" (Kosovo) and "eu".
 */
const FLAGS = new Set(
  `ad ae af ag ai al am ao aq ar as at au aw ax az ba bb bd be bf bg bh bi bj bl bm bn bo bq br
bs bt bv bw by bz ca cc cd cf cg ch ci ck cl cm cn co cp cr cu cv cw cx cy cz de dg dj dk dm
do dz ec ee eg eh er es et eu fi fj fk fm fo fr ga gb gd ge gf gg gh gi gl gm gn gp gq gr gs
gt gu gw gy hk hm hn hr ht hu ic id ie il im in io iq ir is it je jm jo jp ke kg kh ki km kn
kp kr kw ky kz la lb lc li lk lr ls lt lu lv ly ma mc md me mf mg mh mk ml mm mn mo mp mq mr
ms mt mu mv mw mx my mz na nc ne nf ng ni nl no np nr nu nz om pa pe pf pg ph pk pl pm pn pr
ps pt pw py qa re ro rs ru rw sa sb sc sd se sg sh si sj sk sl sm sn so sr ss st sv sx sy sz
tc td tf tg th tj tk tl tm tn to tr tt tv tw tz ua ug um us uy uz va vc ve vg vi vn vu wf ws
xk ye yt za zm zw`.split(/\s+/),
);

export const flagUri = (code: string) => `${SITE_URL}/images/flags/${code.toLowerCase()}.svg`;

type Props = {
  /** A country code or "EU" (see flagCodeOf); null shows a globe, for regional and global plans. */
  code: string | null;
  size?: number;
  /** Adds a white ring, for flags sitting on photos. */
  ring?: boolean;
};

/**
 * Round country flag. SVGs are loaded from the site with expo-image and cached
 * on disk (memory + disk), so each flag downloads once per device. Works in
 * Expo Go and on the web, needs no bundled assets, and shows the country code
 * while loading or offline.
 */
export default function DestinationFlag({ code, size = 36, ring = false }: Props) {
  const [failed, setFailed] = useState(false);
  const showFlag = code !== null && FLAGS.has(code.toLowerCase()) && !failed;
  const frame = {
    width: size,
    height: size,
    borderRadius: size / 2,
    borderWidth: ring ? 2 : StyleSheet.hairlineWidth,
    borderColor: ring ? colors.white : 'rgba(17,29,53,0.12)',
  };

  return (
    <View accessible={false} importantForAccessibility="no-hide-descendants" style={[styles.frame, frame]}>
      {showFlag ? (
        <>
          <Text style={[styles.code, { fontSize: size * 0.3 }]}>{code.toUpperCase()}</Text>
          <Image
            source={{ uri: flagUri(code) }}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            cachePolicy="memory-disk"
            recyclingKey={code}
            transition={120}
            onError={() => setFailed(true)}
          />
        </>
      ) : code ? (
        <Text style={[styles.code, { fontSize: size * 0.3 }]}>{code.toUpperCase()}</Text>
      ) : (
        <Ionicons name="globe-outline" size={size * 0.55} color={colors.blue} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  frame: {
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#e9eef6',
  },
  code: { color: colors.blue, fontWeight: '700' },
});
