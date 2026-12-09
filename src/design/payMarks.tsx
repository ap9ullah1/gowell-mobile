import React from 'react';
import { Image, View } from 'react-native';

/** The payment providers' own marks (the same pictures the website shows), by method. */
const MARKS: Record<string, { src: number; w: number; h: number }[]> = {
  card: [
    { src: require('../../assets/pay/visa.png'), w: 40, h: 26 },
    { src: require('../../assets/pay/mastercard.png'), w: 40, h: 26 },
    { src: require('../../assets/pay/meeza.png'), w: 40, h: 26 },
  ],
  vf: [{ src: require('../../assets/pay/vodafone.png'), w: 64, h: 32 }],
  insta: [{ src: require('../../assets/pay/instapay.png'), w: 84, h: 32 }],
  fawry: [{ src: require('../../assets/pay/fawry.png'), w: 72, h: 28 }],
};

export function PayMarks({ method }: { method: string }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
      {(MARKS[method] || []).map((m, i) => (
        <Image key={i} source={m.src} style={{ width: m.w, height: m.h }} resizeMode="contain" accessibilityElementsHidden importantForAccessibility="no" />
      ))}
    </View>
  );
}
